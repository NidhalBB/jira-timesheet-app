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

import { invoke, view } from "@forge/bridge";

const App = () => {
  const [context, setContext] = useState(null);
  const [worklogs, setWorklogs] = useState([]);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [users, setUsers] = useState([]);
  const [isGlobalPage, setIsGlobalPage] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [issues, setIssues] = useState([]);
  const [selectedIssueKey, setSelectedIssueKey] = useState("");

  // Form fields
  const [timeSpent, setTimeSpent] = useState("");
  const [timeError, setTimeError] = useState("");
  const [comment, setComment] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("09:22");
  const [reportWorkFor, setReportWorkFor] = useState("");
  const [location, setLocation] = useState("Remote");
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
        // Check if this is a global page or issue activity
        const currentView = await view.getContext();
        const isGlobal = currentView?.extension?.key === 'btg-timesheet-global-page';
        setIsGlobalPage(isGlobal);

        const ctx = await invoke("getContext");
        setContext(ctx);

        // If global page, get all issues or show issue selector
        if (isGlobal) {
          // You might want to show a list of recent issues or let user search
          // For now, we'll show a simple issue selector
          const recentIssues = await invoke("getRecentIssues");
          setIssues(recentIssues || []);
        }

        // Load users
        const usersList = await invoke("getUsers");
        setUsers(usersList || []);
        if (usersList && usersList.length > 0) {
          setReportWorkFor(usersList[0].accountId);
        }

        // Load worklogs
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
    const dateObj = new Date(`${dateStr}T${timeStr}:00`);
    const offset = -dateObj.getTimezoneOffset();
    const offsetHours = String(Math.floor(Math.abs(offset) / 60)).padStart(2, '0');
    const offsetMinutes = String(Math.abs(offset) % 60).padStart(2, '0');
    const offsetSign = offset >= 0 ? '+' : '-';
    
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    const hours = String(dateObj.getHours()).padStart(2, '0');
    const minutes = String(dateObj.getMinutes()).padStart(2, '0');
    const seconds = String(dateObj.getSeconds()).padStart(2, '0');
    const milliseconds = String(dateObj.getMilliseconds()).padStart(3, '0');
    
    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.${milliseconds}${offsetSign}${offsetHours}${offsetMinutes}`;
  }

  // Validate time spent
  const validateTimeSpent = (value) => {
    const timeRegex = /^(\d+[hH]\s*)?(\d+[mM])?$/;
    if (!value) {
      setTimeError("Time spent is required");
      return false;
    }
    if (!timeRegex.test(value.trim())) {
      setTimeError("Please enter time in format: 1h 30m or 45m");
      return false;
    }
    setTimeError("");
    return true;
  };

  const handleTimeChange = (e) => {
    const value = e.target.value;
    setTimeSpent(value);
    if (value) {
      validateTimeSpent(value);
    } else {
      setTimeError("");
    }
  };

  async function saveWorklog() {
    try {
      // Validate required fields
      if (!timeSpent) {
        setTimeError("Time spent is required");
        return;
      }
      if (!validateTimeSpent(timeSpent)) {
        return;
      }
      if (!date) {
        setError("Date is required");
        return;
      }
      if (!reportWorkFor) {
        setError("Please select a user to report work for");
        return;
      }

      // For global page, we need to know which issue to log work for
      const issueKey = isGlobalPage ? selectedIssueKey : context?.issue?.key;
      if (!issueKey) {
        setError("Please select an issue");
        return;
      }

      // Format date for Jira
      const formattedDate = formatDateForJira(date, startTime || "09:00");

      // Find selected user
      const selectedUser = users.find(u => u.accountId === reportWorkFor);

      // Prepare worklog data
      const worklogData = {
        timeSpent,
        comment: comment || "",
        started: formattedDate,
        reportWorkFor: reportWorkFor,
        location: location,
        issueKey: issueKey,
        userDisplayName: selectedUser ? selectedUser.displayName : "Unknown",
        userAccountId: selectedUser ? selectedUser.accountId : reportWorkFor,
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

      // Refresh worklogs
      const logs = await invoke("getWorklogs");
      setWorklogs(logs || []);
      
      // Reset form
      setShowModal(false);
      setTimeSpent("");
      setTimeError("");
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

  // Render different content based on where the app is displayed
  const renderIssueSelector = () => {
    if (!isGlobalPage) return null;
    
    return (
      <Box paddingBlockEnd="space.300">
        <Text weight="bold">Select Issue</Text>
        <Box paddingBlockStart="space.100">
          <Select
            options={[
              { label: "Select an issue...", value: "" },
              ...issues.map(issue => ({
                label: `${issue.key} - ${issue.summary}`,
                value: issue.key
              }))
            ]}
            value={selectedIssueKey}
            onChange={(value) => setSelectedIssueKey(value)}
          />
        </Box>
      </Box>
    );
  };

  return (
    <Box padding="space.300">
      {/* HEADER */}
      <Inline alignBlock="center" spread="space-between">
        <Heading size="medium">BTG Timesheet</Heading>
        <Button appearance="primary" onClick={() => setShowModal(true)}>
          + Add Worklog
        </Button>
      </Inline>

      {/* Show different content based on where the app is rendered */}
      {isGlobalPage ? (
        // Global Page View
        <Box paddingBlockStart="space.300">
          <Text>Welcome to BTG Timesheet</Text>
          <Text appearance="subtle" size="small">
            Log work for any issue from this page
          </Text>
          {renderIssueSelector()}
        </Box>
      ) : (
        // Issue Activity View
        <Box paddingBlockStart="space.300">
          <Text>Issue: {context.issue?.key}</Text>
          <Text>Project: {context.project?.key}</Text>
        </Box>
      )}

      {/* WORKLOGS */}
      <Box paddingBlockStart="space.500">
        <Heading size="small">
          Worklogs ({worklogs.length})
          {isGlobalPage && selectedIssueKey && ` for ${selectedIssueKey}`}
        </Heading>
        {worklogs.length === 0 ? (
          <Text appearance="subtle" paddingBlockStart="space.200">
            No worklogs found
          </Text>
        ) : (
          worklogs.map((log) => (
            <Box
              key={log.id}
              padding="space.300"
              paddingBlockEnd="space.500"
              style={{ borderBottom: '1px solid #e6e6e6' }}
            >
              <Heading size="xsmall">👤 {log.author.displayName}</Heading>
              <Text>⏱ {log.timeSpent}</Text>
              <Text>📅 {formatDate(log.started)}</Text>
              <Text>💬 {getComment(log.comment)}</Text>
            </Box>
          ))
        )}
      </Box>

      {/* CLOCKWORK STYLE MODAL */}
      {showModal && (
        <Modal onClose={() => setShowModal(false)}>
          <ModalHeader>
            <ModalTitle>Log Work</ModalTitle>
          </ModalHeader>

          <ModalBody>
            {/* Issue - show selector for global page or key for issue page */}
            <Box paddingBlockEnd="space.200">
              <Text weight="bold">Issue *</Text>
              <Box paddingBlockStart="space.100">
                {isGlobalPage ? (
                  <Select
                    options={[
                      { label: "Select an issue...", value: "" },
                      ...issues.map(issue => ({
                        label: `${issue.key} - ${issue.summary}`,
                        value: issue.key
                      }))
                    ]}
                    value={selectedIssueKey}
                    onChange={(value) => setSelectedIssueKey(value)}
                  />
                ) : (
                  <Text>{context.issue?.key}</Text>
                )}
              </Box>
            </Box>

            {/* Time Spent */}
            <Box paddingBlockEnd="space.200">
              <Text weight="bold">Time Spent</Text>
              <Box paddingBlockStart="space.100">
                <Textfield
                  placeholder="Enter time spent (e.g., 1h 30m)"
                  value={timeSpent}
                  onChange={handleTimeChange}
                />
                {timeError && (
                  <Box paddingBlockStart="space.050">
                    <Text color="red" size="small">
                      {timeError}
                    </Text>
                  </Box>
                )}
              </Box>
            </Box>

            {/* Description */}
            <Box paddingBlockEnd="space.200">
              <Text weight="bold">Description</Text>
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
                  options={users.map(user => ({
                    label: `${user.displayName} (${user.emailAddress || user.accountId})`,
                    value: user.accountId
                  }))}
                  value={reportWorkFor}
                  onChange={(value) => setReportWorkFor(value)}
                />
              </Box>
              <Text appearance="subtle" size="small" paddingBlockStart="space.050">
                Select the user who performed the work
              </Text>
            </Box>

            {/* Location */}
            <Box paddingBlockEnd="space.200">
              <Text weight="bold">Location</Text>
              <Box paddingBlockStart="space.100">
                <Select
                  options={[
                    { label: "Remote", value: "Remote" },
                    { label: "Onsite", value: "Onsite" },
                  ]}
                  value={location}
                  onChange={(value) => setLocation(value)}
                />
              </Box>
            </Box>

            {/* Date */}
            <Box paddingBlockEnd="space.200">
              <Text weight="bold">Date *</Text>
              <Box paddingBlockStart="space.100">
                <Inline space="space.100" alignBlock="center">
                  <Box width="280px">
                    <DatePicker
                      label=""
                      value={date}
                      onChange={(value) => setDate(value)}
                      placeholder="YYYY-MM-DD"
                    />
                  </Box>
                  <Box width="100px">
                    <Textfield
                      placeholder="HH:mm"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                    />
                  </Box>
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