Sprint 9: Archive, Delete, and Undo
- Goal: Safe state transitions and recoverability.
- Deliverables:
  - “Clear completed” archives tasks; archive view with restore.
  - Permanent delete action with 10-second undo snackbar.
  - Deleted state separated from archived; deleted is final after undo window.
- Acceptance criteria:
  - Archived tasks disappear from active views but are searchable and restorable.
  - Undo works within 10 seconds for deletions and restores the exact item state.
  - JSON export includes archived state; deletes are excluded by default (configurable).