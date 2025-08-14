import { describe, it, expect } from 'vitest'
import { filterTasks, getFilterOptions, createDefaultFilters, FILTER_PRESETS } from '../../utils/taskFilters.js'
import { TaskType, TaskStatus, Priority } from '../../models/types.js'

describe('taskFilters', () => {
  const createMockTask = (overrides = {}) => ({
    id: 'task-1',
    project_id: 'project-1',
    type: TaskType.PRIORITY,
    priority: Priority.MEDIUM,
    status: TaskStatus.TODO,
    title: 'Test Task',
    description: 'Test description',
    tags: ['test'],
    due_datetime: null,
    archived: false,
    isOverdue: () => false,
    ...overrides
  })

  const createMockProject = (overrides = {}) => ({
    id: 'project-1',
    title: 'Test Project',
    ...overrides
  })

  describe('filterTasks', () => {
    it('should filter by task type', () => {
      const tasks = [
        createMockTask({ id: 'task-1', type: TaskType.PRIORITY }),
        createMockTask({ id: 'task-2', type: TaskType.TIME }),
        createMockTask({ id: 'task-3', type: TaskType.PRIORITY })
      ]

      const filters = { ...createDefaultFilters(), taskType: TaskType.TIME }
      const filtered = filterTasks(tasks, filters)

      expect(filtered).toHaveLength(1)
      expect(filtered[0].id).toBe('task-2')
    })

    it('should filter by priority', () => {
      const tasks = [
        createMockTask({ id: 'task-1', priority: Priority.HIGH }),
        createMockTask({ id: 'task-2', priority: Priority.MEDIUM }),
        createMockTask({ id: 'task-3', priority: Priority.LOW })
      ]

      const filters = { ...createDefaultFilters(), priority: Priority.HIGH }
      const filtered = filterTasks(tasks, filters)

      expect(filtered).toHaveLength(1)
      expect(filtered[0].id).toBe('task-1')
    })

    it('should filter by status', () => {
      const tasks = [
        createMockTask({ id: 'task-1', status: TaskStatus.TODO }),
        createMockTask({ id: 'task-2', status: TaskStatus.IN_PROGRESS }),
        createMockTask({ id: 'task-3', status: TaskStatus.COMPLETED })
      ]

      const filters = { ...createDefaultFilters(), status: TaskStatus.IN_PROGRESS }
      const filtered = filterTasks(tasks, filters)

      expect(filtered).toHaveLength(1)
      expect(filtered[0].id).toBe('task-2')
    })

    it('should filter by project', () => {
      const tasks = [
        createMockTask({ id: 'task-1', project_id: 'project-1' }),
        createMockTask({ id: 'task-2', project_id: 'project-2' }),
        createMockTask({ id: 'task-3', project_id: 'project-1' })
      ]

      const filters = { ...createDefaultFilters(), projectId: 'project-2' }
      const filtered = filterTasks(tasks, filters)

      expect(filtered).toHaveLength(1)
      expect(filtered[0].id).toBe('task-2')
    })

    it('should filter by keyword search', () => {
      const tasks = [
        createMockTask({ id: 'task-1', title: 'Important task', description: 'Very important' }),
        createMockTask({ id: 'task-2', title: 'Regular task', tags: ['urgent'] }),
        createMockTask({ id: 'task-3', title: 'Simple task', description: 'Nothing special' })
      ]

      const filters = { ...createDefaultFilters(), keyword: 'important' }
      const filtered = filterTasks(tasks, filters)

      expect(filtered).toHaveLength(1)
      expect(filtered[0].id).toBe('task-1')
    })

    it('should filter by date range', () => {
      const baseDate = new Date('2023-12-01T10:00:00Z')
      const tasks = [
        createMockTask({
          id: 'task-1',
          type: TaskType.TIME,
          due_datetime: new Date('2023-12-01T10:00:00Z').toISOString()
        }),
        createMockTask({
          id: 'task-2',
          type: TaskType.TIME,
          due_datetime: new Date('2023-12-05T10:00:00Z').toISOString()
        }),
        createMockTask({
          id: 'task-3',
          type: TaskType.TIME,
          due_datetime: new Date('2023-12-10T10:00:00Z').toISOString()
        })
      ]

      const filters = {
        ...createDefaultFilters(),
        dateFrom: '2023-12-02',
        dateTo: '2023-12-08'
      }
      const filtered = filterTasks(tasks, filters)

      expect(filtered).toHaveLength(1)
      expect(filtered[0].id).toBe('task-2')
    })

    it('should filter overdue tasks only', () => {
      const tasks = [
        createMockTask({ id: 'task-1', isOverdue: () => true }),
        createMockTask({ id: 'task-2', isOverdue: () => false }),
        createMockTask({ id: 'task-3', isOverdue: () => true })
      ]

      const filters = { ...createDefaultFilters(), showOverdueOnly: true }
      const filtered = filterTasks(tasks, filters)

      expect(filtered).toHaveLength(2)
      expect(filtered.map(t => t.id)).toEqual(['task-1', 'task-3'])
    })

    it('should exclude archived tasks by default', () => {
      const tasks = [
        createMockTask({ id: 'task-1', archived: false }),
        createMockTask({ id: 'task-2', archived: true }),
        createMockTask({ id: 'task-3', archived: false })
      ]

      const filters = createDefaultFilters()
      const filtered = filterTasks(tasks, filters)

      expect(filtered).toHaveLength(2)
      expect(filtered.map(t => t.id)).toEqual(['task-1', 'task-3'])
    })

    it('should include archived tasks when requested', () => {
      const tasks = [
        createMockTask({ id: 'task-1', archived: false }),
        createMockTask({ id: 'task-2', archived: true }),
        createMockTask({ id: 'task-3', archived: false })
      ]

      const filters = { ...createDefaultFilters(), showArchived: true }
      const filtered = filterTasks(tasks, filters)

      expect(filtered).toHaveLength(3)
    })

    it('should apply multiple filters simultaneously', () => {
      const tasks = [
        createMockTask({
          id: 'task-1',
          type: TaskType.PRIORITY,
          priority: Priority.HIGH,
          status: TaskStatus.TODO,
          title: 'Important task'
        }),
        createMockTask({
          id: 'task-2',
          type: TaskType.PRIORITY,
          priority: Priority.HIGH,
          status: TaskStatus.IN_PROGRESS,
          title: 'Important task'
        }),
        createMockTask({
          id: 'task-3',
          type: TaskType.PRIORITY,
          priority: Priority.LOW,
          status: TaskStatus.TODO,
          title: 'Important task'
        })
      ]

      const filters = {
        ...createDefaultFilters(),
        priority: Priority.HIGH,
        status: TaskStatus.TODO,
        keyword: 'important'
      }
      const filtered = filterTasks(tasks, filters)

      expect(filtered).toHaveLength(1)
      expect(filtered[0].id).toBe('task-1')
    })
  })

  describe('getFilterOptions', () => {
    it('should return correct filter options', () => {
      const tasks = []
      const projects = [
        createMockProject({ id: 'project-1', title: 'Project 1' }),
        createMockProject({ id: 'project-2', title: 'Project 2' })
      ]

      const options = getFilterOptions(tasks, projects)

      expect(options.taskTypes).toHaveLength(3) // all, time, priority
      expect(options.priorities).toHaveLength(4) // all, high, medium, low
      expect(options.statuses).toHaveLength(4) // all, todo, in progress, completed
      expect(options.projects).toHaveLength(3) // all + 2 projects
    })
  })

  describe('createDefaultFilters', () => {
    it('should create default filter state', () => {
      const filters = createDefaultFilters()

      expect(filters.taskType).toBe('all')
      expect(filters.priority).toBe('all')
      expect(filters.status).toBe('all')
      expect(filters.projectId).toBe('all')
      expect(filters.keyword).toBe('')
      expect(filters.dateFrom).toBe('')
      expect(filters.dateTo).toBe('')
      expect(filters.showOverdueOnly).toBe(false)
      expect(filters.showArchived).toBe(false)
    })
  })

  describe('FILTER_PRESETS', () => {
    it('should have predefined filter presets', () => {
      expect(FILTER_PRESETS.today).toBeDefined()
      expect(FILTER_PRESETS.highPriority).toBeDefined()
      expect(FILTER_PRESETS.overdue).toBeDefined()
      expect(FILTER_PRESETS.inProgress).toBeDefined()
      expect(FILTER_PRESETS.thisWeek).toBeDefined()
    })

    it('should have correct high priority preset', () => {
      const preset = FILTER_PRESETS.highPriority
      expect(preset.name).toBe('High Priority')
      expect(preset.filters.priority).toBe(Priority.HIGH)
    })

    it('should have correct overdue preset', () => {
      const preset = FILTER_PRESETS.overdue
      expect(preset.name).toBe('Overdue')
      expect(preset.filters.showOverdueOnly).toBe(true)
    })

    it('should have correct in progress preset', () => {
      const preset = FILTER_PRESETS.inProgress
      expect(preset.name).toBe('In Progress')
      expect(preset.filters.status).toBe(TaskStatus.IN_PROGRESS)
    })
  })
})
