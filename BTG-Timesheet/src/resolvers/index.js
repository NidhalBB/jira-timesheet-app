import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { startsWith } from '@forge/kvs';

const resolver = new Resolver();

resolver.define('getContext', async ({ context }) => {
  return context.extension;
});

resolver.define('getRecentIssues', async ({ context }) => {
  try {
    const response = await api
      .asUser()
      .requestJira(route`/rest/api/3/search/jql`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jql: 'assignee=currentUser() OR reporter=currentUser() ORDER BY updated DESC',
          maxResults: 20,
          fields: ['summary'],
        }),
      });

    if (!response.ok) {
      throw new Error(`Failed to fetch issues: ${response.status}`);
    }

    const data = await response.json();
    return data.issues.map(issue => ({
      key: issue.key,
      summary: issue.fields.summary,
    }));
  } catch (error) {
    console.error('Error fetching recent issues:', error);
    return [];
  }
});

resolver.define('getWorklogs', async ({ context, payload }) => {
  const issueKey = payload?.issueKey || context.extension.issue?.id;

  if (!issueKey) {
    return [];
  }

  try {
    const response = await api
      .asUser()
      .requestJira(route`/rest/api/3/issue/${issueKey}/worklog`);

    if (!response.ok) {
      throw new Error(`Jira error ${response.status}`);
    }

    const data = await response.json();
    return data.worklogs || [];
  } catch (error) {
    console.error('Error fetching worklogs:', error);
    return [];
  }
});

resolver.define('getUsers', async ({ context }) => {
  try {
    const response = await api
      .asUser()
      .requestJira(route`/rest/api/3/users/search?maxResults=50`);

    if (!response.ok) {
      throw new Error(`Failed to fetch users: ${response.status}`);
    }

    const users = await response.json();
    return users.map(user => ({
      accountId: user.accountId,
      displayName: user.displayName,
      emailAddress: user.emailAddress || user.displayName,
    }));
  } catch (error) {
    console.error('Error fetching users:', error);
    return [
      {
        accountId: 'NB',
        displayName: 'Nidhal Ben Brahim',
        emailAddress: 'nidhal@example.com',
      }
    ];
  }
});

// Shared helper so addWorklog and bulkImportWorklogs don't duplicate the
// Jira worklog POST logic.
async function postWorklog({ issueKey, timeSpent, started, comment, userAccountId }) {
  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}/worklog`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        timeSpent: timeSpent,
        started: started,
        comment: {
          type: "doc",
          version: 1,
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text: comment || ""
                }
              ]
            }
          ]
        }
      }),
      ...(userAccountId ? { user: userAccountId } : {}),
    });

  if (!response.ok) {
    const txt = await response.text();
    throw new Error(txt);
  }

  return await response.json();
}

resolver.define('addWorklog', async ({ payload, context }) => {
  const issueKey = payload.issueKey || context.extension.issue?.id;

  if (!issueKey) {
    throw new Error('No issue specified');
  }

  const started = payload.started || new Date().toISOString();

  let fullComment = payload.comment || "";
  if (payload.location) {
    fullComment = fullComment ? `${fullComment} | Location: ${payload.location}` : `Location: ${payload.location}`;
  }

  const userAccountId = payload.userAccountId || payload.reportWorkFor;

  return await postWorklog({
    issueKey,
    timeSpent: payload.timeSpent,
    started,
    comment: fullComment,
    userAccountId,
  });
});

resolver.define('updateWorklog', async ({ payload, context }) => {
  const { worklogId, issueKey, timeSpent, comment, started, location } = payload;

  if (!worklogId) {
    throw new Error('Worklog ID is required');
  }

  if (!issueKey) {
    throw new Error('Issue Key is required');
  }

  let fullComment = comment || "";
  if (location) {
    fullComment = fullComment ? `${fullComment} | Location: ${location}` : `Location: ${location}`;
  }

  try {
    const response = await api
      .asUser()
      .requestJira(route`/rest/api/3/issue/${issueKey}/worklog/${worklogId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          timeSpent: timeSpent,
          started: started,
          comment: {
            type: "doc",
            version: 1,
            content: [
              {
                type: "paragraph",
                content: [
                  {
                    type: "text",
                    text: fullComment
                  }
                ]
              }
            ]
          }
        })
      });

    if (!response.ok) {
      const txt = await response.text();
      throw new Error(`Failed to update worklog: ${response.status} - ${txt}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error updating worklog:', error);
    throw error;
  }
});

resolver.define('deleteWorklog', async ({ payload, context }) => {
  const { worklogId, issueKey } = payload;

  if (!worklogId) {
    throw new Error('Worklog ID is required');
  }

  if (!issueKey) {
    throw new Error('Issue Key is required');
  }

  try {
    const response = await api
      .asUser()
      .requestJira(route`/rest/api/3/issue/${issueKey}/worklog/${worklogId}`, {
        method: "DELETE"
      });

    if (!response.ok) {
      const txt = await response.text();
      throw new Error(`Failed to delete worklog: ${response.status} - ${txt}`);
    }

    return { success: true, worklogId };
  } catch (error) {
    console.error('Error deleting worklog:', error);
    throw error;
  }
});

// Bulk import: takes a target issue and a list of {date, timeSpent, comment}
// rows (parsed client-side from pasted CSV text) and creates one worklog
// per row, re-using the same postWorklog() logic as the single-entry form.
resolver.define('bulkImportWorklogs', async ({ payload }) => {
  const { issueKey, rows } = payload;

  if (!issueKey) {
    throw new Error('Issue key is required');
  }

  let imported = 0;
  const errors = [];

  for (const row of rows || []) {
    try {
      const started = `${row.date}T09:00:00.000+0000`;
      await postWorklog({
        issueKey,
        timeSpent: row.timeSpent,
        started,
        comment: row.comment || '',
      });
      imported++;
    } catch (e) {
      errors.push(`${row.date}: ${e.message || String(e)}`);
    }
  }

  return { imported, total: (rows || []).length, errors };
});

// ---- Saved views (Save as / Load) ----
// Stored per-user in Forge's built-in key-value storage, no extra scope
// needed. Key shape: view:<accountId>:<viewName>

resolver.define('saveTimesheetView', async ({ payload, context }) => {
  const accountId = context.accountId || 'anonymous';
  const { name, config } = payload;

  if (!name || !name.trim()) {
    throw new Error('View name is required');
  }

  await kvs.set(`view:${accountId}:${name}`, config || {});
  return { success: true };
});

resolver.define('listTimesheetViews', async ({ context }) => {
  const accountId = context.accountId || 'anonymous';
  const prefix = `view:${accountId}:`;

  try {
    const result = await kvs.query().where('key', startsWith(prefix)).getMany();
    return (result.results || []).map(item => ({
      name: item.key.slice(prefix.length),
      config: item.value,
    }));
  } catch (error) {
    console.error('Error listing saved views:', error);
    return [];
  }
});

resolver.define('deleteTimesheetView', async ({ payload, context }) => {
  const accountId = context.accountId || 'anonymous';
  const { name } = payload;
  await kvs.delete(`view:${accountId}:${name}`);
  return { success: true };
});

// ---- Email report ----
// Requires SENDGRID_API_KEY + REPORT_EMAIL_FROM Forge environment variables
// and "api.sendgrid.com" added to permissions.external.fetch.backend.
// Swap the fetch below for whatever email provider you actually use.

resolver.define('emailTimesheetReport', async ({ payload }) => {
  const { to, subject, body } = payload;
  const apiKey = process.env.SENDGRID_API_KEY;
  const from = process.env.REPORT_EMAIL_FROM;

  if (!apiKey || !from) {
    return {
      warning:
        "Email sending isn't configured yet. An admin needs to set " +
        "SENDGRID_API_KEY and REPORT_EMAIL_FROM as Forge environment " +
        "variables, add api.sendgrid.com under " +
        "permissions.external.fetch.backend in manifest.yml, then " +
        "`forge deploy`.",
    };
  }

  try {
    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: to }] }],
        from: { email: from },
        subject,
        content: [{ type: 'text/plain', value: body }],
      }),
    });

    if (!response.ok) {
      const txt = await response.text();
      throw new Error(`SendGrid error: ${response.status} ${txt}`);
    }

    return { success: true };
  } catch (error) {
    console.error('Error sending email:', error);
    return { warning: `Failed to send email: ${error.message || String(error)}` };
  }
});

// ---- Timesheet grid (My Work / Timesheet tabs) ----

resolver.define('getProjects', async () => {
  try {
    const response = await api
      .asUser()
      .requestJira(route`/rest/api/3/project/search?maxResults=100&orderBy=name`);

    if (!response.ok) {
      throw new Error(`Failed to fetch projects: ${response.status}`);
    }

    const data = await response.json();
    return (data.values || []).map(p => ({ key: p.key, name: p.name }));
  } catch (error) {
    console.error('Error fetching projects:', error);
    return [];
  }
});

// Escapes a value for safe inclusion inside a double-quoted JQL literal.
function jqlEscape(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

// scope: 'me' -> only the current user's worklogs (My Work tab)
// scope: 'all' -> everyone's worklogs, optionally filtered by project (Timesheet tab)
resolver.define('getTimesheetData', async ({ payload }) => {
  const { monthStart, monthEnd, scope, projectKey } = payload;

  try {
    let jql;
    if (scope === 'me') {
      jql = `worklogAuthor = currentUser() AND worklogDate >= "${monthStart}" AND worklogDate <= "${monthEnd}"`;
    } else {
      jql = `worklogDate >= "${monthStart}" AND worklogDate <= "${monthEnd}"`;
      if (projectKey) {
        jql += ` AND project = "${jqlEscape(projectKey)}"`;
      }
    }
    jql += ' ORDER BY updated DESC';

    const searchResponse = await api
      .asUser()
      .requestJira(route`/rest/api/3/search/jql`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jql,
          maxResults: 30,
          fields: ['summary', 'project'],
        }),
      });

    if (!searchResponse.ok) {
      const txt = await searchResponse.text();
      throw new Error(`Search failed: ${searchResponse.status} - ${txt}`);
    }

    const searchData = await searchResponse.json();
    const issuesFound = searchData.issues || [];

    const startDate = new Date(`${monthStart}T00:00:00`);
    const endDate = new Date(`${monthEnd}T23:59:59`);

    const issueRows = {}; // scope === 'me'
    const userRows = {};  // scope === 'all'

    for (const issue of issuesFound) {
      const projectKeyForIssue = issue.fields?.project?.key || '';

      let worklogResponse;
      try {
        worklogResponse = await api
          .asUser()
          .requestJira(route`/rest/api/3/issue/${issue.key}/worklog?maxResults=1000`);
      } catch (e) {
        continue;
      }
      if (!worklogResponse.ok) continue;

      const worklogData = await worklogResponse.json();
      const entries = worklogData.worklogs || [];

      for (const entry of entries) {
        const started = new Date(entry.started);
        if (started < startDate || started > endDate) continue;

        const dayKey = entry.started.slice(0, 10); // YYYY-MM-DD
        const hours = (entry.timeSpentSeconds || 0) / 3600;

        if (scope === 'me') {
          if (!issueRows[issue.key]) {
            issueRows[issue.key] = {
              issueKey: issue.key,
              summary: issue.fields?.summary || '',
              projectKey: projectKeyForIssue,
              dailyHours: {},
              total: 0,
            };
          }
          issueRows[issue.key].dailyHours[dayKey] = (issueRows[issue.key].dailyHours[dayKey] || 0) + hours;
          issueRows[issue.key].total += hours;
        } else {
          const accountId = entry.author?.accountId || 'unknown';
          if (!userRows[accountId]) {
            userRows[accountId] = {
              accountId,
              displayName: entry.author?.displayName || 'Unknown',
              dailyHours: {},
              total: 0,
              issues: {},
            };
          }
          userRows[accountId].dailyHours[dayKey] = (userRows[accountId].dailyHours[dayKey] || 0) + hours;
          userRows[accountId].total += hours;

          if (!userRows[accountId].issues[issue.key]) {
            userRows[accountId].issues[issue.key] = {
              issueKey: issue.key,
              summary: issue.fields?.summary || '',
              projectKey: projectKeyForIssue,
              dailyHours: {},
              total: 0,
            };
          }
          userRows[accountId].issues[issue.key].dailyHours[dayKey] =
            (userRows[accountId].issues[issue.key].dailyHours[dayKey] || 0) + hours;
          userRows[accountId].issues[issue.key].total += hours;
        }
      }
    }

    if (scope === 'me') {
      return { rows: Object.values(issueRows) };
    }

    const rows = Object.values(userRows).map(u => ({
      ...u,
      issues: Object.values(u.issues),
    }));
    return { rows };
  } catch (error) {
    console.error('Error building timesheet data:', error);
    throw error;
  }
});

export const handler = resolver.getDefinitions();