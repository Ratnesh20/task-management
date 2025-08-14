# Priority Tasks - Kanban Manager

A table-like Kanban task manager with time- and priority-based tasks built with React and Vite.

## Project Overview

This is a comprehensive task management application that combines the visual appeal of Kanban boards with the functionality of time-based scheduling and priority management. The project is being developed in sprints, with each sprint adding specific functionality.

## Current Status: Sprint 4 Complete ✅

### Sprint 0: Foundations and Data Model ✅
- ✅ Data schemas: Project, Task, Subtask, History, Recurrence
- ✅ Complete task fields with validation
- ✅ CRUD operations for projects and tasks
- ✅ JSON import/export functionality
- ✅ ISO 8601 time storage with timezone detection
- ✅ Comprehensive unit tests
- ✅ Local storage persistence

### Sprint 1: Minimal Kanban View ✅
- ✅ Project columns with manual drag ordering
- ✅ Status swimlanes (To Do, In Progress, Completed)
- ✅ Completed tasks collapsed by default with count
- ✅ Create task and project modals
- ✅ Drag-and-drop between statuses and projects
- ✅ History logging for moves and changes
- ✅ Responsive design with proper styling

### Sprint 2: Priority Tasks Behavior ✅
- ✅ Priority labels (High, Medium, Low) for priority-based tasks
- ✅ Smart task sorting: H → M → L for priority tasks, earliest due date for time tasks
- ✅ Mixed sorting: Time tasks prioritized over priority tasks
- ✅ Comprehensive filtering system with multiple criteria
- ✅ Filter presets (Today, High Priority, Overdue, etc.)
- ✅ Real-time filter application with task count indicators
- ✅ Enhanced task cards with priority indicators and visual cues

### Sprint 3: Time-Based Tasks Core ✅
- ✅ **Color thresholds**: Normal → Orange (30min before due) → Red (1hr past due)
- ✅ **Overdue handling**: Auto-bump to top, auto-revert to "To Do", overdue badge
- ✅ **Status indicators**: Scheduled, Approaching, Overdue badges and visual cues
- ✅ **Time remaining display**: Human-readable countdown/overdue time
- ✅ **Automatic processing**: TimeManager service with 1-minute intervals
- ✅ **Enhanced task cards**: Rich time-based information and styling
- ✅ **Urgent task summary**: Header shows overdue and approaching task counts
- ✅ **Simulated clock**: Testing utility for time-based functionality
- ✅ **Comprehensive tests**: Unit tests covering all time thresholds and edge cases

### Sprint 4: "Current Task Stack" Surfacing ✅
- ✅ **Surfacing order**: Active window → Earliest overdue → Nearest upcoming → Highest priority
- ✅ **Current task bubble**: Prominent visual indicator at top of each project column
- ✅ **Reason-based styling**: Different colors/styles for active, overdue, upcoming, priority
- ✅ **Time-based priority**: Time tasks outrank priority tasks in surfacing logic
- ✅ **Deterministic tie-breaking**: Earliest due time wins for time tasks, newest creation for priority
- ✅ **Current task highlighting**: Golden border and star indicator on current task cards
- ✅ **Summary indicators**: Header shows total current tasks across all projects
- ✅ **Comprehensive tests**: Unit tests covering overlapping cases and edge scenarios
- ✅ **Interactive bubbles**: Click handlers for current task bubbles

## Features Implemented

### Core Data Models
- **Projects**: Independent columns with manual ordering
- **Tasks**: Two types (time-based and priority-based) with shared status flow
- **Subtasks**: Independent completion tracking
- **History**: Audit trail for all changes
- **Recurrence**: Flexible recurring task patterns

### Task Types
1. **Time-based tasks**: Have due dates/times, can be Scheduled or Overdue
2. **Priority-based tasks**: No due dates, use High/Medium/Low priority labels

### Data Persistence
- Local storage for client-side persistence
- JSON import/export for data portability
- Soft delete with undo functionality
- Archive system for completed tasks

## Project Structure

```
priority-tasks-kanban/
├── src/
│   ├── models/           # Data models and types
│   │   ├── Project.js
│   │   ├── Task.js
│   │   ├── Subtask.js
│   │   ├── History.js
│   │   ├── Recurrence.js
│   │   └── types.js
│   ├── services/         # Business logic and data access
│   │   └── DataService.js
│   ├── test/            # Unit tests
│   │   ├── models/
│   │   ├── services/
│   │   └── setup.js
│   ├── App.jsx          # Main application component
│   ├── main.jsx         # Application entry point
│   └── index.css        # Global styles
├── package.json
├── vite.config.js
├── index.html
└── README.md
```

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Navigate to the project directory:
```bash
cd priority-tasks-kanban
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:5173`

### Running Tests

```bash
# Run all tests
npm test

# Run tests with UI
npm run test:ui

# Run tests in watch mode
npm run test -- --watch
```

### Building for Production

```bash
npm run build
```

## Development Roadmap

### Upcoming Sprints

- **Sprint 1**: Minimal Kanban View (Projects as columns, basic drag-and-drop)
- **Sprint 2**: Priority Tasks Behavior (High/Medium/Low sorting, manual ordering)
- **Sprint 3**: Time-Based Tasks Core (Color thresholds, overdue handling)
- **Sprint 4**: "Current Task Stack" Surfacing (Active task bubbling)
- **Sprint 5**: Calendar View (Week and Month views)
- **Sprint 6**: Subtasks and Checklists
- **Sprint 7**: Recurring Tasks
- **Sprint 8**: Filtering, Search, and Presets
- **Sprint 9**: Archive, Delete, and Undo
- **Sprint 10**: Import/Export JSON (UI implementation)
- **Sprint 11**: Performance and Virtualization
- **Sprint 12**: Accessibility and Mobile
- **Sprint 13**: Notifications (WhatsApp Optional)
- **Sprint 14**: Polishing and Acceptance Testing

## API Reference

### DataService

The main service class for data operations:

```javascript
import { dataService } from './services/DataService.js'

// Project operations
const project = dataService.createProject({ title: 'My Project' })
const allProjects = dataService.getAllProjects()
dataService.updateProject(projectId, { title: 'Updated Title' })

// Task operations
const task = dataService.createTask({
  project_id: projectId,
  title: 'My Task',
  type: 'priority',
  priority: 'H'
})
const allTasks = dataService.getAllTasks()
dataService.updateTask(taskId, { status: 'In Progress' })

// Import/Export
const exportData = dataService.exportData()
dataService.importData(jsonData)
```

### Model Classes

All models support validation, JSON serialization, and change tracking:

```javascript
import { Task, TaskType, Priority } from './models/Task.js'

const task = new Task({
  project_id: 'project-1',
  title: 'Example Task',
  type: TaskType.PRIORITY,
  priority: Priority.HIGH
})

// Validation
const validation = Task.validate(taskData)
if (!validation.isValid) {
  console.error(validation.errors)
}

// JSON operations
const json = task.toJSON()
const taskFromJson = Task.fromJSON(json)
```

## Contributing

This project follows a sprint-based development approach. Each sprint has specific deliverables and acceptance criteria. Please refer to the requirements folder for detailed sprint specifications.

## License

This project is for educational purposes as part of an up-skilling initiative.

## Acknowledgments

Built as part of a comprehensive task management system learning project, focusing on modern React development practices and comprehensive testing.
