import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';

const resolver = new Resolver();

resolver.define('getContext', async ({ context }) => {
  return context.extension;
});

resolver.define('getWorklogs', async ({ context }) => {
  const issueId = context.extension.issue.id;

  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueId}/worklog`);

  if (!response.ok) {
    throw new Error(`Jira error ${response.status}`);
  }

  const data = await response.json();
  return data.worklogs;
});

resolver.define('addWorklog', async ({ payload, context }) => {
  const issueId = context.extension.issue.id;

  let started;
  if (payload.started) {
    started = payload.started;
  } else if (payload.date) {
    started = `${payload.date}T${payload.startTime || '09:00'}:00.000+0000`;
  } else {
    started = new Date().toISOString();
  }

  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueId}/worklog`, {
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
                  text: payload.comment || ""
                }
              ]
            }
          ]
        },
        // Add issue info to comment for tracking
        ...(payload.issueName && {
          // We could add additional properties here if needed
        })
      })
    });

  if (!response.ok) {
    const txt = await response.text();
    throw new Error(txt);
  }

  return await response.json();
});

export const handler = resolver.getDefinitions();