import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';

const resolver = new Resolver();

resolver.define('getContext', async ({ context }) => {
  console.log("getContext called");
  return context.extension;
});

resolver.define('getWorklogs', async ({ context }) => {
  console.log("getWorklogs called");

  const issueId = context.extension.issue.id;

  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueId}/worklog`);

  console.log("Status:", response.status);

  if (!response.ok) {
    const text = await response.text();
    console.log(text);
    throw new Error(`Jira API failed: ${response.status}`);
  }

  const data = await response.json();

  console.log("Returned worklogs:", data.worklogs.length);

  return data.worklogs;
});

export const handler = resolver.getDefinitions();