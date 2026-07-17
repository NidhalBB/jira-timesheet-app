import React, { useEffect, useState } from "react";
import ForgeReconciler, {
  Box,
  Button,
  Heading,
  Inline,
  Text,
} from "@forge/react";
import { invoke } from "@forge/bridge";

const App = () => {
  const [context, setContext] = useState(null);
  const [worklogs, setWorklogs] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const ctx = await invoke("getContext");
        console.log(ctx);
        setContext(ctx);

        const logs = await invoke("getWorklogs");
        console.log(logs);
        setWorklogs(logs || []);
      } catch (e) {
        console.error(e);
        setError(String(e));
      }
    }

    load();
  }, []);

  if (error) {
    return <Text>Error: {error}</Text>;
  }

  if (!context) {
    return <Text>Loading...</Text>;
  }

  return (
    <>
      <Inline alignBlock="center" spread="space-between">
        <Heading size="medium">BTG Timesheet</Heading>

        <Button appearance="primary">
          + Add Worklog
        </Button>
      </Inline>

      <Box paddingBlockStart="space.300">
        <Text>Issue: {context.issue.key}</Text>
        <Text>Project: {context.project.key}</Text>
        <Text>Worklogs: {worklogs.length}</Text>
      </Box>
    </>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);