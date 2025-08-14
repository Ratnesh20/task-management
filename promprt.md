Here is your finalized, implementation-ready prompt/spec you can hand to a builder or AI to create the tool.

Build a table-like Kanban task manager with time- and priority-based tasks

Core model
- Projects (columns)
  - Each column represents an independent project.
  - Columns are independent; tasks belong to exactly one project but can be moved across projects.
  - Column order is manually draggable.

- Tasks (rows)
  - Two task types:
    1) Time-based tasks: have due date/time, can be Scheduled or Overdue in addition to main status.
    2) Priority-based tasks: no due date/time; priority labels High/Medium/Low.
  - Shared status flow for all tasks: To Do → In Progress → Completed.
  - Fields: id, project_id, type (time|priority), title, description, tags (free-form), priority (H/M/L for priority tasks), status, due_datetime (optional), color_state (derived), recurrence (optional), subtasks[], archived (bool), deleted (bool), created_at, updated_at, history[].
  - Subtasks: each subtask has its own title, status, due_datetime, and id. Subtasks can be completed independently. (No auto-complete parent required.)
  - Assignee: auto-set to “Me” (single-user), hidden from UI for now (kept for future multi-user expansion).

Views and navigation
- Primary Kanban/table view
  - Columns = projects; rows = tasks within each project.
  - Within each column:
    - Status swimlanes: To Do, In Progress, Completed (Completed collapsed by default, shows a count and expand-on-demand).
    - Time-based tasks behave like a “stack” showing the current actionable task at the top based on current time rules.
    - Priority-based tasks support High → Medium → Low ordering, then manual drag order.
  - Drag-and-drop:
    - Move tasks between statuses and reorder tasks.
    - Move tasks between projects (columns).
- Calendar view
  - Provide Month and Week views.
  - Day-based infinite scroll for lists; calendar makes all visible by date.
  - Drag-to-reschedule on calendar is optional; if implemented, snap to 30-minute intervals.

Time logic and visuals
- Color thresholds (time-based tasks)
  - Default (normal theme) until threshold.
  - Orange at 30 minutes before due time.
  - Red at 1 hour past due time.
  - Support threshold units of minutes/hours/days for future configurability.
- Overdue handling
  - If a task becomes overdue and is not Completed:
    - Auto-bump to the top within its status list.
    - Auto-change status to To Do (if not already Completed).
    - Show color change and an “Overdue” badge.
- “Stack” logic for current task per project (time-based)
  - Show a “current” bubble-like surfacing behavior, prioritizing:
    1) Active window task (if applicable; start <= now < end),
    2) Earliest overdue,
    3) Nearest upcoming due.
  - Tie-breaking: time-based tasks have higher priority than others; within them, order by earliest due time.

Sorting and grouping inside columns
- Time-based tasks: default sort ascending by due date/time within each status, while honoring the “current bubble” surfacing.
- Priority-based tasks: order by High → Medium → Low, then manual drag order.
- Keep flat lists per status by default (no extra grouping); filtering may narrow visible sets.

Filtering and search
- Filters:
  - By date/day or date range (for time-based tasks),
  - Priority (H/M/L),
  - Keyword (title/description/tags),
  - Status (To Do, In Progress, Completed, Scheduled, Overdue),
  - Task type (time vs priority),
  - Project.
- Saved filter presets supported (e.g., Today, High Priority).
- Global quick search across title, description, and tags.

Recurring tasks
- Support recurrence patterns:
  - Daily, Weekly, Monthly, Weekdays-only, Every N days/weeks.
- Recurrence exceptions:
  - Allow editing or skipping a single occurrence without affecting the series.

Notifications and reminders
- Primary channel: WhatsApp message notifications for time-sensitive tasks at configured times (if WhatsApp integration is available).
- If WhatsApp is unavailable, ignore notifications (no fallback).
- Overdue indicator and color change always appear in UI regardless of notifications.

Scrolling and UI behavior
- Completed tasks are collapsed by default within each column with a visible count; expandable inline.
- Infinite scroll for task lists is day-based for time lists; calendar view provides visibility across dates.
- Keyboard navigation: support basic focus movement and toggling collapsed sections.

Task creation and management
- Create tasks with: title (required), optional description, tags, priority (if priority-type), due date/time (if time-type), and subtasks.
- Recurring tasks: allow creating series; instances can be completed individually.
- Movement:
  - Drag to change status, reorder, and move across projects.
  - Keep history/audit entries for status changes and project moves with timestamps.

Data integrity and safety
- History/audit trail: record status changes and project moves for personal reference.
- Soft delete:
  - Undo available for 10 seconds after delete.
  - “Clear completed” should archive tasks; “Delete” should permanently delete.
- Archive:
  - Archived tasks are hidden from active views, remain searchable/filterable, and can be restored.
- Import/export:
  - JSON import/export for tasks and projects.
  - Include core fields plus recurrence settings and subtasks in export.
  - Stable IDs may be regenerated on import if collisions occur (implementation choice acceptable).
- Time storage:
  - Store times in ISO 8601; timezone handling can be global for now (auto-detect device).

Collaboration
- Single-user only for now. No sharing/permissions. Assignee is implicitly “Me.”

Performance
- Support large lists with virtualization/lazy-loading.
- Paginate or virtualize Completed and Archive views as needed.

Accessibility and mobile
- Provide keyboard accessibility for major actions (navigate lists, expand/collapse, open task).
- Mobile:
  - Must support viewing, creating, editing tasks, and changing status via simple interactions (tap/long-press).
  - Compact layout for columns.

Non-goals and deferred items
- Attachments: ignore for now (no storage or type limits needed at this stage).
- Column metadata (color/icon/description) not required.
- WhatsApp integration details (API tokens/numbers) are out of scope; if unavailable, skip notifications.
- No multi-user collaboration in this version.

Acceptance criteria (high level)
- I can create multiple projects (columns), add both time-based and priority-based tasks, and move them across To Do/In Progress/Completed.
- Time-based tasks change color to orange 30 minutes before due and red 1 hour after due; overdue tasks auto-bump to top, revert to To Do, and show an Overdue badge.
- The “current” time-based task per project is surfaced to the top using the defined order (active → earliest overdue → nearest upcoming).
- Priority tasks sort H → M → L by default and allow manual drag ordering.
- Completed tasks are collapsed by default with a count and can be expanded inline; “Clear completed” archives them.
- Calendar shows Month and Week views; selecting a day filters visible tasks; optional drag-reschedule snaps to 30 minutes if implemented.
- Filters and saved presets work for date, priority, keyword, status, type, and project; global search matches titles/descriptions/tags.
- Recurring tasks support daily/weekly/monthly/weekdays-only/every N days/weeks with per-occurrence edits/skips.
- JSON export/import works for tasks/projects including recurrence and subtasks.
- Undo delete works for 10 seconds; archived tasks are restorable and searchable.
- Large lists remain responsive via virtualization.

If you want, I can also provide:
- Example JSON schemas for tasks, subtasks, projects, and export format.
- Example seed data and UI wireframe notes.
- A concise developer checklist for implementation milestones.