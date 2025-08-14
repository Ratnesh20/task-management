import { describe, it, expect } from 'vitest'
import {
  getCurrentTask,
  isCurrentTask,
  getCurrentTasksForProjects,
  getSurfacingReason,
  sortTasksWithCurrentFirst,
  getTaskUrgencyScore,
  getCurrentTasksSummary
} from '../../utils/currentTaskLogic.js'
import { TaskType, TaskStatus, Priority } from '../../models/types.js'

describe('currentTaskLogic', () => {
  const createMockTask = (overrides = {}) => ({
    id: 'task-1',
    type: TaskType.PRIORITY,
    status: TaskStatus.TODO,
    priority: Priority.MEDIUM,
    due_datetime: null,
    start_datetime: null,
    archived: false,
    deleted: false,
    created_at: new Date().toISOString(),
    ...overrides
  })

  const createMockProject = (overrides = {}) => ({
    id: 'project-1',
    title: 'Test Project',
    ...overrides
  })

  describe('getCurrentTask', () => {
    it('should return null for empty task list', () => {
      const result = getCurrentTask([])
      expect(result).toBeNull()
    })

    it('should return null when all tasks are completed', () => {
      const tasks = [
        createMockTask({ status: TaskStatus.COMPLETED }),
        createMockTask({ status: TaskStatus.COMPLETED })
      ]
      const result = getCurrentTask(tasks)
      expect(result).toBeNull()
    })

    it('should return active window task when available', () => {
      const now = new Date()
      const tasks = [
        createMockTask({
          id: 'task-1',
          type: TaskType.TIME,
          start_datetime: new Date(now.getTime() - 30 * 60 * 1000).toISOString(), // 30 min ago
          due_datetime: new Date(now.getTime() + 30 * 60 * 1000).toISOString() // 30 min from now
        }),
        createMockTask({
          id: 'task-2',
          type: TaskType.TIME,
          due_datetime: new Date(now.getTime() - 60 * 60 * 1000).toISOString() // 1 hour ago (overdue)
        })
      ]

      const result = getCurrentTask(tasks, now)
      expect(result.id).toBe('task-1') // Active window task should win
    })

    it('should return earliest overdue task when no active window', () => {
      const now = new Date()
      const tasks = [
        createMockTask({
          id: 'task-1',
          type: TaskType.TIME,
          due_datetime: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString() // 2 hours ago
        }),
        createMockTask({
          id: 'task-2',
          type: TaskType.TIME,
          due_datetime: new Date(now.getTime() - 1 * 60 * 60 * 1000).toISOString() // 1 hour ago
        }),
        createMockTask({
          id: 'task-3',
          type: TaskType.TIME,
          due_datetime: new Date(now.getTime() + 1 * 60 * 60 * 1000).toISOString() // 1 hour from now
        })
      ]

      const result = getCurrentTask(tasks, now)
      expect(result.id).toBe('task-1') // Earliest overdue
    })

    it('should return nearest upcoming task when no overdue', () => {
      const now = new Date()
      const tasks = [
        createMockTask({
          id: 'task-1',
          type: TaskType.TIME,
          due_datetime: new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString() // 2 hours from now
        }),
        createMockTask({
          id: 'task-2',
          type: TaskType.TIME,
          due_datetime: new Date(now.getTime() + 1 * 60 * 60 * 1000).toISOString() // 1 hour from now
        })
      ]

      const result = getCurrentTask(tasks, now)
      expect(result.id).toBe('task-2') // Nearest upcoming
    })

    it('should prioritize time tasks over priority tasks', () => {
      const now = new Date()
      const tasks = [
        createMockTask({
          id: 'priority-task',
          type: TaskType.PRIORITY,
          priority: Priority.HIGH
        }),
        createMockTask({
          id: 'time-task',
          type: TaskType.TIME,
          due_datetime: new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString()
        })
      ]

      const result = getCurrentTask(tasks, now)
      expect(result.id).toBe('time-task')
    })

    it('should return highest priority task when no time tasks', () => {
      const tasks = [
        createMockTask({
          id: 'low-priority',
          type: TaskType.PRIORITY,
          priority: Priority.LOW
        }),
        createMockTask({
          id: 'high-priority',
          type: TaskType.PRIORITY,
          priority: Priority.HIGH
        }),
        createMockTask({
          id: 'medium-priority',
          type: TaskType.PRIORITY,
          priority: Priority.MEDIUM
        })
      ]

      const result = getCurrentTask(tasks)
      expect(result.id).toBe('high-priority')
    })

    it('should use creation date as tie-breaker for same priority', () => {
      const baseTime = new Date('2023-01-01T00:00:00Z')
      const tasks = [
        createMockTask({
          id: 'older-task',
          type: TaskType.PRIORITY,
          priority: Priority.HIGH,
          created_at: new Date(baseTime.getTime() + 1000).toISOString()
        }),
        createMockTask({
          id: 'newer-task',
          type: TaskType.PRIORITY,
          priority: Priority.HIGH,
          created_at: new Date(baseTime.getTime() + 2000).toISOString()
        })
      ]

      const result = getCurrentTask(tasks)
      expect(result.id).toBe('newer-task') // Newer task wins tie
    })
  })

  describe('isCurrentTask', () => {
    it('should correctly identify current task', () => {
      const tasks = [
        createMockTask({
          id: 'task-1',
          type: TaskType.PRIORITY,
          priority: Priority.HIGH
        }),
        createMockTask({
          id: 'task-2',
          type: TaskType.PRIORITY,
          priority: Priority.LOW
        })
      ]

      expect(isCurrentTask(tasks[0], tasks)).toBe(true)
      expect(isCurrentTask(tasks[1], tasks)).toBe(false)
    })
  })

  describe('getSurfacingReason', () => {
    it('should return correct reason for active window task', () => {
      const now = new Date()
      const task = createMockTask({
        type: TaskType.TIME,
        start_datetime: new Date(now.getTime() - 30 * 60 * 1000).toISOString(),
        due_datetime: new Date(now.getTime() + 30 * 60 * 1000).toISOString()
      })

      const reason = getSurfacingReason(task, [task], now)
      expect(reason).toBe('active_window')
    })

    it('should return correct reason for overdue task', () => {
      const now = new Date()
      const task = createMockTask({
        type: TaskType.TIME,
        due_datetime: new Date(now.getTime() - 60 * 60 * 1000).toISOString()
      })

      const reason = getSurfacingReason(task, [task], now)
      expect(reason).toBe('earliest_overdue')
    })

    it('should return correct reason for upcoming task', () => {
      const now = new Date()
      const task = createMockTask({
        type: TaskType.TIME,
        due_datetime: new Date(now.getTime() + 60 * 60 * 1000).toISOString()
      })

      const reason = getSurfacingReason(task, [task], now)
      expect(reason).toBe('nearest_upcoming')
    })

    it('should return correct reason for priority task', () => {
      const task = createMockTask({
        type: TaskType.PRIORITY,
        priority: Priority.HIGH
      })

      const reason = getSurfacingReason(task, [task])
      expect(reason).toBe('highest_priority')
    })

    it('should return null for non-current task', () => {
      const tasks = [
        createMockTask({
          id: 'task-1',
          type: TaskType.PRIORITY,
          priority: Priority.HIGH
        }),
        createMockTask({
          id: 'task-2',
          type: TaskType.PRIORITY,
          priority: Priority.LOW
        })
      ]

      const reason = getSurfacingReason(tasks[1], tasks)
      expect(reason).toBeNull()
    })
  })

  describe('sortTasksWithCurrentFirst', () => {
    it('should move current task to front', () => {
      const tasks = [
        createMockTask({
          id: 'task-1',
          type: TaskType.PRIORITY,
          priority: Priority.LOW
        }),
        createMockTask({
          id: 'task-2',
          type: TaskType.PRIORITY,
          priority: Priority.HIGH
        }),
        createMockTask({
          id: 'task-3',
          type: TaskType.PRIORITY,
          priority: Priority.MEDIUM
        })
      ]

      const sorted = sortTasksWithCurrentFirst(tasks)
      expect(sorted[0].id).toBe('task-2') // High priority task should be first
    })

    it('should maintain order when no current task', () => {
      const tasks = [
        createMockTask({ status: TaskStatus.COMPLETED }),
        createMockTask({ status: TaskStatus.COMPLETED })
      ]

      const sorted = sortTasksWithCurrentFirst(tasks)
      expect(sorted).toEqual(tasks)
    })
  })

  describe('getTaskUrgencyScore', () => {
    it('should return 0 for completed tasks', () => {
      const task = createMockTask({ status: TaskStatus.COMPLETED })
      const score = getTaskUrgencyScore(task)
      expect(score).toBe(0)
    })

    it('should return high score for active window tasks', () => {
      const now = new Date()
      const task = createMockTask({
        type: TaskType.TIME,
        start_datetime: new Date(now.getTime() - 30 * 60 * 1000).toISOString(),
        due_datetime: new Date(now.getTime() + 30 * 60 * 1000).toISOString()
      })

      const score = getTaskUrgencyScore(task, now)
      expect(score).toBe(1000)
    })

    it('should return high score for overdue tasks', () => {
      const now = new Date()
      const task = createMockTask({
        type: TaskType.TIME,
        due_datetime: new Date(now.getTime() - 60 * 60 * 1000).toISOString()
      })

      const score = getTaskUrgencyScore(task, now)
      expect(score).toBeGreaterThan(800)
    })

    it('should return correct scores for priority tasks', () => {
      const highTask = createMockTask({ type: TaskType.PRIORITY, priority: Priority.HIGH })
      const mediumTask = createMockTask({ type: TaskType.PRIORITY, priority: Priority.MEDIUM })
      const lowTask = createMockTask({ type: TaskType.PRIORITY, priority: Priority.LOW })

      expect(getTaskUrgencyScore(highTask)).toBe(100)
      expect(getTaskUrgencyScore(mediumTask)).toBe(50)
      expect(getTaskUrgencyScore(lowTask)).toBe(25)
    })
  })

  describe('getCurrentTasksForProjects', () => {
    it('should return current tasks for multiple projects', () => {
      const projects = [
        createMockProject({ id: 'project-1' }),
        createMockProject({ id: 'project-2' })
      ]

      const tasks = [
        createMockTask({
          id: 'task-1',
          project_id: 'project-1',
          type: TaskType.PRIORITY,
          priority: Priority.HIGH
        }),
        createMockTask({
          id: 'task-2',
          project_id: 'project-1',
          type: TaskType.PRIORITY,
          priority: Priority.LOW
        }),
        createMockTask({
          id: 'task-3',
          project_id: 'project-2',
          type: TaskType.PRIORITY,
          priority: Priority.MEDIUM
        })
      ]

      const currentTasks = getCurrentTasksForProjects(projects, tasks)
      
      expect(currentTasks.size).toBe(2)
      expect(currentTasks.get('project-1').id).toBe('task-1') // High priority
      expect(currentTasks.get('project-2').id).toBe('task-3') // Only task in project
    })
  })

  describe('getCurrentTasksSummary', () => {
    it('should provide comprehensive summary', () => {
      const now = new Date()
      const projects = [
        createMockProject({ id: 'project-1' }),
        createMockProject({ id: 'project-2' })
      ]

      const tasks = [
        createMockTask({
          id: 'active-task',
          project_id: 'project-1',
          type: TaskType.TIME,
          start_datetime: new Date(now.getTime() - 30 * 60 * 1000).toISOString(),
          due_datetime: new Date(now.getTime() + 30 * 60 * 1000).toISOString()
        }),
        createMockTask({
          id: 'priority-task',
          project_id: 'project-2',
          type: TaskType.PRIORITY,
          priority: Priority.HIGH
        })
      ]

      const summary = getCurrentTasksSummary(projects, tasks, now)
      
      expect(summary.totalCurrentTasks).toBe(2)
      expect(summary.activeWindowTasks).toBe(1)
      expect(summary.priorityTasks).toBe(1)
      expect(summary.currentTasksByProject.size).toBe(2)
    })
  })

  describe('edge cases and tie-breaking', () => {
    it('should handle multiple overlapping active windows deterministically', () => {
      const now = new Date()
      const tasks = [
        createMockTask({
          id: 'task-1',
          type: TaskType.TIME,
          start_datetime: new Date(now.getTime() - 60 * 60 * 1000).toISOString(),
          due_datetime: new Date(now.getTime() + 60 * 60 * 1000).toISOString()
        }),
        createMockTask({
          id: 'task-2',
          type: TaskType.TIME,
          start_datetime: new Date(now.getTime() - 30 * 60 * 1000).toISOString(),
          due_datetime: new Date(now.getTime() + 30 * 60 * 1000).toISOString() // Earlier due time
        })
      ]

      const result = getCurrentTask(tasks, now)
      expect(result.id).toBe('task-2') // Earlier due time wins
    })

    it('should handle mixed task types with complex timing', () => {
      const now = new Date()
      const tasks = [
        createMockTask({
          id: 'priority-high',
          type: TaskType.PRIORITY,
          priority: Priority.HIGH
        }),
        createMockTask({
          id: 'time-future',
          type: TaskType.TIME,
          due_datetime: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString() // 1 day from now
        }),
        createMockTask({
          id: 'time-soon',
          type: TaskType.TIME,
          due_datetime: new Date(now.getTime() + 1 * 60 * 60 * 1000).toISOString() // 1 hour from now
        })
      ]

      const result = getCurrentTask(tasks, now)
      expect(result.id).toBe('time-soon') // Nearest upcoming time task wins
    })
  })
})
