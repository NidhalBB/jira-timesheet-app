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
  Spinner,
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

// ---- Timesheet grid styles ----

const DAY_COL_WIDTH = "44px";
const NAME_COL_WIDTH = "220px";
const TOTAL_COL_WIDTH = "64px";

const scrollContainerStyles = xcss({ overflow: "auto" });

const gridHeaderRowStyles = xcss({
  borderBottomWidth: "border.width",
  borderBottomStyle: "solid",
  borderBottomColor: "color.border",
  backgroundColor: "elevation.surface.sunken",
});

const gridTotalRowStyles = xcss({
  borderTopWidth: "border.width",
  borderTopStyle: "solid",
  borderTopColor: "color.border",
  backgroundColor: "elevation.surface.sunken",
});

const gridRowStyles = xcss({
  borderBottomWidth: "border.width",
  borderBottomStyle: "solid",
  borderBottomColor: "color.border",
});

const nameColStyles = xcss({ width: NAME_COL_WIDTH, minWidth: NAME_COL_WIDTH });

const totalColStyles = xcss({
  width: TOTAL_COL_WIDTH,
  minWidth: TOTAL_COL_WIDTH,
  textAlign: "center",
});

const dayCellStyles = xcss({
  width: DAY_COL_WIDTH,
  minWidth: DAY_COL_WIDTH,
  textAlign: "center",
});

const dayCellWeekendStyles = xcss({
  width: DAY_COL_WIDTH,
  minWidth: DAY_COL_WIDTH,
  textAlign: "center",
  backgroundColor: "color.background.neutral",
});

const dayCellTodayStyles = xcss({
  width: DAY_COL_WIDTH,
  minWidth: DAY_COL_WIDTH,
  textAlign: "center",
  backgroundColor: "color.background.selected",
});

const expandArrowStyles = xcss({
  width: "100%",
  textAlign: "left",
});

const addColumnBoxStyles = xcss({ minWidth: "160px" });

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

  // Which sidebar page we're rendering as. Driven by context.moduleKey,
  // NOT by an in-page tab switcher - each value corresponds to a
  // separate jira:globalPage entry in manifest.yml.
  //   'mywork'      -> btg-timesheet-mywork-page
  //   'timesheet'   -> btg-timesheet-global-page
  //   'placeholder' -> any future sidebar entry (Reports, Teams, etc.)
  //                    that doesn't have a real implementation yet
  const [pageMode, setPageMode] = useState('timesheet');
  const [moduleKey, setModuleKey] = useState(null);

  // Timesheet grid (global page only)
  const [activeTab, setActiveTab] = useState(1); // 0 = My Work, 1 = Timesheet (mirrors pageMode)
  const [monthDate, setMonthDate] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });
  const [projects, setProjects] = useState([]);
  const [projectFilter, setProjectFilter] = useState("");
  const [myWorkRows, setMyWorkRows] = useState([]);
  const [timesheetRows, setTimesheetRows] = useState([]);
  const [gridLoading, setGridLoading] = useState(false);
  const [expandedUsers, setExpandedUsers] = useState(new Set());

  // ---- Clockwork-style toolbar state ----
  const [showAsMode, setShowAsMode] = useState("time"); // 'time' | 'days'
  const [extraColumn, setExtraColumn] = useState("none"); // 'none' | 'project'
  const [showTotalsRow, setShowTotalsRow] = useState(true);
  const [userFilter, setUserFilter] = useState(""); // accountId, applies to Timesheet page only
  const [showFilterPicker, setShowFilterPicker] = useState(false);
  const [showProjectsPicker, setShowProjectsPicker] = useState(false);
  const [showIssuesBreakdown, setShowIssuesBreakdown] = useState(true);

  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveViewName, setSaveViewName] = useState("");
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [savedViews, setSavedViews] = useState([]);
  const [loadingSavedViews, setLoadingSavedViews] = useState(false);

  const [showExportModal, setShowExportModal] = useState(false);
  const [exportCsvText, setExportCsvText] = useState("");

  const [showImportModal, setShowImportModal] = useState(false);
  const [importCsvText, setImportCsvText] = useState("");
  const [importIssueKeyForBulk, setImportIssueKeyForBulk] = useState("");
  const [importResultMsg, setImportResultMsg] = useState("");
  const [importLoading, setImportLoading] = useState(false);

  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailTo, setEmailTo] = useState("");
  const [emailSubject, setEmailSubject] = useState("BTG Timesheet Report");
  const [emailSending, setEmailSending] = useState(false);

  // Generic "not built yet" info modal - covers Approvals, Location
  // filter, and any other toolbar icon that's a placeholder for now.
  const [placeholderInfo, setPlaceholderInfo] = useState(null); // { title, message }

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

  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  useEffect(() => {
    if (!date) {
      setDate(getTodayDate());
    }
  }, []);

  useEffect(() => {
    async function load() {
      try {
        const currentView = await view.getContext();
        const extType = currentView?.extension?.type;
        const modKey = currentView?.moduleKey;
        setModuleKey(modKey);

        const ctx = await invoke("getContext");
        setContext(ctx);

        const key = ctx?.issue?.key;
        setIssueKey(key);

        const isGlobal = extType === 'jira:globalPage' || !key;
        setIsGlobalPage(isGlobal);

        let mode = 'timesheet';
        if (isGlobal) {
          if (modKey === 'btg-timesheet-mywork-page') {
            mode = 'mywork';
          } else if (modKey === 'btg-timesheet-global-page' || !modKey) {
            mode = 'timesheet';
          } else {
            mode = 'placeholder';
          }
        }
        setPageMode(mode);
        setActiveTab(mode === 'mywork' ? 0 : 1);

        if (isGlobal && mode !== 'placeholder') {
          const recentIssues = await invoke("getRecentIssues");
          setIssues(recentIssues || []);
          const projectList = await invoke("getProjects");
          setProjects(projectList || []);
        }

        const usersList = await invoke("getUsers");
        setUsers(usersList || []);
        if (usersList && usersList.length > 0) {
          setReportWorkFor(usersList[0].accountId);
        }

        await loadWorklogs(key);

      } catch (e) {
        console.error(e);
        setError(e.message || String(e));
      }
    }
    load();
  }, []);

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

  function pad2(n) { return String(n).padStart(2, '0'); }
  function toIsoDate(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
  function getMonthRange(d) {
    const start = new Date(d.getFullYear(), d.getMonth(), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    return { startIso: toIsoDate(start), endIso: toIsoDate(end) };
  }

  function getMonthDays(d) {
    const year = d.getFullYear();
    const month = d.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const todayIso = getTodayDate();
    const weekdayLabels = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
    const days = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(year, month, day);
      const iso = `${year}-${pad2(month + 1)}-${pad2(day)}`;
      const dow = dateObj.getDay();
      days.push({
        iso, dayNum: day, weekdayLabel: weekdayLabels[dow],
        isWeekend: dow === 0 || dow === 6, isToday: iso === todayIso,
      });
    }
    return days;
  }

  function formatHours(hours) {
    const totalMinutes = Math.round((hours || 0) * 60);
    const hh = Math.floor(totalMinutes / 60);
    const mm = totalMinutes % 60;
    return `${pad2(hh)}:${pad2(mm)}`;
  }

  function formatHoursByMode(hours, mode) {
    if (mode === "days") {
      const days = (hours || 0) / 8;
      return `${days.toFixed(2)}d`;
    }
    return formatHours(hours);
  }

  const monthLabel = monthDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });

  function goToPrevMonth() { setMonthDate(d => new Date(d.getFullYear(), d.getMonth() - 1, 1)); }
  function goToNextMonth() { setMonthDate(d => new Date(d.getFullYear(), d.getMonth() + 1, 1)); }
  function goToCurrentMonth() { const d = new Date(); d.setDate(1); setMonthDate(d); }

  async function loadGridData() {
    setGridLoading(true);
    try {
      const { startIso, endIso } = getMonthRange(monthDate);
      if (activeTab === 0) {
        const result = await invoke("getTimesheetData", { monthStart: startIso, monthEnd: endIso, scope: "me" });
        setMyWorkRows(result?.rows || []);
      } else {
        const result = await invoke("getTimesheetData", {
          monthStart: startIso, monthEnd: endIso, scope: "all", projectKey: projectFilter || undefined,
        });
        setTimesheetRows(result?.rows || []);
      }
    } catch (e) {
      console.error('Error loading timesheet grid:', e);
      setError(e.message || String(e));
    } finally {
      setGridLoading(false);
    }
  }

  useEffect(() => {
    if (isGlobalPage && pageMode !== 'placeholder') {
      loadGridData();
    }
  }, [isGlobalPage, pageMode, activeTab, monthDate, projectFilter]);

  function toggleUserExpanded(accountId) {
    setExpandedUsers(prev => {
      const next = new Set(prev);
      if (next.has(accountId)) next.delete(accountId); else next.add(accountId);
      return next;
    });
  }

  const visibleTimesheetRows = userFilter
    ? timesheetRows.filter(u => u.accountId === userFilter)
    : timesheetRows;

  const allExpanded =
    visibleTimesheetRows.length > 0 &&
    visibleTimesheetRows.every(u => expandedUsers.has(u.accountId));

  function expandAllUsers() { setExpandedUsers(new Set(visibleTimesheetRows.map(u => u.accountId))); }
  function collapseAllUsers() { setExpandedUsers(new Set()); }

  function formatDate(date) {
    const d = new Date(date);
    return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`;
  }
  function formatTime(date) {
    const d = new Date(date);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function getCommentText(comment) {
    if (!comment?.content) return "";
    try {
      return (comment.content.flatMap((block) => block.content || []).map((item) => item.text).filter(Boolean).join(" ") || "");
    } catch { return ""; }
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
    if (!value) { setTimeError("Time spent is required"); return false; }
    if (!timeRegex.test(value.trim())) { setTimeError("Please enter time in format: 1h 30m or 45m"); return false; }
    setTimeError("");
    return true;
  };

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
    if (value) validateTimeSpent(value); else setTimeError("");
  };

  async function saveWorklog() {
    try {
      setIsLoading(true);
      if (!timeSpent) { setTimeError("Time spent is required"); return; }
      if (!validateTimeSpent(timeSpent)) return;
      if (!date) { setError("Date is required"); return; }
      if (!reportWorkFor) { setError("Please select a user to report work for"); return; }

      const currentIssueKey = isGlobalPage ? selectedIssueKey : issueKey;
      if (!currentIssueKey) { setError("Please select an issue"); return; }

      const formattedDate = formatDateForJira(date, startTime || "09:00");
      const selectedUser = users.find(u => u.accountId === reportWorkFor);

      let fullComment = comment || "";
      if (location) {
        fullComment = fullComment ? `${fullComment} | Location: ${location}` : `Location: ${location}`;
      }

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
        await invoke("updateWorklog", { ...worklogData, worklogId: editingWorklog.id });
      } else {
        await invoke("addWorklog", worklogData);
        if (repeatWorklog) {
          const todayDate = getTodayDate();
          if (todayDate !== date) {
            const todayFormattedDate = formatDateForJira(todayDate, startTime || "09:00");
            await invoke("addWorklog", { ...worklogData, started: todayFormattedDate });
          }
        }
      }

      await loadWorklogs(currentIssueKey);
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

    const user = users.find(u => u.displayName === worklog.author.displayName);
    if (user) setReportWorkFor(user.accountId);

    const locationExtracted = extractLocation(worklog.comment);
    if (locationExtracted) setLocation(locationExtracted);

    setShowModal(true);
    setOpenMenuId(null);
  }

  function buildCsv(rows, isUserScope) {
    const days = getMonthDays(monthDate);
    const header = ['Name', 'Total (h)', ...days.map(d => d.iso)];
    const lines = [header.join(',')];
    rows.forEach(r => {
      const name = isUserScope ? r.displayName : `${r.issueKey} - ${r.summary}`;
      const vals = days.map(d => (r.dailyHours[d.iso] || 0).toFixed(2));
      lines.push([`"${String(name).replace(/"/g, '""')}"`, r.total.toFixed(2), ...vals].join(','));
    });
    return lines.join('\n');
  }

  function handleExport() {
    const isUserScope = activeTab === 1;
    const rows = isUserScope ? visibleTimesheetRows : myWorkRows;
    setExportCsvText(buildCsv(rows, isUserScope));
    setShowExportModal(true);
  }

  async function handleImportSubmit() {
    setImportLoading(true);
    setImportResultMsg('');
    try {
      const targetIssueKey = importIssueKeyForBulk || (isGlobalPage ? selectedIssueKey : issueKey);
      if (!targetIssueKey) { setImportResultMsg('Please choose an issue to import into.'); return; }

      const lines = importCsvText.trim().split('\n').filter(Boolean);
      const rows = lines
        .map(line => {
          const [dateStr, timeStr, ...commentParts] = line.split(',');
          return { date: (dateStr || '').trim(), timeSpent: (timeStr || '').trim(), comment: commentParts.join(',').trim() };
        })
        .filter(r => r.date && r.timeSpent);

      if (rows.length === 0) { setImportResultMsg('No valid rows found. Expected format: date,timeSpent,comment'); return; }

      const result = await invoke('bulkImportWorklogs', { issueKey: targetIssueKey, rows });
      setImportResultMsg(
        `Imported ${result?.imported || 0} of ${rows.length} row(s).` +
        (result?.errors?.length ? ` Errors: ${result.errors.join('; ')}` : '')
      );
      await loadWorklogs(targetIssueKey);
      if (isGlobalPage) await loadGridData();
    } catch (e) {
      setImportResultMsg(`Import failed: ${e.message || String(e)}`);
    } finally {
      setImportLoading(false);
    }
  }

  async function handleSaveView() {
    try {
      await invoke('saveTimesheetView', { name: saveViewName, config: { projectFilter, showAsMode, userFilter } });
      setShowSaveModal(false);
      setSaveViewName('');
    } catch (e) {
      setError(e.message || String(e));
    }
  }

  async function openLoadModal() {
    setShowLoadModal(true);
    setLoadingSavedViews(true);
    try {
      const views = await invoke('listTimesheetViews');
      setSavedViews(views || []);
    } catch (e) {
      setError(e.message || String(e));
    } finally {
      setLoadingSavedViews(false);
    }
  }

  function applySavedView(savedView) {
    // Note: pageMode/activeTab is fixed by which sidebar entry you're on
    // (My Work vs Timesheet), not by the saved view - so only restore
    // the filters/display options here.
    const cfg = savedView.config || {};
    if (cfg.projectFilter !== undefined) setProjectFilter(cfg.projectFilter);
    if (cfg.showAsMode) setShowAsMode(cfg.showAsMode);
    if (cfg.userFilter !== undefined) setUserFilter(cfg.userFilter);
    setShowLoadModal(false);
  }

  async function deleteSavedView(name) {
    try {
      await invoke('deleteTimesheetView', { name });
      setSavedViews(prev => prev.filter(v => v.name !== name));
    } catch (e) {
      setError(e.message || String(e));
    }
  }

  async function handleSendEmail() {
    setEmailSending(true);
    try {
      const isUserScope = activeTab === 1;
      const rows = isUserScope ? visibleTimesheetRows : myWorkRows;
      const csv = buildCsv(rows, isUserScope);
      const result = await invoke('emailTimesheetReport', {
        to: emailTo, subject: emailSubject, body: `Timesheet report for ${monthLabel}\n\n${csv}`,
      });
      if (result?.warning) setError(result.warning);
      setShowEmailModal(false);
    } catch (e) {
      setError(e.message || String(e));
    } finally {
      setEmailSending(false);
    }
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

  const issueOptions = issues.map(issue => ({ label: `${issue.key} - ${issue.summary}`, value: issue.key }));
  const userOptions = users.map(user => ({ label: `${user.displayName} (${user.emailAddress || user.accountId})`, value: user.accountId }));
  const locationOptions = [{ label: "Remote", value: "Remote" }, { label: "Onsite", value: "Onsite" }];

  return (
    <Box padding={isGlobalPage ? "space.300" : "space.200"}>
      <Inline spread="space-between" alignBlock="center">
        <Inline space="space.150" alignBlock="center">
          <Heading size="medium">BTG Timesheet</Heading>
          {!isGlobalPage && issueKey && (
            <Text color="color.text.subtle" weight="medium">{issueKey}</Text>
          )}
        </Inline>

        {isGlobalPage ? (
          pageMode !== 'placeholder' && (
            <Inline space="space.100" alignBlock="center">
              <Button appearance="subtle" onClick={() => setShowSaveModal(true)}>Save as</Button>
              <Button appearance="subtle" onClick={openLoadModal}>Load</Button>
            </Inline>
          )
        ) : (
          <Button appearance="primary" onClick={() => { resetForm(); setShowModal(true); }}>
            + Add Worklog
          </Button>
        )}
      </Inline>

      {isGlobalPage && pageMode === 'placeholder' && (
        <Box paddingBlockStart="space.400">
          <Box xcss={emptyStateStyles} padding="space.400">
            <Stack space="space.100" alignInline="center">
              <Text weight="bold">This page isn't built yet</Text>
              <Text size="small" color="color.text.subtle">
                Add a real resolver/frontend for the "{moduleKey}" module when you're ready for it.
              </Text>
            </Stack>
          </Box>
        </Box>
      )}

      {isGlobalPage && pageMode !== 'placeholder' && (
        <Box paddingBlockStart="space.300">
          <Inline spread="space-between" alignBlock="center">
            <Inline space="space.100" alignBlock="center">
              <Button appearance="subtle" onClick={goToPrevMonth}>‹</Button>
              <Button appearance="subtle" onClick={goToCurrentMonth}>📅 Current Month</Button>
              <Button appearance="subtle" onClick={goToNextMonth}>›</Button>
              <Text weight="bold">{monthLabel}</Text>

              {pageMode === 'timesheet' && (
                <>
                  <Button appearance="subtle" onClick={() => setShowProjectsPicker(v => !v)}>
                    📁 Projects{' '}
                    <Lozenge appearance="default">
                      {projectFilter ? (projects.find(p => p.key === projectFilter) || {}).key || '1' : 'all'}
                    </Lozenge>
                  </Button>
                  <Button
                    appearance="subtle"
                    onClick={() => setPlaceholderInfo({
                      title: 'Location filter',
                      message: "Filtering the grid by Remote/Onsite isn't wired up yet - each worklog already stores its location (visible as a lozenge on the issue activity panel). Say the word and I'll add it to the grid too.",
                    })}
                  >
                    🌍 Location
                  </Button>
                </>
              )}
            </Inline>
            <Button appearance="primary" onClick={() => { resetForm(); setShowModal(true); }}>
              + Add Worklog
            </Button>
          </Inline>

          {pageMode === 'timesheet' && showProjectsPicker && (
            <Box paddingBlockStart="space.100" xcss={nameColStyles}>
              <Select
                placeholder="All projects"
                options={[{ label: "All projects", value: "" }, ...projects.map(p => ({ label: `${p.name} (${p.key})`, value: p.key }))]}
                value={
                  projectFilter
                    ? { label: (projects.find(p => p.key === projectFilter) || {}).name || projectFilter, value: projectFilter }
                    : { label: "All projects", value: "" }
                }
                onChange={(option) => { setProjectFilter(option ? option.value : ""); setShowProjectsPicker(false); }}
              />
            </Box>
          )}

          {pageMode === 'timesheet' && (
            <>
              <Box paddingBlockStart="space.150">
                <Inline space="space.100" alignBlock="center">
                  <Text size="small" weight="bold" color="color.text.subtle">FILTER</Text>
                  {userFilter && (
                    <Lozenge appearance="default">
                      {(users.find(u => u.accountId === userFilter) || {}).displayName || 'User'}
                    </Lozenge>
                  )}
                  {userFilter && (
                    <Button appearance="subtle" spacing="compact" onClick={() => setUserFilter("")}>✕</Button>
                  )}
                  <Button appearance="subtle" spacing="compact" onClick={() => setShowFilterPicker(v => !v)}>+</Button>
                </Inline>
                {showFilterPicker && (
                  <Box paddingBlockStart="space.100" xcss={nameColStyles}>
                    <Select
                      placeholder="Filter by user"
                      options={[{ label: 'All users', value: '' }, ...userOptions]}
                      value={userOptions.find(o => o.value === userFilter) || { label: 'All users', value: '' }}
                      onChange={(option) => { setUserFilter(option ? option.value : ""); setShowFilterPicker(false); }}
                    />
                  </Box>
                )}
              </Box>

              <Box paddingBlockStart="space.150">
                <Inline spread="space-between" alignBlock="center">
                  <Inline space="space.100" alignBlock="center">
                    <Text size="small" weight="bold" color="color.text.subtle">BREAKDOWN</Text>
                    <Lozenge appearance="inprogress">Users</Lozenge>
                    {showIssuesBreakdown ? (
                      <Inline space="space.050" alignBlock="center">
                        <Lozenge appearance="inprogress">Issues</Lozenge>
                        <Button appearance="subtle" spacing="compact" onClick={() => setShowIssuesBreakdown(false)}>✕</Button>
                      </Inline>
                    ) : (
                      <Button appearance="subtle" spacing="compact" onClick={() => setShowIssuesBreakdown(true)}>+</Button>
                    )}
                  </Inline>
                  <Inline space="space.150" alignBlock="center">
                    <Text size="small" weight="bold" color="color.text.subtle">SHOW AS</Text>
                    <Button appearance={showAsMode === "time" ? "primary" : "subtle"} spacing="compact" onClick={() => setShowAsMode("time")}>Time</Button>
                    <Button appearance={showAsMode === "days" ? "primary" : "subtle"} spacing="compact" onClick={() => setShowAsMode("days")}>Days</Button>
                    <Button appearance="subtle" spacing="compact" onClick={handleExport}>⬇</Button>
                    <Button appearance="subtle" spacing="compact" onClick={() => { setImportResultMsg(''); setShowImportModal(true); }}>⬆</Button>
                    <Button appearance="subtle" spacing="compact" onClick={() => setShowEmailModal(true)}>✉</Button>
                    <Button
                      appearance="subtle"
                      spacing="compact"
                      onClick={() => setPlaceholderInfo({
                        title: 'Approvals',
                        message: "Approval workflows aren't built yet - this button is here to match the Clockwork toolbar layout. Say the word if you want a real submit → manager approve/reject flow and I'll build it.",
                      })}
                    >
                      ✓
                    </Button>
                  </Inline>
                </Inline>
              </Box>
            </>
          )}

          {pageMode === 'mywork' && (
            <Box paddingBlockStart="space.200">
              <Inline spread="space-between" alignBlock="center">
                <Box xcss={addColumnBoxStyles}>
                  <Select
                    appearance="subtle"
                    placeholder="Add column"
                    options={[{ label: 'Add column', value: 'none' }, { label: '+ Project', value: 'project' }]}
                    value={extraColumn === 'project' ? { label: '+ Project', value: 'project' } : { label: 'Add column', value: 'none' }}
                    onChange={(option) => setExtraColumn(option ? option.value : 'none')}
                  />
                </Box>
                <Button appearance="subtle" spacing="compact" onClick={() => setShowTotalsRow(v => !v)}>
                  Σ {showTotalsRow ? 'Hide totals' : 'Show totals'}
                </Button>
              </Inline>

              <Box paddingBlockStart="space.100">
              {gridLoading ? (
                <Inline alignInline="center"><Spinner size="medium" /></Inline>
              ) : myWorkRows.length === 0 ? (
                <Box xcss={emptyStateStyles} padding="space.300">
                  <Text size="small" color="color.text.subtle">No worklogs found for this month</Text>
                </Box>
              ) : (
                <Box xcss={scrollContainerStyles}>
                  <Stack space="space.0">
                    <Inline space="space.0" xcss={gridHeaderRowStyles}>
                      <Box xcss={nameColStyles} padding="space.100"><Text weight="bold" size="small">Issue</Text></Box>
                      <Box xcss={totalColStyles} padding="space.100"><Text weight="bold" size="small">Total</Text></Box>
                      {getMonthDays(monthDate).map(day => (
                        <Box key={day.iso} xcss={day.isToday ? dayCellTodayStyles : day.isWeekend ? dayCellWeekendStyles : dayCellStyles} padding="space.100">
                          <Stack space="space.0" alignInline="center">
                            <Text size="small" weight="bold">{day.dayNum}</Text>
                            <Text size="small" color="color.text.subtle">{day.weekdayLabel}</Text>
                          </Stack>
                        </Box>
                      ))}
                    </Inline>

                    {myWorkRows.map(row => (
                      <Inline key={row.issueKey} space="space.0" xcss={gridRowStyles}>
                        <Box xcss={nameColStyles} padding="space.100">
                          <Text weight="medium" size="small">{row.issueKey}</Text>
                          <Text size="small" color="color.text.subtle" maxLines={1}>{row.summary}</Text>
                          {extraColumn === 'project' && row.projectKey && (
                            <Text size="small" color="color.text.subtle">{row.projectKey}</Text>
                          )}
                        </Box>
                        <Box xcss={totalColStyles} padding="space.100">
                          <Text weight="bold" size="small">{formatHoursByMode(row.total, showAsMode)}</Text>
                        </Box>
                        {getMonthDays(monthDate).map(day => (
                          <Box key={day.iso} xcss={day.isToday ? dayCellTodayStyles : day.isWeekend ? dayCellWeekendStyles : dayCellStyles} padding="space.100">
                            <Text size="small" color={row.dailyHours[day.iso] ? "color.text" : "color.text.subtlest"}>
                              {formatHoursByMode(row.dailyHours[day.iso], showAsMode)}
                            </Text>
                          </Box>
                        ))}
                      </Inline>
                    ))}

                    {showTotalsRow && (
                      <Inline space="space.0" xcss={gridTotalRowStyles}>
                        <Box xcss={nameColStyles} padding="space.100"><Text weight="bold" size="small">Total</Text></Box>
                        <Box xcss={totalColStyles} padding="space.100">
                          <Text weight="bold" size="small">
                            {formatHoursByMode(myWorkRows.reduce((sum, r) => sum + r.total, 0), showAsMode)}
                          </Text>
                        </Box>
                        {getMonthDays(monthDate).map(day => (
                          <Box key={day.iso} xcss={day.isToday ? dayCellTodayStyles : day.isWeekend ? dayCellWeekendStyles : dayCellStyles} padding="space.100">
                            <Text weight="bold" size="small">
                              {formatHoursByMode(myWorkRows.reduce((sum, r) => sum + (r.dailyHours[day.iso] || 0), 0), showAsMode)}
                            </Text>
                          </Box>
                        ))}
                      </Inline>
                    )}
                  </Stack>
                </Box>
              )}
              </Box>
            </Box>
          )}

          {pageMode === 'timesheet' && (
            <Box paddingBlockStart="space.200">
              <Inline spread="space-between" alignBlock="center">
                <Inline space="space.100" alignBlock="center">
                  <Button appearance="subtle" spacing="compact" onClick={allExpanded ? collapseAllUsers : expandAllUsers}>
                    {allExpanded ? '⌄ Collapse all' : '› Expand all'}
                  </Button>
                  <Box xcss={addColumnBoxStyles}>
                    <Select
                      appearance="subtle"
                      placeholder="Add column"
                      options={[{ label: 'Add column', value: 'none' }, { label: '+ Project', value: 'project' }]}
                      value={extraColumn === 'project' ? { label: '+ Project', value: 'project' } : { label: 'Add column', value: 'none' }}
                      onChange={(option) => setExtraColumn(option ? option.value : 'none')}
                    />
                  </Box>
                </Inline>
                <Button appearance="subtle" spacing="compact" onClick={() => setShowTotalsRow(v => !v)}>
                  Σ {showTotalsRow ? 'Hide totals' : 'Show totals'}
                </Button>
              </Inline>

              <Box paddingBlockStart="space.100">
              {gridLoading ? (
                <Inline alignInline="center"><Spinner size="medium" /></Inline>
              ) : visibleTimesheetRows.length === 0 ? (
                <Box xcss={emptyStateStyles} padding="space.300">
                  <Text size="small" color="color.text.subtle">No worklogs found for this month</Text>
                </Box>
              ) : (
                <Box xcss={scrollContainerStyles}>
                  <Stack space="space.0">
                    <Inline space="space.0" xcss={gridHeaderRowStyles}>
                      <Box xcss={nameColStyles} padding="space.100"><Text weight="bold" size="small">Users / Issues</Text></Box>
                      <Box xcss={totalColStyles} padding="space.100"><Text weight="bold" size="small">Total</Text></Box>
                      {getMonthDays(monthDate).map(day => (
                        <Box key={day.iso} xcss={day.isToday ? dayCellTodayStyles : day.isWeekend ? dayCellWeekendStyles : dayCellStyles} padding="space.100">
                          <Stack space="space.0" alignInline="center">
                            <Text size="small" weight="bold">{day.dayNum}</Text>
                            <Text size="small" color="color.text.subtle">{day.weekdayLabel}</Text>
                          </Stack>
                        </Box>
                      ))}
                    </Inline>

                    {visibleTimesheetRows.map(user => {
                      const isExpanded = showIssuesBreakdown && expandedUsers.has(user.accountId);
                      return (
                        <React.Fragment key={user.accountId}>
                          <Inline space="space.0" xcss={gridRowStyles}>
                            <Box xcss={nameColStyles} padding="space.100">
                              {showIssuesBreakdown ? (
                                <Pressable xcss={expandArrowStyles} onClick={() => toggleUserExpanded(user.accountId)}>
                                  <Inline space="space.100" alignBlock="center">
                                    <Text size="small">{isExpanded ? '⌄' : '›'}</Text>
                                    <User accountId={user.accountId} />
                                  </Inline>
                                </Pressable>
                              ) : (
                                <User accountId={user.accountId} />
                              )}
                            </Box>
                            <Box xcss={totalColStyles} padding="space.100">
                              <Text weight="bold" size="small">{formatHoursByMode(user.total, showAsMode)}</Text>
                            </Box>
                            {getMonthDays(monthDate).map(day => (
                              <Box key={day.iso} xcss={day.isToday ? dayCellTodayStyles : day.isWeekend ? dayCellWeekendStyles : dayCellStyles} padding="space.100">
                                <Text size="small" color={user.dailyHours[day.iso] ? "color.text" : "color.text.subtlest"}>
                                  {formatHoursByMode(user.dailyHours[day.iso], showAsMode)}
                                </Text>
                              </Box>
                            ))}
                          </Inline>

                          {isExpanded && user.issues.map(issueRow => (
                            <Inline key={`${user.accountId}-${issueRow.issueKey}`} space="space.0" xcss={gridRowStyles}>
                              <Box xcss={nameColStyles} padding="space.100" paddingInlineStart="space.400">
                                <Text size="small">{issueRow.issueKey}</Text>
                                <Text size="small" color="color.text.subtle" maxLines={1}>{issueRow.summary}</Text>
                                {extraColumn === 'project' && issueRow.projectKey && (
                                  <Text size="small" color="color.text.subtle">{issueRow.projectKey}</Text>
                                )}
                              </Box>
                              <Box xcss={totalColStyles} padding="space.100">
                                <Text size="small" color="color.text.subtle">{formatHoursByMode(issueRow.total, showAsMode)}</Text>
                              </Box>
                              {getMonthDays(monthDate).map(day => (
                                <Box key={day.iso} xcss={day.isToday ? dayCellTodayStyles : day.isWeekend ? dayCellWeekendStyles : dayCellStyles} padding="space.100">
                                  <Text size="small" color="color.text.subtle">
                                    {formatHoursByMode(issueRow.dailyHours[day.iso], showAsMode)}
                                  </Text>
                                </Box>
                              ))}
                            </Inline>
                          ))}
                        </React.Fragment>
                      );
                    })}

                    {showTotalsRow && (
                      <Inline space="space.0" xcss={gridTotalRowStyles}>
                        <Box xcss={nameColStyles} padding="space.100"><Text weight="bold" size="small">Total</Text></Box>
                        <Box xcss={totalColStyles} padding="space.100">
                          <Text weight="bold" size="small">
                            {formatHoursByMode(visibleTimesheetRows.reduce((sum, r) => sum + r.total, 0), showAsMode)}
                          </Text>
                        </Box>
                        {getMonthDays(monthDate).map(day => (
                          <Box key={day.iso} xcss={day.isToday ? dayCellTodayStyles : day.isWeekend ? dayCellWeekendStyles : dayCellStyles} padding="space.100">
                            <Text weight="bold" size="small">
                              {formatHoursByMode(visibleTimesheetRows.reduce((sum, r) => sum + (r.dailyHours[day.iso] || 0), 0), showAsMode)}
                            </Text>
                          </Box>
                        ))}
                      </Inline>
                    )}
                  </Stack>
                </Box>
              )}
              </Box>
            </Box>
          )}
        </Box>
      )}

      {!isGlobalPage && (
        <Box paddingBlockStart="space.200">
          <Inline spread="space-between" alignBlock="center">
            <Text weight="bold">Worklogs ({worklogs.length})</Text>
            <Text size="small" color="color.text.subtle">Newest first ↓</Text>
          </Inline>

          {worklogs.length === 0 ? (
            <Box xcss={emptyStateStyles} padding="space.300" paddingBlockStart="space.200">
              <Text size="small" color="color.text.subtle">No worklogs found</Text>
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
                            {locationText && (<Lozenge appearance="new">{locationText.toUpperCase()}</Lozenge>)}
                            {cleanCommentText && (<Text size="small" color="color.text.subtle">{cleanCommentText}</Text>)}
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
                                <Pressable xcss={menuItemStyles} padding="space.100" onClick={() => openEditModal(log)}>Edit</Pressable>
                                <Pressable
                                  xcss={menuItemDangerStyles}
                                  padding="space.100"
                                  onClick={() => { setOpenMenuId(null); setConfirmDeleteLog(log); }}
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
      )}

      {confirmDeleteLog && (
        <Modal onClose={() => setConfirmDeleteLog(null)}>
          <ModalHeader><ModalTitle>Delete worklog?</ModalTitle></ModalHeader>
          <ModalBody><Text>This worklog entry will be permanently deleted. This can&apos;t be undone.</Text></ModalBody>
          <ModalFooter>
            <Button appearance="subtle" onClick={() => setConfirmDeleteLog(null)}>Cancel</Button>
            <Button
              appearance="danger"
              isDisabled={isLoading}
              onClick={async () => { await deleteWorklog(confirmDeleteLog.id); setConfirmDeleteLog(null); }}
            >
              {isLoading ? 'Deleting...' : 'Delete'}
            </Button>
          </ModalFooter>
        </Modal>
      )}

      {showModal && (
        <Modal onClose={() => { setShowModal(false); resetForm(); }}>
          <ModalHeader><ModalTitle>{editingWorklog ? 'Edit Worklog' : 'Log Work'}</ModalTitle></ModalHeader>
          <ModalBody>
            <Stack space="space.200">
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

              <Stack space="space.100">
                <Text weight="bold">Time Spent</Text>
                <Textfield placeholder="Enter time spent (e.g., 1h 30m)" value={timeSpent} onChange={handleTimeChange} />
                {timeError && (<Text color="color.text.danger" size="small">{timeError}</Text>)}
              </Stack>

              <Stack space="space.100">
                <Text weight="bold">Description</Text>
                <TextArea placeholder="Add a description..." value={comment} onChange={(e) => setComment(e.target.value)} rows={3} />
              </Stack>

              <Stack space="space.100">
                <Text weight="bold">Report work for *</Text>
                <Select
                  options={userOptions}
                  value={userOptions.find(o => o.value === reportWorkFor) || null}
                  onChange={(option) => setReportWorkFor(option ? option.value : "")}
                />
                <Text size="small" color="color.text.subtle">Select the user who performed the work</Text>
              </Stack>

              <Stack space="space.100">
                <Text weight="bold">Location</Text>
                <Select
                  options={locationOptions}
                  value={locationOptions.find(o => o.value === location) || null}
                  onChange={(option) => setLocation(option ? option.value : "Remote")}
                />
              </Stack>

              <Stack space="space.100">
                <Text weight="bold">Date *</Text>
                <Inline space="space.100" alignBlock="center">
                  <DatePicker value={date} onChange={(value) => setDate(value)} placeholder="YYYY-MM-DD" shouldShowCalendarButton />
                  <Textfield placeholder="HH:mm" value={startTime} onChange={(e) => setStartTime(e.target.value)} width={100} />
                </Inline>
                <Text size="small" color="color.text.subtle">Select or start typing.</Text>
              </Stack>

              <Stack space="space.100">
                <Checkbox label="Repeat this worklog" isChecked={repeatWorklog} onChange={() => setRepeatWorklog(!repeatWorklog)} />
                {repeatWorklog && (
                  <Inline space="space.100" alignBlock="center">
                    <Text>every day until</Text>
                    <DatePicker value={repeatUntil} onChange={(value) => setRepeatUntil(value)} placeholder="YYYY-MM-DD" />
                  </Inline>
                )}
              </Stack>
            </Stack>
          </ModalBody>
          <ModalFooter>
            <Button appearance="subtle" onClick={() => { setShowModal(false); resetForm(); }}>Cancel</Button>
            <Button appearance="primary" onClick={saveWorklog} isDisabled={isLoading}>
              {isLoading ? 'Saving...' : (editingWorklog ? 'Update' : 'Save')}
            </Button>
          </ModalFooter>
        </Modal>
      )}

      {showSaveModal && (
        <Modal onClose={() => setShowSaveModal(false)}>
          <ModalHeader><ModalTitle>Save view as</ModalTitle></ModalHeader>
          <ModalBody>
            <Stack space="space.100">
              <Text weight="bold">View name</Text>
              <Textfield placeholder="e.g. My Team - This Month" value={saveViewName} onChange={(e) => setSaveViewName(e.target.value)} />
              <Text size="small" color="color.text.subtle">
                Saves the current project filter, user filter, and Show As setting for you to reload later.
              </Text>
            </Stack>
          </ModalBody>
          <ModalFooter>
            <Button appearance="subtle" onClick={() => setShowSaveModal(false)}>Cancel</Button>
            <Button appearance="primary" isDisabled={!saveViewName.trim()} onClick={handleSaveView}>Save</Button>
          </ModalFooter>
        </Modal>
      )}

      {showLoadModal && (
        <Modal onClose={() => setShowLoadModal(false)}>
          <ModalHeader><ModalTitle>Load a saved view</ModalTitle></ModalHeader>
          <ModalBody>
            {loadingSavedViews ? (
              <Inline alignInline="center"><Spinner size="medium" /></Inline>
            ) : savedViews.length === 0 ? (
              <Text color="color.text.subtle">No saved views yet.</Text>
            ) : (
              <Stack space="space.100">
                {savedViews.map(v => (
                  <Inline key={v.name} spread="space-between" alignBlock="center">
                    <Pressable xcss={expandArrowStyles} onClick={() => applySavedView(v)}><Text>{v.name}</Text></Pressable>
                    <Button appearance="subtle" spacing="compact" onClick={() => deleteSavedView(v.name)}>Delete</Button>
                  </Inline>
                ))}
              </Stack>
            )}
          </ModalBody>
          <ModalFooter>
            <Button appearance="subtle" onClick={() => setShowLoadModal(false)}>Close</Button>
          </ModalFooter>
        </Modal>
      )}

      {showExportModal && (
        <Modal onClose={() => setShowExportModal(false)}>
          <ModalHeader><ModalTitle>Export CSV</ModalTitle></ModalHeader>
          <ModalBody>
            <Stack space="space.100">
              <Text size="small" color="color.text.subtle">
                Copy the text below into a .csv file. Direct file downloads aren&apos;t supported inside this Jira app surface.
              </Text>
              <TextArea value={exportCsvText} isReadOnly rows={12} />
            </Stack>
          </ModalBody>
          <ModalFooter>
            <Button appearance="primary" onClick={() => setShowExportModal(false)}>Done</Button>
          </ModalFooter>
        </Modal>
      )}

      {showImportModal && (
        <Modal onClose={() => setShowImportModal(false)}>
          <ModalHeader><ModalTitle>Import worklogs</ModalTitle></ModalHeader>
          <ModalBody>
            <Stack space="space.150">
              <Text size="small" color="color.text.subtle">
                Paste one row per line as: date,timeSpent,comment — e.g. 2026-07-15,1h 30m,Client call
              </Text>
              <Stack space="space.100">
                <Text weight="bold">Import into issue</Text>
                {isGlobalPage ? (
                  <Select
                    options={issueOptions}
                    value={issueOptions.find(o => o.value === importIssueKeyForBulk) || null}
                    onChange={(option) => setImportIssueKeyForBulk(option ? option.value : "")}
                  />
                ) : (
                  <Text>{issueKey}</Text>
                )}
              </Stack>
              <TextArea placeholder="2026-07-15,1h 30m,Client call" value={importCsvText} onChange={(e) => setImportCsvText(e.target.value)} rows={8} />
              {importResultMsg && (<Text size="small" color="color.text.subtle">{importResultMsg}</Text>)}
            </Stack>
          </ModalBody>
          <ModalFooter>
            <Button appearance="subtle" onClick={() => setShowImportModal(false)}>Close</Button>
            <Button appearance="primary" isDisabled={!importCsvText.trim() || importLoading} onClick={handleImportSubmit}>
              {importLoading ? 'Importing...' : 'Import'}
            </Button>
          </ModalFooter>
        </Modal>
      )}

      {showEmailModal && (
        <Modal onClose={() => setShowEmailModal(false)}>
          <ModalHeader><ModalTitle>Email this report</ModalTitle></ModalHeader>
          <ModalBody>
            <Stack space="space.150">
              <Stack space="space.100">
                <Text weight="bold">To</Text>
                <Textfield placeholder="name@example.com" value={emailTo} onChange={(e) => setEmailTo(e.target.value)} />
              </Stack>
              <Stack space="space.100">
                <Text weight="bold">Subject</Text>
                <Textfield value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} />
              </Stack>
              <Text size="small" color="color.text.subtle">
                Requires an email-sending integration to be configured by an admin.
              </Text>
            </Stack>
          </ModalBody>
          <ModalFooter>
            <Button appearance="subtle" onClick={() => setShowEmailModal(false)}>Cancel</Button>
            <Button appearance="primary" isDisabled={!emailTo.trim() || emailSending} onClick={handleSendEmail}>
              {emailSending ? 'Sending...' : 'Send'}
            </Button>
          </ModalFooter>
        </Modal>
      )}

      {placeholderInfo && (
        <Modal onClose={() => setPlaceholderInfo(null)}>
          <ModalHeader><ModalTitle>{placeholderInfo.title}</ModalTitle></ModalHeader>
          <ModalBody><Text>{placeholderInfo.message}</Text></ModalBody>
          <ModalFooter>
            <Button appearance="primary" onClick={() => setPlaceholderInfo(null)}>Got it</Button>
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