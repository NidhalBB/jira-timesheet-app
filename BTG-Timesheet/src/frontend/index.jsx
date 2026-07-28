import React, { useEffect, useState } from "react";

import ForgeReconciler, {
  Box,
  Button,
  Heading,
  Inline,
  Stack,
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
  Label,
  SectionMessage,
  Lozenge,
  User,
  Popup,
  Pressable,
  xcss,
} from "@forge/react";

import { invoke, view } from "@forge/bridge";

// ---- xcss style definitions (must use design tokens; no arbitrary CSS) ----

const rowStyles = xcss({
  borderBottomWidth: "border.width",
  borderBottomStyle: "solid",
  borderBottomColor: "color.border",
  paddingBlock: "space.150",
});

const emptyStateStyles = xcss({
  backgroundColor: "color.background.neutral",
  borderRadius: "border.radius",
  textAlign: "center",
});

const menuPanelStyles = xcss({
  backgroundColor: "elevation.surface.overlay",
  borderRadius: "border.radius",
  boxShadow: "elevation.shadow.overlay",
  minWidth: "140px",
});

const menuItemStyles = xcss({
  width: "100%",
  textAlign: "left",
  borderRadius: "border.radius",
  ":hover": {
    backgroundColor: "color.background.neutral.subtle.hovered",
  },
});

const menuItemDangerStyles = xcss({
  width: "100%",
  textAlign: "left",
  borderRadius: "border.radius",
  color: "color.text.danger",
  ":hover": {
    backgroundColor: "color.background.neutral.subtle.hovered",
  },
});

const App = () => {
  const [context, setContext] = useState(null);
  const [worklogs, setWorklogs] = useState([]);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [users, setUsers] = useState([]);
  const [isGlobalPage, setIsGlobalPage] = useState(false);
  const [issues, setIssues] = useState([]);
  const [selectedIssueKey, setSelectedIssueKey] = useState("");
  const [issueKey, setIssueKey] = useState("");
  const [openMenuId, setOpenMenuId] = useState(null);
  const [confirmDeleteLog, setConfirmDeleteLog] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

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
  const [editingWorklog, setEditingWorklog] = useState(null);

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

        // Get the issue key from context (for issue activity tab)
        const key = ctx?.issue?.key;
        setIssueKey(key);

        // If global page, get recent issues
        if (isGlobal) {
          const recentIssues = await invoke("getRecentIssues");
          setIssues(recentIssues || []);
        }

        // Load users with avatar URLs
        const usersList = await invoke("getUsers");
        setUsers(usersList || []);
        if (usersList && usersList.length > 0) {
          setReportWorkFor(usersList[0].accountId);
        }

        // Load worklogs
        await loadWorklogs(key);

      } catch (e) {
        console.error(e);
        setError(e.message || String(e));
      }
    }
    load();
  }, []);

  // Reload worklogs when selected issue changes (global page)
  useEffect(() => {
    if (isGlobalPage && selectedIssueKey) {
      loadWorklogs(selectedIssueKey);
    }
  }, [selectedIssueKey, isGlobalPage]);

  const loadWorklogs = async (key) => {
    try {
      const issueKeyToUse = key || issueKey;
      if (!issueKeyToUse) {
        setWorklogs([]);
        return;
      }

      const logs = await invoke("getWorklogs", { issueKey: issueKeyToUse });
      setWorklogs(logs || []);
    } catch (e) {
      console.error('Error loading worklogs:', e);
      setError(e.message || String(e));
    }
  };

  function formatDate(date) {
    const d = new Date(date);
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const year = d.getFullYear();
    return `${month}/${day}/${year}`;
  }

  function formatTime(date) {
    const d = new Date(date);
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  function getCommentText(comment) {
    if (!comment?.content) return "";
    try {
      return (
        comment.content
          .flatMap((block) => block.content || [])
          .map((item) => item.text)
          .filter(Boolean)
          .join(" ") || ""
      );
    } catch {
      return "";
    }
  }

  function extractLocation(comment) {
    const text = getCommentText(comment);
    const match = text.match(/Location:\s*(Remote|Onsite)/i);
    return match ? match[1] : null;
  }

  function cleanComment(comment) {
    const text = getCommentText(comment);
    return text.replace(/\s*\|\s*Location:\s*(Remote|Onsite)/i, '').trim();
  }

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

  // Jira's duration parser requires a space between the hour and minute
  // parts (e.g. "1h 30m"). Without it ("1h30m") the API rejects the
  // worklog with a 400 "Invalid time duration entered" error, so we
  // normalize whatever the user typed before it's ever sent to Jira.
  function normalizeTimeSpent(value) {
    if (!value) return value;
    const trimmed = value.trim();
    const both = trimmed.match(/^(\d+)\s*[hH]\s*(\d+)\s*[mM]$/);
    if (both) return `${both[1]}h ${both[2]}m`;
    const hoursOnly = trimmed.match(/^(\d+)\s*[hH]$/);
    if (hoursOnly) return `${hoursOnly[1]}h`;
    const minutesOnly = trimmed.match(/^(\d+)\s*[mM]$/);
    if (minutesOnly) return `${minutesOnly[1]}m`;
    return trimmed;
  }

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
      setIsLoading(true);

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

      const currentIssueKey = isGlobalPage ? selectedIssueKey : issueKey;
      if (!currentIssueKey) {
        setError("Please select an issue");
        return;
      }

      const formattedDate = formatDateForJira(date, startTime || "09:00");
      const selectedUser = users.find(u => u.accountId === reportWorkFor);

      // Build comment with location if provided
      let fullComment = comment || "";

      const worklogData = {
        timeSpent: normalizeTimeSpent(timeSpent),
        comment: fullComment,
        started: formattedDate,
        reportWorkFor: reportWorkFor,
        location: location,
        issueKey: currentIssueKey,
        userDisplayName: selectedUser ? selectedUser.displayName : "Unknown",
        userAccountId: selectedUser ? selectedUser.accountId : reportWorkFor,
      };

      if (editingWorklog) {
        // Update existing worklog
        await invoke("updateWorklog", {
          ...worklogData,
          worklogId: editingWorklog.id,
        });
      } else {
        // Add new worklog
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
      }

      // Refresh worklogs
      await loadWorklogs(currentIssueKey);

      // Reset form and close modal
      resetForm();
      setShowModal(false);
      setError("");
    } catch (e) {
      console.error(e);
      setError(e.message || String(e));
    } finally {
      setIsLoading(false);
    }
  }

  async function deleteWorklog(worklogId) {
    try {
      setIsLoading(true);
      const currentIssueKey = isGlobalPage ? selectedIssueKey : issueKey;

      await invoke("deleteWorklog", { worklogId, issueKey: currentIssueKey });

      // Refresh worklogs
      await loadWorklogs(currentIssueKey);
    } catch (e) {
      console.error(e);
      setError(e.message || String(e));
    } finally {
      setIsLoading(false);
    }
  }

  function resetForm() {
    setTimeSpent("");
    setTimeError("");
    setComment("");
    setDate(getTodayDate());
    setStartTime("09:22");
    setRepeatWorklog(false);
    setRepeatUntil("");
    setEditingWorklog(null);
  }

  function openEditModal(worklog) {
    setEditingWorklog(worklog);
    setTimeSpent(worklog.timeSpent);
    const cleanCommentText = cleanComment(worklog.comment);
    setComment(cleanCommentText);
    const dateObj = new Date(worklog.started);
    setDate(dateObj.toISOString().split('T')[0]);
    setStartTime(dateObj.toTimeString().slice(0, 5));

    // Find the user who created this worklog
    const user = users.find(u => u.displayName === worklog.author.displayName);
    if (user) {
      setReportWorkFor(user.accountId);
    }

    // Extract location from comment
    const locationExtracted = extractLocation(worklog.comment);
    if (locationExtracted) {
      setLocation(locationExtracted);
    }

    setShowModal(true);
    setOpenMenuId(null);
  }

  if (error) {
    return (
      <Box padding="space.300">
        <SectionMessage appearance="error" title="Error">
          <Text>{error}</Text>
        </SectionMessage>
      </Box>
    );
  }

  if (!context) {
    return <Text>Loading...</Text>;
  }

  const issueOptions = issues.map(issue => ({
    label: `${issue.key} - ${issue.summary}`,
    value: issue.key
  }));

  const userOptions = users.map(user => ({
    label: `${user.displayName} (${user.emailAddress || user.accountId})`,
    value: user.accountId
  }));

  const locationOptions = [
    { label: "Remote", value: "Remote" },
    { label: "Onsite", value: "Onsite" },
  ];

  return (
    <Box padding={isGlobalPage ? "space.300" : "space.200"}>
      {/* Header - Title and Add Button on same line */}
      <Inline spread="space-between" alignBlock="center">
        <Inline space="space.150" alignBlock="center">
          <Heading size="medium">BTG Timesheet</Heading>
        </Inline>
        <Button
          appearance="primary"
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
        >
          + Add Worklog
        </Button>
      </Inline>

      {/* Global Page: Issue Selector */}
      {isGlobalPage && (
        <Box paddingBlockStart="space.300" paddingBlockEnd="space.100">
          <Stack space="space.100">
            <Text weight="bold">Select Issue</Text>
            <Select
              options={issueOptions}
              value={issueOptions.find(o => o.value === selectedIssueKey) || null}
              onChange={(option) => setSelectedIssueKey(option ? option.value : "")}
            />
          </Stack>
        </Box>
      )}

      {/* Worklogs */}
      <Box paddingBlockStart="space.200">
        <Inline spread="space-between" alignBlock="center">
          <Text weight="bold">Worklogs ({worklogs.length})</Text>
        </Inline>

        {worklogs.length === 0 ? (
          <Box xcss={emptyStateStyles} padding="space.300" paddingBlockStart="space.200">
            <Text size="small" color="color.text.subtle">
              {isGlobalPage && !selectedIssueKey ? 'Select an issue to view worklogs' : 'No worklogs found'}
            </Text>
          </Box>
        ) : (
          <Stack space="space.0">
            {worklogs.map((log) => {
              const locationText = extractLocation(log.comment);
              const cleanCommentText = cleanComment(log.comment);

              return (
                <Box key={log.id} xcss={rowStyles}>
                  <Inline spread="space-between" alignBlock="start">
                    <Stack space="space.050">
                      <Inline space="space.100" alignBlock="center" shouldWrap>
                        <User accountId={log.author.accountId} />
                        <Text>has logged</Text>
                        <Text weight="bold">{log.timeSpent}</Text>
                      </Inline>
                      {(locationText || cleanCommentText) && (
                        <Inline space="space.100" alignBlock="center" shouldWrap>
                          {locationText && (
                            <Lozenge appearance="new">{locationText.toUpperCase()}</Lozenge>
                          )}
                          {cleanCommentText && (
                            <Text size="small" color="color.text.subtle">{cleanCommentText}</Text>
                          )}
                        </Inline>
                      )}
                    </Stack>

                    <Inline space="space.150" alignBlock="center">
                      <Stack space="space.0" alignInline="end">
                        <Text size="small" color="color.text.subtle">{formatDate(log.started)}</Text>
                        <Text size="small" color="color.text.subtle">{formatTime(log.started)}</Text>
                      </Stack>

                      <Popup
                        isOpen={openMenuId === log.id}
                        onClose={() => setOpenMenuId(null)}
                        placement="bottom-end"
                        content={() => (
                          <Box xcss={menuPanelStyles} padding="space.050">
                            <Stack space="space.0">
                              <Pressable
                                xcss={menuItemStyles}
                                padding="space.100"
                                onClick={() => openEditModal(log)}
                              >
                                Edit
                              </Pressable>
                              <Pressable
                                xcss={menuItemDangerStyles}
                                padding="space.100"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setConfirmDeleteLog(log);
                                }}
                              >
                                Delete
                              </Pressable>
                            </Stack>
                          </Box>
                        )}
                        trigger={() => (
                          <Button
                            appearance="subtle"
                            isSelected={openMenuId === log.id}
                            onClick={() => setOpenMenuId(openMenuId === log.id ? null : log.id)}
                          >
                            •••
                          </Button>
                        )}
                      />
                    </Inline>
                  </Inline>
                </Box>
              );
            })}
          </Stack>
        )}
      </Box>

      {/* Delete confirmation */}
      {confirmDeleteLog && (
        <Modal onClose={() => setConfirmDeleteLog(null)}>
          <ModalHeader>
            <ModalTitle>Delete worklog?</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <Text>This worklog entry will be permanently deleted. This can&apos;t be undone.</Text>
          </ModalBody>
          <ModalFooter>
            <Button appearance="subtle" onClick={() => setConfirmDeleteLog(null)}>
              Cancel
            </Button>
            <Button
              appearance="danger"
              isDisabled={isLoading}
              onClick={async () => {
                await deleteWorklog(confirmDeleteLog.id);
                setConfirmDeleteLog(null);
              }}
            >
              {isLoading ? 'Deleting...' : 'Delete'}
            </Button>
          </ModalFooter>
        </Modal>
      )}

      {/* Modal */}
      {showModal && (
        <Modal onClose={() => {
          setShowModal(false);
          resetForm();
        }}>
          <ModalHeader>
            <ModalTitle>{editingWorklog ? 'Edit Worklog' : 'Log Work'}</ModalTitle>
          </ModalHeader>

          <ModalBody>
            <Stack space="space.200">
              {/* Issue */}
              <Stack space="space.100">
                <Text weight="bold">Issue *</Text>
                {isGlobalPage ? (
                  <Select
                    options={issueOptions}
                    value={issueOptions.find(o => o.value === selectedIssueKey) || null}
                    onChange={(option) => setSelectedIssueKey(option ? option.value : "")}
                  />
                ) : (
                  <Text>{issueKey}</Text>
                )}
              </Stack>

              {/* Time Spent */}
              <Stack space="space.100">
                <Text weight="bold">Time Spent</Text>
                <Textfield
                  placeholder="Enter time spent (e.g., 1h 30m)"
                  value={timeSpent}
                  onChange={handleTimeChange}
                />
                {timeError && (
                  <Text color="color.text.danger" size="small">{timeError}</Text>
                )}
              </Stack>

              {/* Description */}
              <Stack space="space.100">
                <Text weight="bold">Description</Text>
                <TextArea
                  placeholder="Add a description..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={3}
                />
              </Stack>

              {/* Report work for */}
              <Stack space="space.100">
                <Text weight="bold">Report work for *</Text>
                <Select
                  options={userOptions}
                  value={userOptions.find(o => o.value === reportWorkFor) || null}
                  onChange={(option) => setReportWorkFor(option ? option.value : "")}
                />
                <Text size="small" color="color.text.subtle">
                  Select the user who performed the work
                </Text>
              </Stack>

              {/* Location */}
              <Stack space="space.100">
                <Text weight="bold">Location</Text>
                <Select
                  options={locationOptions}
                  value={locationOptions.find(o => o.value === location) || null}
                  onChange={(option) => setLocation(option ? option.value : "Remote")}
                />
              </Stack>

              {/* Date */}
              <Stack space="space.100">
                <Text weight="bold">Date *</Text>
                <Inline space="space.100" alignBlock="center">
                  <DatePicker
                    value={date}
                    onChange={(value) => setDate(value)}
                    placeholder="YYYY-MM-DD"
                    shouldShowCalendarButton
                  />
                  <Textfield
                    placeholder="HH:mm"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    width={100}
                  />
                </Inline>
                <Text size="small" color="color.text.subtle">Select or start typing.</Text>
              </Stack>

              {/* Repeat */}
              <Stack space="space.100">
                <Checkbox
                  label="Repeat this worklog"
                  isChecked={repeatWorklog}
                  onChange={() => setRepeatWorklog(!repeatWorklog)}
                />
                {repeatWorklog && (
                  <Inline space="space.100" alignBlock="center">
                    <Text>every day until</Text>
                    <DatePicker
                      value={repeatUntil}
                      onChange={(value) => setRepeatUntil(value)}
                      placeholder="YYYY-MM-DD"
                    />
                  </Inline>
                )}
              </Stack>
            </Stack>
          </ModalBody>

          <ModalFooter>
            <Button
              appearance="subtle"
              onClick={() => {
                setShowModal(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button
              appearance="primary"
              onClick={saveWorklog}
              isDisabled={isLoading}
            >
              {isLoading ? 'Saving...' : (editingWorklog ? 'Update' : 'Save')}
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