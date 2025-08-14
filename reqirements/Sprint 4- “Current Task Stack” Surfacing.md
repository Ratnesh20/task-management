Sprint 4: “Current Task Stack” Surfacing
- Goal: Surface the current actionable time-based task per project.
- Deliverables:
  - Surfacing order: active window task (if start<=now<end) → earliest overdue → nearest upcoming.
  - Time-based tasks outrank others in surfacing; within them, earliest due first.
  - Visual indicator for “current” task bubble at the top of each project.
- Acceptance criteria:
  - Given mixed tasks, the correct task is surfaced as “current” at all times.
  - Tie-breakers work deterministically.
  - Unit tests simulate multiple overlapping cases.