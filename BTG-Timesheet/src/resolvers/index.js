import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';

const resolver = new Resolver();

resolver.define('getContext', async ({ context }) => {
  return context.extension;
});

resolver.define('getRecentIssues', async ({ context }) => {
  try {
    // Get recent issues the user has viewed or worked on
    const response = await api
      .asUser()
      .requestJira(route`/rest/api/3/search?jql=assignee=currentUser() OR reporter=currentUser() ORDER BY updated DESC&maxResults=20`);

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
  // If we have a specific issue key in payload, use that
  const issueKey = payload?.issueKey || context.extension.issue?.id;
  
  if (!issueKey) {
    return [];
  }

  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}/worklog`);

  if (!response.ok) {
    throw new Error(`Jira error ${response.status}`);
  }

  const data = await response.json();
  return data.worklogs;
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

resolver.define('addWorklog', async ({ payload, context }) => {
  // Use issueKey from payload or from context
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

  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}/worklog`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        timeSpent: payload.timeSpent,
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
      }),
      user: userAccountId
    });

  if (!response.ok) {
    const txt = await response.text();
    throw new Error(txt);
  }

  return await response.json();
});

export const handler = resolver.getDefinitions();