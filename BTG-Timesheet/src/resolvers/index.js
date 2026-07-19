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

  // The started date should already be properly formatted from the frontend
  const started = payload.started || new Date().toISOString();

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
        }
      })
    });

  if (!response.ok) {
    const txt = await response.text();
    throw new Error(txt);
  }

  return await response.json();
});

export const handler = resolver.getDefinitions();