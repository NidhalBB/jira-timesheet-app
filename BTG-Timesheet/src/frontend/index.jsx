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

// ------------------------------------------------------------------
// xcss style definitions (must use design tokens; no arbitrary CSS)
// ------------------------------------------------------------------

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

// ---- Page chrome: top bar / segmented tabs / toolbar "shelf" ----

const topBarStyles = xcss({
  paddingBlockEnd: "space.200",
});

const tabNavStyles = xcss({
  backgroundColor: "color.background.neutral",
  borderRadius: "border.radius.200",
  padding: "space.050",
  display: "inline-block",
});

const tabPillStyles = xcss({
  paddingBlock: "space.100",
  paddingInline: "space.200",
  borderRadius: "border.radius.100",
});

const tabPillActiveStyles = xcss({
  paddingBlock: "space.100",
  paddingInline: "space.200",
  borderRadius: "border.radius.100",
  backgroundColor: "elevation.surface",
  boxShadow: "elevation.shadow.raised",
});

// Elevated "shelf" used for the My Work / Timesheet / Reports toolbars
const toolbarShelfStyles = xcss({
  borderWidth: "border.width",
  borderStyle: "solid",
  borderColor: "color.border",
  borderRadius: "border.radius.200",
  backgroundColor: "elevation.surface",
  boxShadow: "elevation.shadow.raised",
});

// Settings cards / report cards now match the same raised language
const settingsCardStyles = xcss({
  borderRadius: "border.radius.200",
  backgroundColor: "elevation.surface",
  boxShadow: "elevation.shadow.raised",
});

const savedViewRowStyles = xcss({
  borderBottomWidth: "border.width",
  borderBottomStyle: "solid",
  borderBottomColor: "color.border",
  paddingBlock: "space.100",
});

const reportCardStyles = xcss({
  borderRadius: "border.radius.200",
  backgroundColor: "elevation.surface",
  boxShadow: "elevation.shadow.raised",
  minWidth: "220px",
  width: "220px",
});

// ---- Timesheet grid styles ----

const DAY_COL_WIDTH = "52px";
const NAME_COL_WIDTH = "240px";
const TOTAL_COL_WIDTH = "80px";

const scrollContainerStyles = xcss({
  overflow: "auto",
  maxHeight: "560px",
  borderWidth: "border.width",
  borderStyle: "solid",
  borderColor: "color.border",
  borderRadius: "border.radius.200",
});

// Sticky header row so it stays visible while scrolling a long grid
const gridHeaderRowStyles = xcss({
  position: "sticky",
  top: "0px",
  zIndex: "2",
  borderBottomWidth: "border.width",
  borderBottomStyle: "solid",
  borderBottomColor: "color.border",
  backgroundColor: "elevation.surface.sunken",
});

const gridTotalRowStyles = xcss({
  position: "sticky",
  bottom: "0px",
  zIndex: "2",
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

// Sticky first column so the issue/user name stays visible on wide months
const nameColStyles = xcss({
  width: NAME_COL_WIDTH,
  minWidth: NAME_COL_WIDTH,
  position: "sticky",
  left: "0px",
  zIndex: "1",
  backgroundColor: "elevation.surface",
  borderInlineEndWidth: "border.width",
  borderInlineEndStyle: "solid",
  borderInlineEndColor: "color.border",
});

// Total gets its own light shade so it reads as a "summary" column,
// distinct from the raw per-day figures next to it.
const totalColStyles = xcss({
  width: TOTAL_COL_WIDTH,
  minWidth: TOTAL_COL_WIDTH,
  textAlign: "center",
  backgroundColor: "color.background.neutral.subtle",
  borderInlineEndWidth: "border.width",
  borderInlineEndStyle: "solid",
  borderInlineEndColor: "color.border",
});

// Every day cell gets a thin trailing divider so columns read as a real
// grid instead of blending into one continuous strip.
const dayCellStyles = xcss({
  width: DAY_COL_WIDTH,
  minWidth: DAY_COL_WIDTH,
  textAlign: "center",
  borderInlineEndWidth: "border.width",
  borderInlineEndStyle: "solid",
  borderInlineEndColor: "color.border.disabled",
});

const dayCellWeekendStyles = xcss({
  width: DAY_COL_WIDTH,
  minWidth: DAY_COL_WIDTH,
  textAlign: "center",
  backgroundColor: "color.background.neutral",
  borderInlineEndWidth: "border.width",
  borderInlineEndStyle: "solid",
  borderInlineEndColor: "color.border.disabled",
});

// Accent-border treatment instead of a stacked background fill, so
// "today" reads clearly even when it also happens to fall on a weekend.
const dayCellTodayStyles = xcss({
  width: DAY_COL_WIDTH,
  minWidth: DAY_COL_WIDTH,
  textAlign: "center",
  borderInlineStartWidth: "border.width.outline",
  borderInlineStartStyle: "solid",
  borderInlineStartColor: "color.border.selected",
  borderInlineEndWidth: "border.width.outline",
  borderInlineEndStyle: "solid",
  borderInlineEndColor: "color.border.selected",
});

const expandArrowStyles = xcss({
  width: "100%",
  textAlign: "left",
});

const addColumnBoxStyles = xcss({ minWidth: "160px" });

// ---- Tabs shown on the global page ----
const TABS = [
  { id: "mywork", label: "My Work" },
  { id: "timesheet", label: "Timesheet" },
  { id: "reports", label: "Reports" },
  { id: "settings", label: "Settings" },
];

// ---- Settings sub-tabs (mirrors Clockwork's admin settings screens) ----
const SETTINGS_TABS = [
  { id: "general", label: "General" },
  { id: "permissions", label: "Permissions" },
  { id: "timeTracking", label: "Time Tracking" },
  { id: "timeApproval", label: "Time approval" },
  { id: "worklogDetails", label: "Worklog Details" },
  { id: "internalIssues", label: "Internal Issues" },
  { id: "holidayCalendars", label: "Holiday Calendars" },
];

const settingsSubTabBarStyles = xcss({
  borderBottomWidth: "border.width",
  borderBottomStyle: "solid",
  borderBottomColor: "color.border",
});

const settingsSubTabItemStyles = xcss({
  paddingBlock: "space.100",
  paddingInline: "space.050",
});

const settingsSubTabItemActiveStyles = xcss({
  paddingBlock: "space.100",
  paddingInline: "space.050",
  borderBottomWidth: "border.width.outline",
  borderBottomStyle: "solid",
  borderBottomColor: "color.border.selected",
});

// A single "label left, control right" row used throughout the settings forms
const settingsRowStyles = xcss({
  borderBottomWidth: "border.width",
  borderBottomStyle: "solid",
  borderBottomColor: "color.border",
  paddingBlock: "space.150",
});

const settingsTableHeaderStyles = xcss({
  borderBottomWidth: "border.width",
  borderBottomStyle: "solid",
  borderBottomColor: "color.border",
  paddingBlock: "space.100",
});

const removableChipStyles = xcss({
  borderWidth: "border.width",
  borderStyle: "solid",
  borderColor: "color.border",
  borderRadius: "border.radius.100",
  paddingBlock: "space.050",
  paddingInline: "space.100",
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

  // In-page tab navigation for the global page: My Work / Timesheet /
  // Reports / Settings. This replaces the old moduleKey-driven page
  // switching - there's only one jira:globalPage module now, and the
  // tabs live entirely client-side.
  const [activeTab, setActiveTab] = useState("mywork");

  // Timesheet grid (global page only)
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
  const [userFilter, setUserFilter] = useState(""); // accountId, applies to Timesheet tab only
  const [showFilterPicker, setShowFilterPicker] = useState(false);
  const [showProjectsPicker, setShowProjectsPicker] = useState(false);
  const [showIssuesBreakdown, setShowIssuesBreakdown] = useState(true);

  // ---- Reports tab ----
  const [reportSource, setReportSource] = useState("timesheet"); // 'mywork' | 'timesheet'

  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveViewName, setSaveViewName] = useState("");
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

  // ---- Settings sub-tabs ----
  const [settingsSubTab, setSettingsSubTab] = useState("general");

  // -- General --
  const [enabledAllProjectsByDefault, setEnabledAllProjectsByDefault] = useState(true);
  const [disabledProjectKeys, setDisabledProjectKeys] = useState(new Set());
  const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const [workingHours, setWorkingHours] = useState(
    Object.fromEntries(WEEKDAYS.map(d => [d, { start: "08:00", end: "16:00" }]))
  );
  const [timezone, setTimezone] = useState("Tunis");
  const [firstDayOfWeek, setFirstDayOfWeek] = useState("Monday");
  const [dateFormat, setDateFormat] = useState("MM/DD/YYYY");
  const [enabledIssueTypes, setEnabledIssueTypes] = useState({
    "Sub-task": true, Feature: true, Story: true, Task: true, Bug: true, Epic: true,
  });
  const [newIssueTypesEnabledByDefault, setNewIssueTypesEnabledByDefault] = useState(true);
  const [visibilityMainSection, setVisibilityMainSection] = useState(false);
  const [visibilityRightSide, setVisibilityRightSide] = useState(true);
  const [restrictManagersToOwnTeams, setRestrictManagersToOwnTeams] = useState(false);
  const [enableLiveUpdates, setEnableLiveUpdates] = useState(false);

  // -- Permissions (simple role x action matrix) --
  const PERMISSION_ROLES = ["Team Member", "Team Manager", "Administrator"];
  const PERMISSION_ACTIONS = ["View timesheets", "Log work", "Edit worklogs", "Approve time"];
  const [permissionsMatrix, setPermissionsMatrix] = useState({
    "Team Member-View timesheets": true, "Team Member-Log work": true, "Team Member-Edit worklogs": true, "Team Member-Approve time": false,
    "Team Manager-View timesheets": true, "Team Manager-Log work": true, "Team Manager-Edit worklogs": true, "Team Manager-Approve time": true,
    "Administrator-View timesheets": true, "Administrator-Log work": true, "Administrator-Edit worklogs": true, "Administrator-Approve time": true,
  });

  // -- Time Tracking --
  const [timeTrackingMode, setTimeTrackingMode] = useState("manualClockedAutomatic");
  const [timersMode, setTimersMode] = useState("strict");
  const [multipleTimersMode, setMultipleTimersMode] = useState("autoStop");
  const [roundingUnderMinute, setRoundingUnderMinute] = useState(true);
  const [roundingQuarterHour, setRoundingQuarterHour] = useState(false);
  const [stopAllTimersOnDone, setStopAllTimersOnDone] = useState(true);
  const [reportingRestriction, setReportingRestriction] = useState("preventFuture");
  const [allowPastDays, setAllowPastDays] = useState("30");

  // -- Time approval --
  const [timeApprovalEnabled, setTimeApprovalEnabled] = useState(true);
  const [requireManagerApproval, setRequireManagerApproval] = useState(true);
  const [approvalPeriods, setApprovalPeriods] = useState([
    { id: "p1", start: "2026-05-18", end: "2026-05-22" },
    { id: "p2", start: "2026-05-11", end: "2026-05-15" },
  ]);
  const [showPeriodModal, setShowPeriodModal] = useState(false);
  const [editingPeriodId, setEditingPeriodId] = useState(null);
  const [periodStart, setPeriodStart] = useState("");
  const [periodEnd, setPeriodEnd] = useState("");
  const [openPeriodMenuId, setOpenPeriodMenuId] = useState(null);

  // -- Worklog details --
  const [descriptionMandatory, setDescriptionMandatory] = useState(false);
  const [worklogAttributes, setWorklogAttributes] = useState([]); // [{ id, name }]
  const [newAttributeName, setNewAttributeName] = useState("");

  // -- Internal issues --
  const [internalIssueKeys, setInternalIssueKeys] = useState([]);
  const [internalIssuePick, setInternalIssuePick] = useState("");

  // -- Holiday calendars --
  const [holidays, setHolidays] = useState([]); // [{ id, date, name }]
  const [newHolidayDate, setNewHolidayDate] = useState("");
  const [newHolidayName, setNewHolidayName] = useState("");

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

        const ctx = await invoke("getContext");
        setContext(ctx);

        const key = ctx?.issue?.key;
        setIssueKey(key);

        const isGlobal = extType === 'jira:globalPage' || !key;
        setIsGlobalPage(isGlobal);

        if (isGlobal) {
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

  // Fetches grid rows for a given scope ('mywork' | 'timesheet') and
  // stores them in the matching state slot. Used by both the My
  // Work / Timesheet tabs and by the Reports tab (which re-uses
  // whichever scope the user picked as its data source).
  async function fetchGridRows(scope) {
    const { startIso, endIso } = getMonthRange(monthDate);
    if (scope === "mywork") {
      const result = await invoke("getTimesheetData", { monthStart: startIso, monthEnd: endIso, scope: "me" });
      setMyWorkRows(result?.rows || []);
    } else {
      const result = await invoke("getTimesheetData", {
        monthStart: startIso, monthEnd: endIso, scope: "all", projectKey: projectFilter || undefined,
      });
      setTimesheetRows(result?.rows || []);
    }
  }

  useEffect(() => {
    if (!isGlobalPage) return;
    if (activeTab !== "mywork" && activeTab !== "timesheet") return;
    setGridLoading(true);
    fetchGridRows(activeTab)
      .catch(e => { console.error('Error loading timesheet grid:', e); setError(e.message || String(e)); })
      .finally(() => setGridLoading(false));
  }, [isGlobalPage, activeTab, monthDate, projectFilter]);

  useEffect(() => {
    if (!isGlobalPage || activeTab !== "reports") return;
    setGridLoading(true);
    fetchGridRows(reportSource)
      .catch(e => { console.error('Error loading report data:', e); setError(e.message || String(e)); })
      .finally(() => setGridLoading(false));
  }, [isGlobalPage, activeTab, reportSource, monthDate, projectFilter]);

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

  // Rows currently backing the Reports tab, based on the chosen source.
  const reportRows = reportSource === "timesheet" ? visibleTimesheetRows : myWorkRows;
  const reportIsUserScope = reportSource === "timesheet";
  const reportTotalHours = reportRows.reduce((sum, r) => sum + (r.total || 0), 0);

  function handleExport() {
    setExportCsvText(buildCsv(reportRows, reportIsUserScope));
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
      if (isGlobalPage && (activeTab === "mywork" || activeTab === "timesheet")) {
        await fetchGridRows(activeTab);
      }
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
      await refreshSavedViews();
    } catch (e) {
      setError(e.message || String(e));
    }
  }

  async function refreshSavedViews() {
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

  useEffect(() => {
    if (isGlobalPage && activeTab === "settings") {
      refreshSavedViews();
    }
  }, [isGlobalPage, activeTab]);

  function applySavedView(savedView) {
    const cfg = savedView.config || {};
    if (cfg.projectFilter !== undefined) setProjectFilter(cfg.projectFilter);
    if (cfg.showAsMode) setShowAsMode(cfg.showAsMode);
    if (cfg.userFilter !== undefined) setUserFilter(cfg.userFilter);
    setActiveTab("timesheet");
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
      const csv = buildCsv(reportRows, reportIsUserScope);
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

  // ---- General settings helpers ----
  function toggleProjectEnabled(projectKey) {
    setDisabledProjectKeys(prev => {
      const next = new Set(prev);
      if (next.has(projectKey)) next.delete(projectKey); else next.add(projectKey);
      return next;
    });
  }

  function updateWorkingHours(day, field, value) {
    setWorkingHours(prev => ({ ...prev, [day]: { ...prev[day], [field]: value } }));
  }

  function toggleIssueTypeEnabled(typeName) {
    setEnabledIssueTypes(prev => ({ ...prev, [typeName]: !prev[typeName] }));
  }

  // ---- Permissions helper ----
  function togglePermission(role, action) {
    const key = `${role}-${action}`;
    setPermissionsMatrix(prev => ({ ...prev, [key]: !prev[key] }));
  }

  // ---- Time approval / approval periods helpers ----
  function openCreatePeriodModal() {
    setEditingPeriodId(null);
    setPeriodStart("");
    setPeriodEnd("");
    setShowPeriodModal(true);
  }

  function openEditPeriodModal(period) {
    setEditingPeriodId(period.id);
    setPeriodStart(period.start);
    setPeriodEnd(period.end);
    setShowPeriodModal(true);
    setOpenPeriodMenuId(null);
  }

  function saveApprovalPeriod() {
    if (!periodStart || !periodEnd) return;
    if (editingPeriodId) {
      setApprovalPeriods(prev => prev.map(p => p.id === editingPeriodId ? { ...p, start: periodStart, end: periodEnd } : p));
    } else {
      setApprovalPeriods(prev => [...prev, { id: `p-${Date.now()}`, start: periodStart, end: periodEnd }]);
    }
    setShowPeriodModal(false);
  }

  function deleteApprovalPeriod(id) {
    setApprovalPeriods(prev => prev.filter(p => p.id !== id));
    setOpenPeriodMenuId(null);
  }

  // ---- Worklog attributes helpers ----
  function addWorklogAttribute() {
    const name = newAttributeName.trim();
    if (!name) return;
    if (worklogAttributes.some(a => a.name.toLowerCase() === name.toLowerCase())) { setNewAttributeName(""); return; }
    setWorklogAttributes(prev => [...prev, { id: `attr-${Date.now()}`, name }]);
    setNewAttributeName("");
  }

  function removeWorklogAttribute(id) {
    setWorklogAttributes(prev => prev.filter(a => a.id !== id));
  }

  // ---- Internal issues helpers ----
  function addInternalIssue() {
    if (!internalIssuePick) return;
    setInternalIssueKeys(prev => prev.includes(internalIssuePick) ? prev : [...prev, internalIssuePick]);
    setInternalIssuePick("");
  }

  function removeInternalIssue(key) {
    setInternalIssueKeys(prev => prev.filter(k => k !== key));
  }

  // ---- Holiday calendar helpers ----
  function addHoliday() {
    if (!newHolidayDate || !newHolidayName.trim()) return;
    setHolidays(prev => [...prev, { id: `hol-${Date.now()}`, date: newHolidayDate, name: newHolidayName.trim() }]
      .sort((a, b) => a.date.localeCompare(b.date)));
    setNewHolidayDate("");
    setNewHolidayName("");
  }

  function removeHoliday(id) {
    setHolidays(prev => prev.filter(h => h.id !== id));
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
  const reportSourceOptions = [
    { label: "Timesheet (all users)", value: "timesheet" },
    { label: "My Work", value: "mywork" },
  ];

  // Shared month navigator, reused by the My Work and Timesheet tabs.
  const monthNav = (
    <Inline space="space.100" alignBlock="center">
      <Button appearance="subtle" spacing="compact" onClick={goToPrevMonth}>‹</Button>
      <Button appearance="subtle" spacing="compact" onClick={goToCurrentMonth}>📅 Current Month</Button>
      <Button appearance="subtle" spacing="compact" onClick={goToNextMonth}>›</Button>
      <Text weight="bold">{monthLabel}</Text>
    </Inline>
  );

  const dayHeaderCells = getMonthDays(monthDate).map(day => (
    <Box key={day.iso} xcss={day.isToday ? dayCellTodayStyles : day.isWeekend ? dayCellWeekendStyles : dayCellStyles} padding="space.150">
      <Stack space="space.0" alignInline="center">
        <Text size="small" weight="bold">{day.dayNum}</Text>
        <Text size="small" color="color.text.subtle">{day.weekdayLabel}</Text>
      </Stack>
    </Box>
  ));

  return (
    <Box padding={isGlobalPage ? "space.300" : "space.200"}>
      {/* ---- Top bar: title + primary action, no repeated heading ---- */}
      <Box xcss={topBarStyles}>
        <Inline spread="space-between" alignBlock="center">
          <Inline space="space.150" alignBlock="center">
            <Heading size="medium">BTG Timesheet</Heading>
            {!isGlobalPage && issueKey && (
              <Text color="color.text.subtle" weight="medium">{issueKey}</Text>
            )}
          </Inline>

          {isGlobalPage ? (
            (activeTab === "mywork" || activeTab === "timesheet") && (
              <Button appearance="primary" onClick={() => { resetForm(); setShowModal(true); }}>
                + Add Worklog
              </Button>
            )
          ) : (
            <Button appearance="primary" onClick={() => { resetForm(); setShowModal(true); }}>
              + Add Worklog
            </Button>
          )}
        </Inline>
      </Box>

      {/* ---- Segmented tab nav ---- */}
      {isGlobalPage && (
        <Box paddingBlockEnd="space.300">
          <Box xcss={tabNavStyles}>
            <Inline space="space.050">
              {TABS.map(tab => (
                <Pressable
                  key={tab.id}
                  xcss={activeTab === tab.id ? tabPillActiveStyles : tabPillStyles}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <Text weight={activeTab === tab.id ? "bold" : "medium"} color={activeTab === tab.id ? "color.text" : "color.text.subtle"}>
                    {tab.label}
                  </Text>
                </Pressable>
              ))}
            </Inline>
          </Box>
        </Box>
      )}

      {/* ---------------------------- MY WORK ---------------------------- */}
      {isGlobalPage && activeTab === "mywork" && (
        <Box>
          <Box xcss={toolbarShelfStyles} padding="space.200">
            <Inline spread="space-between" alignBlock="center">
              {monthNav}
              <Inline space="space.100" alignBlock="center">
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
            </Inline>
          </Box>

          <Box paddingBlockStart="space.200">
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
                    <Box xcss={nameColStyles} padding="space.150"><Text weight="bold" size="small">Issue</Text></Box>
                    <Box xcss={totalColStyles} padding="space.150"><Text weight="bold" size="small">Total</Text></Box>
                    {dayHeaderCells}
                  </Inline>

                  {myWorkRows.map(row => (
                    <Inline key={row.issueKey} space="space.0" xcss={gridRowStyles}>
                      <Box xcss={nameColStyles} padding="space.150">
                        <Text weight="medium" size="small">{row.issueKey}</Text>
                        <Text size="small" color="color.text.subtle" maxLines={1}>{row.summary}</Text>
                        {extraColumn === 'project' && row.projectKey && (
                          <Text size="small" color="color.text.subtle">{row.projectKey}</Text>
                        )}
                      </Box>
                      <Box xcss={totalColStyles} padding="space.150">
                        <Text weight="bold" size="small">{formatHoursByMode(row.total, showAsMode)}</Text>
                      </Box>
                      {getMonthDays(monthDate).map(day => (
                        <Box key={day.iso} xcss={day.isToday ? dayCellTodayStyles : day.isWeekend ? dayCellWeekendStyles : dayCellStyles} padding="space.150">
                          <Text size="small" color={row.dailyHours[day.iso] ? "color.text" : "color.text.subtlest"}>
                            {formatHoursByMode(row.dailyHours[day.iso], showAsMode)}
                          </Text>
                        </Box>
                      ))}
                    </Inline>
                  ))}

                  {showTotalsRow && (
                    <Inline space="space.0" xcss={gridTotalRowStyles}>
                      <Box xcss={nameColStyles} padding="space.150"><Text weight="bold" size="small">Total</Text></Box>
                      <Box xcss={totalColStyles} padding="space.150">
                        <Text weight="bold" size="small">
                          {formatHoursByMode(myWorkRows.reduce((sum, r) => sum + r.total, 0), showAsMode)}
                        </Text>
                      </Box>
                      {getMonthDays(monthDate).map(day => (
                        <Box key={day.iso} xcss={day.isToday ? dayCellTodayStyles : day.isWeekend ? dayCellWeekendStyles : dayCellStyles} padding="space.150">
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

      {/* --------------------------- TIMESHEET --------------------------- */}
      {isGlobalPage && activeTab === "timesheet" && (
        <Box>
          <Box xcss={toolbarShelfStyles} padding="space.200">
            <Stack space="space.150">
              <Inline spread="space-between" alignBlock="center">
                {monthNav}
                <Inline space="space.100" alignBlock="center">
                  <Button appearance="subtle" spacing="compact" onClick={() => setShowProjectsPicker(v => !v)}>
                    📁 Projects{' '}
                    <Lozenge appearance="default">
                      {projectFilter ? (projects.find(p => p.key === projectFilter) || {}).key || '1' : 'all'}
                    </Lozenge>
                  </Button>
                  <Button
                    appearance="subtle"
                    spacing="compact"
                    onClick={() => setPlaceholderInfo({
                      title: 'Location filter',
                      message: "Filtering the grid by Remote/Onsite isn't wired up yet - each worklog already stores its location (visible as a lozenge on the issue activity panel). Say the word and I'll add it to the grid too.",
                    })}
                  >
                    🌍 Location
                  </Button>
                </Inline>
              </Inline>

              {showProjectsPicker && (
                <Box xcss={nameColStyles}>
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

              <Inline spread="space-between" alignBlock="center">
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

                <Inline space="space.100" alignBlock="center">
                  <Text size="small" weight="bold" color="color.text.subtle">SHOW AS</Text>
                  <Button appearance={showAsMode === "time" ? "primary" : "subtle"} spacing="compact" onClick={() => setShowAsMode("time")}>Time</Button>
                  <Button appearance={showAsMode === "days" ? "primary" : "subtle"} spacing="compact" onClick={() => setShowAsMode("days")}>Days</Button>
                </Inline>
              </Inline>

              {showFilterPicker && (
                <Box xcss={nameColStyles}>
                  <Select
                    placeholder="Filter by user"
                    options={[{ label: 'All users', value: '' }, ...userOptions]}
                    value={userOptions.find(o => o.value === userFilter) || { label: 'All users', value: '' }}
                    onChange={(option) => { setUserFilter(option ? option.value : ""); setShowFilterPicker(false); }}
                  />
                </Box>
              )}
            </Stack>
          </Box>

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
                      <Box xcss={nameColStyles} padding="space.150"><Text weight="bold" size="small">Users / Issues</Text></Box>
                      <Box xcss={totalColStyles} padding="space.150"><Text weight="bold" size="small">Total</Text></Box>
                      {dayHeaderCells}
                    </Inline>

                    {visibleTimesheetRows.map(user => {
                      const isExpanded = showIssuesBreakdown && expandedUsers.has(user.accountId);
                      return (
                        <React.Fragment key={user.accountId}>
                          <Inline space="space.0" xcss={gridRowStyles}>
                            <Box xcss={nameColStyles} padding="space.150">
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
                            <Box xcss={totalColStyles} padding="space.150">
                              <Text weight="bold" size="small">{formatHoursByMode(user.total, showAsMode)}</Text>
                            </Box>
                            {getMonthDays(monthDate).map(day => (
                              <Box key={day.iso} xcss={day.isToday ? dayCellTodayStyles : day.isWeekend ? dayCellWeekendStyles : dayCellStyles} padding="space.150">
                                <Text size="small" color={user.dailyHours[day.iso] ? "color.text" : "color.text.subtlest"}>
                                  {formatHoursByMode(user.dailyHours[day.iso], showAsMode)}
                                </Text>
                              </Box>
                            ))}
                          </Inline>

                          {isExpanded && user.issues.map(issueRow => (
                            <Inline key={`${user.accountId}-${issueRow.issueKey}`} space="space.0" xcss={gridRowStyles}>
                              <Box xcss={nameColStyles} padding="space.150" paddingInlineStart="space.400">
                                <Text size="small">{issueRow.issueKey}</Text>
                                <Text size="small" color="color.text.subtle" maxLines={1}>{issueRow.summary}</Text>
                                {extraColumn === 'project' && issueRow.projectKey && (
                                  <Text size="small" color="color.text.subtle">{issueRow.projectKey}</Text>
                                )}
                              </Box>
                              <Box xcss={totalColStyles} padding="space.150">
                                <Text size="small" color="color.text.subtle">{formatHoursByMode(issueRow.total, showAsMode)}</Text>
                              </Box>
                              {getMonthDays(monthDate).map(day => (
                                <Box key={day.iso} xcss={day.isToday ? dayCellTodayStyles : day.isWeekend ? dayCellWeekendStyles : dayCellStyles} padding="space.150">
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
                        <Box xcss={nameColStyles} padding="space.150"><Text weight="bold" size="small">Total</Text></Box>
                        <Box xcss={totalColStyles} padding="space.150">
                          <Text weight="bold" size="small">
                            {formatHoursByMode(visibleTimesheetRows.reduce((sum, r) => sum + r.total, 0), showAsMode)}
                          </Text>
                        </Box>
                        {getMonthDays(monthDate).map(day => (
                          <Box key={day.iso} xcss={day.isToday ? dayCellTodayStyles : day.isWeekend ? dayCellWeekendStyles : dayCellStyles} padding="space.150">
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
        </Box>
      )}

      {/* ---------------------------- REPORTS ----------------------------- */}
      {isGlobalPage && activeTab === "reports" && (
        <Box>
          <Box xcss={toolbarShelfStyles} padding="space.200">
            <Inline spread="space-between" alignBlock="center">
              {monthNav}
              <Inline space="space.100" alignBlock="center">
                <Text size="small" weight="bold" color="color.text.subtle">DATA SOURCE</Text>
                <Box xcss={addColumnBoxStyles}>
                  <Select
                    options={reportSourceOptions}
                    value={reportSourceOptions.find(o => o.value === reportSource)}
                    onChange={(option) => option && setReportSource(option.value)}
                  />
                </Box>
              </Inline>
            </Inline>
          </Box>

          <Box paddingBlockStart="space.200">
            {gridLoading ? (
              <Inline alignInline="center"><Spinner size="medium" /></Inline>
            ) : (
              <Stack space="space.200">
                <Box xcss={reportCardStyles} padding="space.200">
                  <Inline spread="space-between" alignBlock="center">
                    <Stack space="space.050">
                      <Text weight="bold">{monthLabel} summary</Text>
                      <Text size="small" color="color.text.subtle">
                        {reportRows.length} {reportSource === 'timesheet' ? 'user' : 'issue'}{reportRows.length === 1 ? '' : 's'} · {formatHours(reportTotalHours)} total
                      </Text>
                    </Stack>
                  </Inline>
                </Box>

                <Inline space="space.200" shouldWrap>
                  <Box xcss={reportCardStyles} padding="space.200">
                    <Stack space="space.100">
                      <Text weight="bold">⬇ Export CSV</Text>
                      <Text size="small" color="color.text.subtle">
                        Copy the current {reportSource === 'timesheet' ? 'Timesheet' : 'My Work'} grid out as CSV text.
                      </Text>
                      <Button appearance="primary" spacing="compact" onClick={handleExport}>Export</Button>
                    </Stack>
                  </Box>

                  <Box xcss={reportCardStyles} padding="space.200">
                    <Stack space="space.100">
                      <Text weight="bold">⬆ Import worklogs</Text>
                      <Text size="small" color="color.text.subtle">
                        Bulk-add worklogs to an issue from pasted CSV rows.
                      </Text>
                      <Button appearance="primary" spacing="compact" onClick={() => { setImportResultMsg(''); setShowImportModal(true); }}>Import</Button>
                    </Stack>
                  </Box>

                  <Box xcss={reportCardStyles} padding="space.200">
                    <Stack space="space.100">
                      <Text weight="bold">✉ Email report</Text>
                      <Text size="small" color="color.text.subtle">
                        Send the current report as a CSV attachment by email.
                      </Text>
                      <Button appearance="primary" spacing="compact" onClick={() => setShowEmailModal(true)}>Send</Button>
                    </Stack>
                  </Box>

                  <Box xcss={reportCardStyles} padding="space.200">
                    <Stack space="space.100">
                      <Text weight="bold">✓ Approvals</Text>
                      <Text size="small" color="color.text.subtle">
                        Submit → manager approve/reject workflow. Not built yet.
                      </Text>
                      <Button
                        appearance="subtle"
                        spacing="compact"
                        onClick={() => setPlaceholderInfo({
                          title: 'Approvals',
                          message: "Approval workflows aren't built yet - this card is here to match the planned Reports layout. Say the word if you want a real submit → manager approve/reject flow and I'll build it.",
                        })}
                      >
                        Learn more
                      </Button>
                    </Stack>
                  </Box>
                </Inline>
              </Stack>
            )}
          </Box>
        </Box>
      )}

      {/* ---------------------------- SETTINGS ---------------------------- */}
      {isGlobalPage && activeTab === "settings" && (
        <Box>
          <Box xcss={settingsSubTabBarStyles} paddingBlockEnd="space.100">
            <Inline space="space.300">
              {SETTINGS_TABS.map(tab => (
                <Pressable
                  key={tab.id}
                  xcss={settingsSubTab === tab.id ? settingsSubTabItemActiveStyles : settingsSubTabItemStyles}
                  onClick={() => setSettingsSubTab(tab.id)}
                >
                  <Text
                    size="small"
                    weight={settingsSubTab === tab.id ? "bold" : "regular"}
                    color={settingsSubTab === tab.id ? "color.text.selected" : "color.text.subtle"}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              ))}
            </Inline>
          </Box>

          <Box paddingBlockStart="space.300">
            <Stack space="space.300">

              {/* ---- GENERAL ---- */}
              {settingsSubTab === "general" && (
                <>
                  <Box xcss={settingsCardStyles} padding="space.200">
                    <Stack space="space.150">
                      <Text weight="bold">Saved views</Text>
                      <Text size="small" color="color.text.subtle">
                        Save the current project filter, user filter, and Show As setting so you can reload it later on the Timesheet tab.
                      </Text>
                      <Inline space="space.100" alignBlock="center">
                        <Textfield placeholder="e.g. My Team - This Month" value={saveViewName} onChange={(e) => setSaveViewName(e.target.value)} />
                        <Button appearance="primary" spacing="compact" isDisabled={!saveViewName.trim()} onClick={handleSaveView}>Save current view</Button>
                      </Inline>
                      {loadingSavedViews ? (
                        <Inline alignInline="center"><Spinner size="small" /></Inline>
                      ) : savedViews.length === 0 ? (
                        <Text size="small" color="color.text.subtle">No saved views yet.</Text>
                      ) : (
                        <Stack space="space.0">
                          {savedViews.map(v => (
                            <Inline key={v.name} xcss={savedViewRowStyles} spread="space-between" alignBlock="center">
                              <Text>{v.name}</Text>
                              <Inline space="space.100">
                                <Button appearance="subtle" spacing="compact" onClick={() => applySavedView(v)}>Load</Button>
                                <Button appearance="subtle" spacing="compact" onClick={() => deleteSavedView(v.name)}>Delete</Button>
                              </Inline>
                            </Inline>
                          ))}
                        </Stack>
                      )}
                    </Stack>
                  </Box>

                  <Box xcss={settingsCardStyles} padding="space.200">
                    <Stack space="space.150">
                      <Text weight="bold">Display defaults</Text>
                      <Text size="small" color="color.text.subtle">These apply immediately and also affect what "Save current view" captures.</Text>
                      <Inline spread="space-between" alignBlock="center">
                        <Text size="small" weight="bold" color="color.text.subtle">SHOW AS</Text>
                        <Inline space="space.100">
                          <Button appearance={showAsMode === "time" ? "primary" : "subtle"} spacing="compact" onClick={() => setShowAsMode("time")}>Time</Button>
                          <Button appearance={showAsMode === "days" ? "primary" : "subtle"} spacing="compact" onClick={() => setShowAsMode("days")}>Days</Button>
                        </Inline>
                      </Inline>
                      <Inline spread="space-between" alignBlock="center">
                        <Text size="small" weight="bold" color="color.text.subtle">TOTALS ROW</Text>
                        <Button appearance="subtle" spacing="compact" onClick={() => setShowTotalsRow(v => !v)}>{showTotalsRow ? 'Shown' : 'Hidden'}</Button>
                      </Inline>
                      <Inline spread="space-between" alignBlock="center">
                        <Text size="small" weight="bold" color="color.text.subtle">ISSUES BREAKDOWN</Text>
                        <Button appearance="subtle" spacing="compact" onClick={() => setShowIssuesBreakdown(v => !v)}>{showIssuesBreakdown ? 'Shown' : 'Hidden'}</Button>
                      </Inline>
                    </Stack>
                  </Box>

                  <Box xcss={settingsCardStyles} padding="space.200">
                    <Stack space="space.150">
                      <Stack space="space.050">
                        <Text weight="bold">Active projects</Text>
                        <Text size="small" color="color.text.subtle">Clockwork can run on any or all projects in your Jira instance. Select which projects should use it.</Text>
                      </Stack>
                      <Checkbox
                        label="Enabled for all projects by default"
                        isChecked={enabledAllProjectsByDefault}
                        onChange={() => setEnabledAllProjectsByDefault(v => !v)}
                      />
                      <Stack space="space.0">
                        <Inline xcss={settingsTableHeaderStyles} spread="space-between">
                          <Text size="small" weight="bold" color="color.text.subtle">PROJECT</Text>
                          <Text size="small" weight="bold" color="color.text.subtle">ENABLED</Text>
                        </Inline>
                        {projects.length === 0 ? (
                          <Text size="small" color="color.text.subtle">No projects found.</Text>
                        ) : (
                          projects.map(p => {
                            const isEnabled = enabledAllProjectsByDefault && !disabledProjectKeys.has(p.key);
                            return (
                              <Inline key={p.key} xcss={settingsRowStyles} spread="space-between" alignBlock="center">
                                <Stack space="space.0">
                                  <Text weight="medium">{p.name}</Text>
                                  <Text size="small" color="color.text.subtle">{p.key}</Text>
                                </Stack>
                                <Button appearance={isEnabled ? "primary" : "subtle"} spacing="compact" onClick={() => toggleProjectEnabled(p.key)}>
                                  {isEnabled ? "Enabled" : "Disabled"}
                                </Button>
                              </Inline>
                            );
                          })
                        )}
                      </Stack>
                    </Stack>
                  </Box>

                  <Box xcss={settingsCardStyles} padding="space.200">
                    <Stack space="space.150">
                      <Stack space="space.050">
                        <Text weight="bold">Active statuses</Text>
                        <Text size="small" color="color.text.subtle">
                          Whenever an issue transitions to a new status, Clockwork decides whether to start or stop the timer. Configure which statuses count as active per project.
                        </Text>
                      </Stack>
                      {projects.map(p => (
                        <Inline key={p.key} xcss={settingsRowStyles} spread="space-between" alignBlock="center">
                          <Text weight="medium">{p.name} ({p.key})</Text>
                          <Button
                            appearance="subtle"
                            spacing="compact"
                            onClick={() => setPlaceholderInfo({
                              title: "Active statuses",
                              message: "Per-project active-status configuration isn't wired up yet - this would deep link into that project's settings. Say the word and I'll build it.",
                            })}
                          >
                            Configure active statuses
                          </Button>
                        </Inline>
                      ))}
                    </Stack>
                  </Box>

                  <Box xcss={settingsCardStyles} padding="space.200">
                    <Stack space="space.150">
                      <Stack space="space.050">
                        <Text weight="bold">Active issue types</Text>
                        <Text size="small" color="color.text.subtle">You can enable time tracking for some issue types but not others.</Text>
                      </Stack>
                      <Checkbox
                        label="New issue types will be enabled by default"
                        isChecked={newIssueTypesEnabledByDefault}
                        onChange={() => setNewIssueTypesEnabledByDefault(v => !v)}
                      />
                      <Inline space="space.300" shouldWrap>
                        {Object.keys(enabledIssueTypes).map(typeName => (
                          <Checkbox
                            key={typeName}
                            label={typeName}
                            isChecked={enabledIssueTypes[typeName]}
                            onChange={() => toggleIssueTypeEnabled(typeName)}
                          />
                        ))}
                      </Inline>
                    </Stack>
                  </Box>

                  <Box xcss={settingsCardStyles} padding="space.200">
                    <Stack space="space.150">
                      <Stack space="space.050">
                        <Text weight="bold">Timezone &amp; working hours</Text>
                        <Text size="small" color="color.text.subtle">
                          The global timezone overrides the Jira timezone setting. Working hours are used to calculate the actual time the issue was being worked on.
                        </Text>
                      </Stack>
                      <Stack space="space.100">
                        <Text weight="medium">Timezone</Text>
                        <Box xcss={addColumnBoxStyles}>
                          <Select
                            options={[
                              { label: "Tunis", value: "Tunis" },
                              { label: "UTC", value: "UTC" },
                              { label: "London", value: "London" },
                              { label: "New York", value: "New York" },
                            ]}
                            value={{ label: timezone, value: timezone }}
                            onChange={(option) => option && setTimezone(option.value)}
                          />
                        </Box>
                      </Stack>
                      <Stack space="space.100">
                        <Text weight="medium">Working hours</Text>
                        {WEEKDAYS.map(day => (
                          <Inline key={day} xcss={settingsRowStyles} spread="space-between" alignBlock="center">
                            <Text size="small">{day}</Text>
                            <Inline space="space.100" alignBlock="center">
                              <Textfield
                                width={90}
                                value={workingHours[day].start}
                                onChange={(e) => updateWorkingHours(day, "start", e.target.value)}
                              />
                              <Text size="small" color="color.text.subtle">-</Text>
                              <Textfield
                                width={90}
                                value={workingHours[day].end}
                                onChange={(e) => updateWorkingHours(day, "end", e.target.value)}
                              />
                            </Inline>
                          </Inline>
                        ))}
                      </Stack>
                    </Stack>
                  </Box>

                  <Box xcss={settingsCardStyles} padding="space.200">
                    <Stack space="space.150">
                      <Stack space="space.050">
                        <Text weight="bold">Calendar</Text>
                        <Text size="small" color="color.text.subtle">Select the first day of the week and preferred date format.</Text>
                      </Stack>
                      <Inline spread="space-between" alignBlock="center">
                        <Text size="small" weight="bold" color="color.text.subtle">FIRST DAY OF WEEK</Text>
                        <Inline space="space.100">
                          <Button appearance={firstDayOfWeek === "Sunday" ? "primary" : "subtle"} spacing="compact" onClick={() => setFirstDayOfWeek("Sunday")}>Sunday</Button>
                          <Button appearance={firstDayOfWeek === "Monday" ? "primary" : "subtle"} spacing="compact" onClick={() => setFirstDayOfWeek("Monday")}>Monday</Button>
                        </Inline>
                      </Inline>
                      <Inline spread="space-between" alignBlock="center">
                        <Text size="small" weight="bold" color="color.text.subtle">DATE FORMAT</Text>
                        <Inline space="space.100">
                          {["MM/DD/YYYY", "YYYY-MM-DD", "DD-MM-YYYY"].map(fmt => (
                            <Button key={fmt} appearance={dateFormat === fmt ? "primary" : "subtle"} spacing="compact" onClick={() => setDateFormat(fmt)}>{fmt}</Button>
                          ))}
                        </Inline>
                      </Inline>
                    </Stack>
                  </Box>

                  <Box xcss={settingsCardStyles} padding="space.200">
                    <Stack space="space.150">
                      <Stack space="space.050">
                        <Text weight="bold">Visibility</Text>
                        <Text size="small" color="color.text.subtle">Choose how Clockwork should display data in the UI.</Text>
                      </Stack>
                      <Checkbox
                        label="Display Clockwork in the main section of the desktop New Issue View"
                        isChecked={visibilityMainSection}
                        onChange={() => setVisibilityMainSection(v => !v)}
                      />
                      <Checkbox
                        label="Display Clockwork on the right side of the desktop New Issue View"
                        isChecked={visibilityRightSide}
                        onChange={() => setVisibilityRightSide(v => !v)}
                      />
                      <Checkbox
                        label="Restrict team managers to viewing timesheets only for their own teams"
                        isChecked={restrictManagersToOwnTeams}
                        onChange={() => setRestrictManagersToOwnTeams(v => !v)}
                      />
                      <Checkbox
                        label="Enable live updates for the Calendar and Timesheet"
                        isChecked={enableLiveUpdates}
                        onChange={() => setEnableLiveUpdates(v => !v)}
                      />
                    </Stack>
                  </Box>
                </>
              )}

              {/* ---- PERMISSIONS ---- */}
              {settingsSubTab === "permissions" && (
                <Box xcss={settingsCardStyles} padding="space.200">
                  <Stack space="space.150">
                    <Stack space="space.050">
                      <Text weight="bold">Permissions</Text>
                      <Text size="small" color="color.text.subtle">Control which roles can view, log, edit, and approve time entries.</Text>
                    </Stack>
                    <Stack space="space.0">
                      <Inline xcss={settingsTableHeaderStyles} spread="space-between">
                        <Box xcss={nameColStyles}><Text size="small" weight="bold" color="color.text.subtle">ROLE</Text></Box>
                        <Inline space="space.300">
                          {PERMISSION_ACTIONS.map(action => (
                            <Text key={action} size="small" weight="bold" color="color.text.subtle">{action}</Text>
                          ))}
                        </Inline>
                      </Inline>
                      {PERMISSION_ROLES.map(role => (
                        <Inline key={role} xcss={settingsRowStyles} spread="space-between" alignBlock="center">
                          <Box xcss={nameColStyles}><Text weight="medium">{role}</Text></Box>
                          <Inline space="space.300">
                            {PERMISSION_ACTIONS.map(action => (
                              <Checkbox
                                key={action}
                                isChecked={!!permissionsMatrix[`${role}-${action}`]}
                                onChange={() => togglePermission(role, action)}
                              />
                            ))}
                          </Inline>
                        </Inline>
                      ))}
                    </Stack>
                  </Stack>
                </Box>
              )}

              {/* ---- TIME TRACKING ---- */}
              {settingsSubTab === "timeTracking" && (
                <>
                  <Box xcss={settingsCardStyles} padding="space.200">
                    <Stack space="space.150">
                      <Stack space="space.050">
                        <Text weight="bold">Time tracking mode</Text>
                        <Text size="small" color="color.text.subtle">
                          Choose how your organization logs time. Unless overridden at the project level, all projects inherit this setting.
                        </Text>
                      </Stack>
                      <Stack space="space.100">
                        {[
                          { value: "off", label: "Turned off", desc: "Use this mode if you want to use reports only. Clockwork will be hidden from the issue view. All running timers will be destroyed." },
                          { value: "manual", label: "Manual", desc: 'Users can log work time only by "Log Work" buttons.' },
                          { value: "manualClocked", label: "Manual + clocked", desc: 'Users can log work time by "Log Work" buttons and by manual timer start/stop in the issue panel.' },
                          { value: "manualClockedAutomatic", label: "Manual + clocked + automatic", desc: 'All of the above, plus timers trigger automatically when an issue enters or leaves an "in progress" status.' },
                          { value: "manualAutomatic", label: "Manual + automatic", desc: 'Users can log work by "Log Work" buttons; timers also trigger automatically on status changes. Admins can still stop or delete timers.' },
                        ].map(opt => (
                          <Inline key={opt.value} xcss={settingsRowStyles} spread="space-between" alignBlock="start">
                            <Stack space="space.025">
                              <Text weight="medium">{opt.label}</Text>
                              <Text size="small" color="color.text.subtle">{opt.desc}</Text>
                            </Stack>
                            <Button appearance={timeTrackingMode === opt.value ? "primary" : "subtle"} spacing="compact" onClick={() => setTimeTrackingMode(opt.value)}>
                              {timeTrackingMode === opt.value ? "Selected" : "Select"}
                            </Button>
                          </Inline>
                        ))}
                      </Stack>
                    </Stack>
                  </Box>

                  <Box xcss={settingsCardStyles} padding="space.200">
                    <Stack space="space.150">
                      <Stack space="space.050">
                        <Text weight="bold">Timers mode</Text>
                        <Text size="small" color="color.text.subtle">Proceed with caution - changing this affects currently running timers.</Text>
                      </Stack>
                      <Inline xcss={settingsRowStyles} spread="space-between" alignBlock="start">
                        <Stack space="space.025">
                          <Text weight="medium">Strict timers</Text>
                          <Text size="small" color="color.text.subtle">
                            When a timer spans multiple days, Clockwork uses the start and end of the working day to calculate time spent. Time is logged daily at end of working hours.
                          </Text>
                        </Stack>
                        <Button appearance={timersMode === "strict" ? "primary" : "subtle"} spacing="compact" onClick={() => setTimersMode("strict")}>
                          {timersMode === "strict" ? "Selected" : "Select"}
                        </Button>
                      </Inline>
                      <Inline spread="space-between" alignBlock="start">
                        <Stack space="space.025">
                          <Text weight="medium">Flexible timers</Text>
                          <Text size="small" color="color.text.subtle">
                            When a timer spans multiple days, Clockwork uses only the working-hours total, not the start/end of day. Time is logged once the timer stops.
                          </Text>
                        </Stack>
                        <Button appearance={timersMode === "flexible" ? "primary" : "subtle"} spacing="compact" onClick={() => setTimersMode("flexible")}>
                          {timersMode === "flexible" ? "Selected" : "Select"}
                        </Button>
                      </Inline>
                    </Stack>
                  </Box>

                  <Box xcss={settingsCardStyles} padding="space.200">
                    <Stack space="space.150">
                      <Text weight="bold">Multiple timers</Text>
                      <Text size="small" color="color.text.subtle">
                        Allow multiple timers to run simultaneously for the same user, or automatically stop other running timers when a new one starts (recommended).
                      </Text>
                      <Inline space="space.200">
                        <Button appearance={multipleTimersMode === "warn" ? "primary" : "subtle"} spacing="compact" onClick={() => setMultipleTimersMode("warn")}>
                          Show a warning when multiple timers are running
                        </Button>
                        <Button appearance={multipleTimersMode === "autoStop" ? "primary" : "subtle"} spacing="compact" onClick={() => setMultipleTimersMode("autoStop")}>
                          Starting a new timer stops all others for that user
                        </Button>
                      </Inline>
                    </Stack>
                  </Box>

                  <Box xcss={settingsCardStyles} padding="space.200">
                    <Stack space="space.150">
                      <Stack space="space.050">
                        <Text weight="bold">Timers rounding mode</Text>
                        <Text size="small" color="color.text.subtle">
                          By default Clockwork doesn't report timers running under a minute or round up time spent. Tweak that here.
                        </Text>
                      </Stack>
                      <Checkbox
                        label="Report timers running for less than a minute and round them up to 1 minute"
                        isChecked={roundingUnderMinute}
                        onChange={() => setRoundingUnderMinute(v => !v)}
                      />
                      <Checkbox
                        label="Report timers running for more than one minute and round them up to quarters of the hour"
                        isChecked={roundingQuarterHour}
                        onChange={() => setRoundingQuarterHour(v => !v)}
                      />
                      {roundingQuarterHour && (
                        <Text size="small" color="color.text.subtle">
                          With this on, a timer with 5 minutes accumulated is reported as 15 minutes; 33 minutes is reported as 45 minutes.
                        </Text>
                      )}
                      <Checkbox
                        label="Stop all issue timers when work is done"
                        isChecked={stopAllTimersOnDone}
                        onChange={() => setStopAllTimersOnDone(v => !v)}
                      />
                      <Text size="small" color="color.text.subtle">
                        By default only the assignee's timer stops automatically. Enabling this stops every running timer for the issue when it leaves its active status. Only available in automatic modes.
                      </Text>
                    </Stack>
                  </Box>

                  <Box xcss={settingsCardStyles} padding="space.200">
                    <Stack space="space.150">
                      <Stack space="space.050">
                        <Text weight="bold">Reporting time restrictions</Text>
                        <Text size="small" color="color.text.subtle">
                          Control whether users can report work for time that hasn't passed yet, and how far in the past they can log or edit worklogs.
                        </Text>
                      </Stack>
                      <Inline xcss={settingsRowStyles} spread="space-between" alignBlock="center">
                        <Text size="small">Prevent reporting, updating, or deleting worklogs for time that hasn't passed yet</Text>
                        <Button appearance={reportingRestriction === "preventFuture" ? "primary" : "subtle"} spacing="compact" onClick={() => setReportingRestriction("preventFuture")}>
                          {reportingRestriction === "preventFuture" ? "Selected" : "Select"}
                        </Button>
                      </Inline>
                      <Inline spread="space-between" alignBlock="center">
                        <Inline space="space.100" alignBlock="center">
                          <Text size="small">Allow reporting, updating, and deleting worklogs for the past</Text>
                          <Textfield
                            width={70}
                            value={allowPastDays}
                            onChange={(e) => setAllowPastDays(e.target.value.replace(/[^0-9]/g, ""))}
                            isDisabled={reportingRestriction !== "allowPastDays"}
                          />
                          <Text size="small">days</Text>
                        </Inline>
                        <Button appearance={reportingRestriction === "allowPastDays" ? "primary" : "subtle"} spacing="compact" onClick={() => setReportingRestriction("allowPastDays")}>
                          {reportingRestriction === "allowPastDays" ? "Selected" : "Select"}
                        </Button>
                      </Inline>
                    </Stack>
                  </Box>
                </>
              )}

              {/* ---- TIME APPROVAL ---- */}
              {settingsSubTab === "timeApproval" && (
                <>
                  <Box xcss={settingsCardStyles} padding="space.200">
                    <Stack space="space.150">
                      <Inline spread="space-between" alignBlock="start">
                        <Stack space="space.025">
                          <Text weight="bold">Time approval</Text>
                          <Text size="small" color="color.text.subtle">
                            Enable this to use timesheet approval workflows and related features. Turn it off to hide all time approval functionality.
                          </Text>
                        </Stack>
                        <Button appearance={timeApprovalEnabled ? "primary" : "subtle"} spacing="compact" onClick={() => setTimeApprovalEnabled(v => !v)}>
                          {timeApprovalEnabled ? "Enabled" : "Disabled"}
                        </Button>
                      </Inline>
                    </Stack>
                  </Box>

                  <Box xcss={settingsCardStyles} padding="space.200">
                    <Stack space="space.150">
                      <Inline spread="space-between" alignBlock="start">
                        <Stack space="space.025">
                          <Text weight="bold">Reviewer assignment</Text>
                          <Text size="small" color="color.text.subtle">
                            Control how approvers are assigned - require timesheets to be approved by team managers, or let users pick an approver themselves.
                          </Text>
                        </Stack>
                        <Button
                          appearance={requireManagerApproval ? "primary" : "subtle"}
                          spacing="compact"
                          isDisabled={!timeApprovalEnabled}
                          onClick={() => setRequireManagerApproval(v => !v)}
                        >
                          {requireManagerApproval ? "Team manager required" : "User selects approver"}
                        </Button>
                      </Inline>
                    </Stack>
                  </Box>

                  <Box xcss={settingsCardStyles} padding="space.200">
                    <Stack space="space.150">
                      <Inline spread="space-between" alignBlock="center">
                        <Stack space="space.025">
                          <Text weight="bold">Approval Periods</Text>
                          <Text size="small" color="color.text.subtle">Approval periods define timeframes for logging and submitting work.</Text>
                        </Stack>
                        <Button appearance="primary" spacing="compact" isDisabled={!timeApprovalEnabled} onClick={openCreatePeriodModal}>Create Period</Button>
                      </Inline>
                      <Text size="small" color="color.text.subtle">Showing {approvalPeriods.length} of {approvalPeriods.length} periods</Text>
                      <Stack space="space.0">
                        <Inline xcss={settingsTableHeaderStyles} spread="space-between">
                          <Text size="small" weight="bold" color="color.text.subtle">PERIOD</Text>
                          <Text size="small" weight="bold" color="color.text.subtle">ACTIONS</Text>
                        </Inline>
                        {approvalPeriods.length === 0 ? (
                          <Text size="small" color="color.text.subtle">No approval periods yet.</Text>
                        ) : (
                          approvalPeriods.map(period => (
                            <Inline key={period.id} xcss={settingsRowStyles} spread="space-between" alignBlock="center">
                              <Text size="small">{period.start} - {period.end}</Text>
                              <Popup
                                isOpen={openPeriodMenuId === period.id}
                                onClose={() => setOpenPeriodMenuId(null)}
                                placement="bottom-end"
                                content={() => (
                                  <Box xcss={menuPanelStyles} padding="space.050">
                                    <Stack space="space.0">
                                      <Pressable xcss={menuItemStyles} padding="space.100" onClick={() => openEditPeriodModal(period)}>Edit</Pressable>
                                      <Pressable xcss={menuItemDangerStyles} padding="space.100" onClick={() => deleteApprovalPeriod(period.id)}>Delete</Pressable>
                                    </Stack>
                                  </Box>
                                )}
                                trigger={(triggerProps) => (
                                  <Button
                                    {...triggerProps}
                                    appearance="subtle"
                                    spacing="compact"
                                    isSelected={openPeriodMenuId === period.id}
                                    onClick={() => setOpenPeriodMenuId(openPeriodMenuId === period.id ? null : period.id)}
                                  >
                                    •••
                                  </Button>
                                )}
                              />
                            </Inline>
                          ))
                        )}
                      </Stack>
                    </Stack>
                  </Box>
                </>
              )}

              {/* ---- WORKLOG DETAILS ---- */}
              {settingsSubTab === "worklogDetails" && (
                <>
                  <Box xcss={settingsCardStyles} padding="space.200">
                    <Inline spread="space-between" alignBlock="start">
                      <Stack space="space.025">
                        <Text weight="bold">Worklog description</Text>
                        <Text size="small" color="color.text.subtle">
                          When enabled, users must enter a description for each worklog. This only applies to worklogs created via the UI, not via the API.
                        </Text>
                      </Stack>
                      <Checkbox
                        label="Make the description mandatory"
                        isChecked={descriptionMandatory}
                        onChange={() => setDescriptionMandatory(v => !v)}
                      />
                    </Inline>
                  </Box>

                  <Box xcss={settingsCardStyles} padding="space.200">
                    <Stack space="space.150">
                      <Stack space="space.050">
                        <Text weight="bold">Worklog attributes</Text>
                        <Text size="small" color="color.text.subtle">
                          Record additional information on each worklog (activity type, cost center, client, billable, etc.). Attributes can be used in timesheets and reports for a detailed breakdown. Removing an attribute won't affect existing worklogs - it just stops appearing in the UI.
                        </Text>
                      </Stack>
                      <Inline space="space.100" alignBlock="center">
                        <Textfield placeholder="Add new attribute" value={newAttributeName} onChange={(e) => setNewAttributeName(e.target.value)} />
                        <Button appearance="primary" spacing="compact" isDisabled={!newAttributeName.trim()} onClick={addWorklogAttribute}>Add</Button>
                      </Inline>
                      {worklogAttributes.length === 0 ? (
                        <Text size="small" color="color.text.subtle">No attributes added yet.</Text>
                      ) : (
                        <Inline space="space.100" shouldWrap>
                          {worklogAttributes.map(attr => (
                            <Inline key={attr.id} xcss={removableChipStyles} space="space.100" alignBlock="center">
                              <Text size="small">{attr.name}</Text>
                              <Pressable onClick={() => removeWorklogAttribute(attr.id)}><Text size="small" color="color.text.subtle">✕</Text></Pressable>
                            </Inline>
                          ))}
                        </Inline>
                      )}
                    </Stack>
                  </Box>
                </>
              )}

              {/* ---- INTERNAL ISSUES ---- */}
              {settingsSubTab === "internalIssues" && (
                <Box xcss={settingsCardStyles} padding="space.200">
                  <Stack space="space.150">
                    <Stack space="space.050">
                      <Text weight="bold">Internal issues</Text>
                      <Text size="small" color="color.text.subtle">
                        Mark specific issues as internal or non-billable. They're still tracked, but can be filtered out of client-facing reports.
                      </Text>
                    </Stack>
                    <Inline space="space.100" alignBlock="center">
                      <Box xcss={addColumnBoxStyles}>
                        <Select
                          placeholder="Choose an issue"
                          options={issueOptions.filter(o => !internalIssueKeys.includes(o.value))}
                          value={issueOptions.find(o => o.value === internalIssuePick) || null}
                          onChange={(option) => setInternalIssuePick(option ? option.value : "")}
                        />
                      </Box>
                      <Button appearance="primary" spacing="compact" isDisabled={!internalIssuePick} onClick={addInternalIssue}>Add</Button>
                    </Inline>
                    {internalIssueKeys.length === 0 ? (
                      <Text size="small" color="color.text.subtle">No issues marked as internal yet.</Text>
                    ) : (
                      <Stack space="space.0">
                        {internalIssueKeys.map(key => {
                          const issue = issues.find(i => i.key === key);
                          return (
                            <Inline key={key} xcss={settingsRowStyles} spread="space-between" alignBlock="center">
                              <Stack space="space.0">
                                <Text weight="medium">{key}</Text>
                                {issue?.summary && (<Text size="small" color="color.text.subtle">{issue.summary}</Text>)}
                              </Stack>
                              <Button appearance="subtle" spacing="compact" onClick={() => removeInternalIssue(key)}>Remove</Button>
                            </Inline>
                          );
                        })}
                      </Stack>
                    )}
                  </Stack>
                </Box>
              )}

              {/* ---- HOLIDAY CALENDARS ---- */}
              {settingsSubTab === "holidayCalendars" && (
                <Box xcss={settingsCardStyles} padding="space.200">
                  <Stack space="space.150">
                    <Stack space="space.050">
                      <Text weight="bold">Holiday calendars</Text>
                      <Text size="small" color="color.text.subtle">
                        Define holidays to exclude from timesheets and from working-hours calculations.
                      </Text>
                    </Stack>
                    <Inline space="space.100" alignBlock="center">
                      <DatePicker value={newHolidayDate} onChange={(value) => setNewHolidayDate(value)} placeholder="YYYY-MM-DD" shouldShowCalendarButton />
                      <Textfield placeholder="Holiday name" value={newHolidayName} onChange={(e) => setNewHolidayName(e.target.value)} />
                      <Button appearance="primary" spacing="compact" isDisabled={!newHolidayDate || !newHolidayName.trim()} onClick={addHoliday}>Add</Button>
                    </Inline>
                    {holidays.length === 0 ? (
                      <Text size="small" color="color.text.subtle">No holidays added yet.</Text>
                    ) : (
                      <Stack space="space.0">
                        {holidays.map(h => (
                          <Inline key={h.id} xcss={settingsRowStyles} spread="space-between" alignBlock="center">
                            <Inline space="space.150" alignBlock="center">
                              <Text size="small" color="color.text.subtle">{h.date}</Text>
                              <Text weight="medium">{h.name}</Text>
                            </Inline>
                            <Button appearance="subtle" spacing="compact" onClick={() => removeHoliday(h.id)}>Remove</Button>
                          </Inline>
                        ))}
                      </Stack>
                    )}
                  </Stack>
                </Box>
              )}

            </Stack>
          </Box>
        </Box>
      )}

      {showPeriodModal && (
        <Modal onClose={() => setShowPeriodModal(false)}>
          <ModalHeader><ModalTitle>{editingPeriodId ? "Edit period" : "Create period"}</ModalTitle></ModalHeader>
          <ModalBody>
            <Stack space="space.150">
              <Stack space="space.100">
                <Text weight="bold">Start date</Text>
                <DatePicker value={periodStart} onChange={(value) => setPeriodStart(value)} placeholder="YYYY-MM-DD" shouldShowCalendarButton />
              </Stack>
              <Stack space="space.100">
                <Text weight="bold">End date</Text>
                <DatePicker value={periodEnd} onChange={(value) => setPeriodEnd(value)} placeholder="YYYY-MM-DD" shouldShowCalendarButton />
              </Stack>
            </Stack>
          </ModalBody>
          <ModalFooter>
            <Button appearance="subtle" onClick={() => setShowPeriodModal(false)}>Cancel</Button>
            <Button appearance="primary" isDisabled={!periodStart || !periodEnd} onClick={saveApprovalPeriod}>
              {editingPeriodId ? "Save" : "Create"}
            </Button>
          </ModalFooter>
        </Modal>
      )}

      {/* ---------------------- Issue activity panel ----------------------- */}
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
                                <Pressable xcss={menuItemStyles} padding="space.100" onClick={() => openEditModal(log)}>
                                  Edit
                                </Pressable>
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
                          trigger={(triggerProps) => (
                            <Button
                              {...triggerProps}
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