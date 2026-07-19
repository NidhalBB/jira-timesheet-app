import React, { useEffect, useState } from "react";

import ForgeReconciler, {
  Box,
  Button,
  Heading,
  Inline,
  Text,
  Modal,
  ModalBody,
  ModalHeader,
  ModalTitle,
  ModalFooter,
  Textfield,
  TextArea,
  Select,
  DatePicker,
  Checkbox,
} from "@forge/react";

import { invoke } from "@forge/bridge";

const App = () => {
  const [context, setContext] = useState(null);
  const [worklogs, setWorklogs] = useState([]);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);

  // Form fields
  const [timeSpent, setTimeSpent] = useState("");
  const [comment, setComment] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("09:22");
  const [reportWorkFor, setReportWorkFor] = useState("NB");
  const [repeatWorklog, setRepeatWorklog] = useState(false);
  const [repeatUntil, setRepeatUntil] = useState("");

  // Get today's date for default
  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Set default date to today
  useEffect(() => {
    if (!date) {
      setDate(getTodayDate());
    }
  }, []);

  useEffect(() => {
    async function load() {
      try {
        const ctx = await invoke("getContext");
        setContext(ctx);
        const logs = await invoke("getWorklogs");
        setWorklogs(logs || []);
      } catch (e) {
        console.error(e);
        setError(e.message || String(e));
      }
    }
    load();
  }, []);

  function formatDate(date) {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(date));
  }

  function getComment(comment) {
    if (!comment?.content) return "No comment";
    try {
      return (
        comment.content
          .flatMap((block) => block.content || [])
          .map((item) => item.text)
          .filter(Boolean)
          .join(" ") || "No comment"
      );
    } catch {
      return "No comment";
    }
  }

  // Helper function to format date for Jira API
  function formatDateForJira(dateStr, timeStr) {
    // Create date object with local timezone
    const dateObj = new Date(`${dateStr}T${timeStr}:00`);
    
    // Get timezone offset in minutes and convert to hours
    const offset = -dateObj.getTimezoneOffset();
    const offsetHours = String(Math.floor(Math.abs(offset) / 60)).padStart(2, '0');
    const offsetMinutes = String(Math.abs(offset) % 60).padStart(2, '0');
    const offsetSign = offset >= 0 ? '+' : '-';
    
    // Format: YYYY-MM-DDTHH:mm:ss.SSS+0000
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    const hours = String(dateObj.getHours()).padStart(2, '0');
    const minutes = String(dateObj.getMinutes()).padStart(2, '0');
    const seconds = String(dateObj.getSeconds()).padStart(2, '0');
    const milliseconds = String(dateObj.getMilliseconds()).padStart(3, '0');
    
    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.${milliseconds}${offsetSign}${offsetHours}${offsetMinutes}`;
  }

  async function saveWorklog() {
    try {
      // Validate required fields
      if (!timeSpent) {
        setError("Time Spent is required");
        return;
      }
      if (!date) {
        setError("Date is required");
        return;
      }

      // Format date for Jira
      const formattedDate = formatDateForJira(date, startTime || "09:00");

      // Prepare worklog data
      const worklogData = {
        timeSpent,
        comment,
        started: formattedDate,
        reportWorkFor,
        issueName: context.issue.key,
        issueSummary: context.issue.summary,
      };

      // Log for the selected date
      await invoke("addWorklog", worklogData);

      // If repeat is enabled and the selected date is not today, also log for today
      if (repeatWorklog) {
        const todayDate = getTodayDate();
        if (todayDate !== date) {
          const todayFormattedDate = formatDateForJira(todayDate, startTime || "09:00");
          
          await invoke("addWorklog", {
            ...worklogData,
            started: todayFormattedDate,
          });
        }
      }

      const logs = await invoke("getWorklogs");
      setWorklogs(logs || []);
      setShowModal(false);
      setTimeSpent("");
      setComment("");
      setDate(getTodayDate());
      setStartTime("09:22");
      setRepeatWorklog(false);
      setRepeatUntil("");
      setError("");
    } catch (e) {
      console.error(e);
      setError(e.message || String(e));
    }
  }

  if (error) {
    return (
      <Box padding="space.300">
        <Heading size="medium">BTG Timesheet</Heading>
        <Text>Error: {error}</Text>
      </Box>
    );
  }

  if (!context) {
    return <Text>Loading...</Text>;
  }

  return (
    <Box padding="space.300">
      {/* HEADER */}
      <Inline alignBlock="center" spread="space-between">
        <Heading size="medium">BTG Timesheet</Heading>
        <Button appearance="primary" onClick={() => setShowModal(true)}>
          + Add Worklog
        </Button>
      </Inline>

      {/* ISSUE */}
      <Box paddingBlockStart="space.300">
        <Text>Issue: {context.issue.key}</Text>
        <Text>Project: {context.project.key}</Text>
      </Box>

      {/* WORKLOGS */}
      <Box paddingBlockStart="space.500">
        <Heading size="small">Worklogs ({worklogs.length})</Heading>
        {worklogs.map((log) => (
          <Box
            key={log.id}
            padding="space.300"
            paddingBlockEnd="space.500"
          >
            <Heading size="xsmall">👤 {log.author.displayName}</Heading>
            <Text>⏱ {log.timeSpent}</Text>
            <Text>📅 {formatDate(log.started)}</Text>
            <Text>💬 {getComment(log.comment)}</Text>
          </Box>
        ))}
      </Box>

      {/* CLOCKWORK STYLE MODAL */}
      {showModal && (
        <Modal onClose={() => setShowModal(false)}>
          <ModalHeader>
            <ModalTitle>Log Work</ModalTitle>
          </ModalHeader>

          <ModalBody>
            {/* Issue */}
            <Box paddingBlockEnd="space.200">
              <Text weight="bold">Issue *</Text>
              <Box paddingBlockStart="space.100">
                <Text>
                  {context.issue.key} - {context.issue.summary}
                </Text>
              </Box>
            </Box>

            {/* Time Spent */}
            <Box paddingBlockEnd="space.200">
              <Text weight="bold">Time Spent</Text>
              <Box paddingBlockStart="space.100">
                <Textfield
                  placeholder="Enter time spent (e.g., 1h 30m)"
                  value={timeSpent}
                  onChange={(e) => setTimeSpent(e.target.value)}
                />
              </Box>
            </Box>

            {/* Description */}
            <Box paddingBlockEnd="space.200">
              <Inline space="space.100">
                <Text weight="bold">Description</Text>
                <Text appearance="subtle">([ ] Rich Text Editor)</Text>
              </Inline>
              <Box paddingBlockStart="space.100">
                <TextArea
                  placeholder="Add a description..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={3}
                />
              </Box>
            </Box>

            {/* Report work for */}
            <Box paddingBlockEnd="space.200">
              <Text weight="bold">Report work for *</Text>
              <Box paddingBlockStart="space.100">
                <Select
                  options={[
                    { label: "NB - Nidhal Ben Brahim", value: "NB" },
                  ]}
                  value={reportWorkFor}
                  onChange={(value) => setReportWorkFor(value)}
                />
              </Box>
              <Text appearance="subtle" size="small" paddingBlockStart="space.050">
                If permitted you can log work for others. Learn how to enable this feature.
              </Text>
            </Box>

            {/* Date */}
            <Box paddingBlockEnd="space.200">
              <Text weight="bold">Date *</Text>
              <Box paddingBlockStart="space.100">
                <Inline space="space.100">
                  <Box width="200px">
                    <DatePicker
                      label=""
                      value={date}
                      onChange={(value) => setDate(value)}
                      placeholder="YYYY-MM-DD"
                    />
                  </Box>
                  <Textfield
                    placeholder="HH:mm"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    width="100px"
                  />
                  <Text appearance="subtle" size="small">
                    Select or start typing.
                  </Text>
                </Inline>
              </Box>
            </Box>

            {/* More options */}
            <Box paddingBlockEnd="space.200">
              <Inline space="space.100">
                <Checkbox
                  label="Repeat this worklog"
                  isChecked={repeatWorklog}
                  onChange={() => setRepeatWorklog(!repeatWorklog)}
                />
                {repeatWorklog && (
                  <>
                    <Text>every day until</Text>
                    <Box width="150px">
                      <DatePicker
                        label=""
                        value={repeatUntil}
                        onChange={(value) => setRepeatUntil(value)}
                        placeholder="YYYY-MM-DD"
                      />
                    </Box>
                  </>
                )}
              </Inline>
            </Box>
          </ModalBody>

          <ModalFooter>
            <Button appearance="subtle" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button appearance="primary" onClick={saveWorklog}>
              Save
            </Button>
          </ModalFooter>
        </Modal>
      )}
    </Box>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);