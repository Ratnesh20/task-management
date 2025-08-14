Status Levels for Each Task Type
Will both time-based and priority-based tasks have the same “To Do → In Progress → Completed” status flow? 
Ans:Yes
Or should time-specific tasks have extra states like “Scheduled” or “Overdue”? 
Ans: Yes and it will be better if it can be color changing so that if the with the time progession the color starts changing from orage to red.

Sorting & Grouping Inside Columns
For time-based tasks — how will they be sorted? (ascending date/time?) 
Ans: it will be better to make it kind of like stack, where it can give me the current task based on project
For priority-based tasks — do you allow priority labels (High, Medium, Low) or simple ordering?
Ans: Yes

Scrolling & UI Behavior
Will “Completed” tasks be collapsed by default or actually be below the fold requiring scroll?
Ans,“Completed” tasks be collapsed by default.
Should there be pagination or infinite scroll for large task lists?
Ans: It can be infinite scroll but on the day basis. and a calender view can make all visible.

Multiple Views
Do you want a calendar view for time-based tasks in addition to the table/kanban view?
Ans:Yes

Task Properties
Should tasks have descriptions, attachments, tags, or assignees?
Ans: Yes it will be better
Will they support subtasks/checklists?
Ans: Yes

Filtering & Search
Will you need filters for finding tasks by date, priority, keyword, or status?

Cross-Column Interaction
Can tasks move between project columns if priorities or ownership change, or are they fixed to the project?
Ans: Yes

Notifications & Reminders
For time-sensitive tasks, should the tool send alerts at certain times?
And: A whatsapp msg will be good, else ignore.

Collaboration
Will this tool be multi-user, with task assignment and permissions, or just personal use?
Ans: No

Recurring Tasks
Do you need the ability to create repeating tasks (daily/weekly)?
Ans: Yes, this is important


Time thresholds: When should time-based tasks change color?
Example defaults: default is normal theme, orange at 30 min due, red at 1H passed. 
Do you prefer different thresholds (e.g., 48h/12h)?
Yes: Hour, min, day

Overdue handling: What should happen to overdue tasks automatically?
Ans: auto-bump to top and auto-change status to “To Do” (if not Completed) and color + badge.

“Stack” logic for time tasks: Define the rule for “current” task per project.
Ans: something like bubble game where the next task will appear from the top. It will show actions for me currently.


Tie-breaking: If multiple tasks meet the “current” criteria, how should we order?
Ans:Time based have highest priority and then earliest due time

5) Recurrence patterns: Beyond daily/weekly, which do you need? (monthly, weekdays-only, every N days/weeks, custom RRULE)
Ans: Keep all of these options monthly, weekdays-only, every N days/weeks
6) Recurrence exceptions: Allow editing/skipping a single occurrence without affecting the series?
Ans: Yes
7) Calendar views: Which views do you want? (day, week, month). Which should be default?
Ans: Month and week
8) Calendar interactions: Allow drag-and-drop to reschedule on the calendar? Snap intervals (15/30/60 min)?
Ans: Not necessary but can be there.

9) Tags: Free-form, predefined list, or both? Color-coded tags?
and: Free-form

10) Attachments: Max file size per file, allowed types (images, PDFs, docs, links). Where stored (local, Google Drive, S3, other)?
Ans: Ignore this for now
11) Assignee: Since single-user, should we hide it, keep optional, or auto-set to “Me” and hide?
Ans: auto-set to “Me” bcz in future we may have more users.
12) Subtasks: Do subtasks have their own status/due date, or inherit from parent? Can they be promoted to full tasks?
Ans: subtasks have their own status/due date


13) Saved filters: Do you want to save reusable filter presets (e.g., Today, High Priority)?
Ans: Yes
14) Default sort inside each status:
    Time-based: ascending due date by default.
    Priority-based: High→Medium→Low


Batch 5: Column/project management
16) Column ordering: Manual drag to reorder projects? Need alphabetical toggle?
and: the project ordering will be mannual ie, the columns can be moved from one to other.
17) Column metadata: Do columns need color, icon, short description?
ans: No


Batch 7: UI/UX and accessibility
22) Completed collapse: Show count and a “clear completed” action. Should “clear” archive or permanently delete?
ans: “clear” should archive, delete whill delete it


25) Import/export: Support CSV and JSON? Which fields must be included in export?
ans: JSON export to export and import tasks.