Sprint 11: Performance and Virtualization
- Goal: Keep UI responsive with scale.
- Deliverables:
  - Virtualized lists for long columns and Completed/Archive views.
  - Efficient queries for filters and calendar rendering.
  - Background timers for color/overdue updates.
- Acceptance criteria:
  - Columns with thousands of tasks remain smooth (target 60fps scrolling).
  - Memory usage stays within acceptable bounds for N tasks.
  - Timer updates do not block UI.