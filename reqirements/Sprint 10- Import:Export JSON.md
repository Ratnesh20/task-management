Sprint 10: Import/Export JSON
- Goal: Solidify data exchange.
- Deliverables:
  - JSON export: projects, tasks (core fields), subtasks, recurrence, history (optional).
  - JSON import: safe handling of ID collisions (regenerate or map).
  - Versioned schema with compatibility notes.
- Acceptance criteria:
  - Export → Import round-trip preserves all required data.
  - Meaningful errors for malformed files.
  - Large file import handles at least N tasks without UI freeze.