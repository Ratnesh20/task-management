import { describe, it, expect } from 'vitest'
import { sortTasksInStatus, getPriorityLabel, getPriorityClass } from '../../utils/taskSorting.js'
import { TaskType, Priority } from '../../models/types.js'

describe('taskSorting', () => {
  const createMockTask = (overrides = {}) => ({
    id: 'task-1',
    type: TaskType.PRIORITY,
    priority: Priority.MEDIUM,
    due_datetime: null,
    created_at: new Date().toISOString(),
    ...overrides
  })

  describe('sortTasksInStatus', () => {
    it('should sort priority tasks by priority order (High → Medium → Low)', () => {
      const tasks = [
        createMockTask({ id: 'task-1', priority: Priority.LOW }),
        createMockTask({ id: 'task-2', priority: Priority.HIGH }),
        createMockTask({ id: 'task-3', priority: Priority.MEDIUM })
      ]

      const sorted = sortTasksInStatus(tasks)

      expect(sorted[0].priority).toBe(Priority.HIGH)
      expect(sorted[1].priority).toBe(Priority.MEDIUM)
      expect(sorted[2].priority).toBe(Priority.LOW)
    })

    it('should sort time-based tasks by due date (earliest first)', () => {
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
        }),
        createMockTask({
          id: 'task-3',
          type: TaskType.TIME,
          due_datetime: new Date(now.getTime() + 3 * 60 * 60 * 1000).toISOString() // 3 hours from now
        })
      ]

      const sorted = sortTasksInStatus(tasks)

      expect(sorted[0].id).toBe('task-2') // 1 hour from now
      expect(sorted[1].id).toBe('task-1') // 2 hours from now
      expect(sorted[2].id).toBe('task-3') // 3 hours from now
    })

    it('should prioritize time-based tasks over priority-based tasks', () => {
      const tasks = [
        createMockTask({ id: 'task-1', type: TaskType.PRIORITY, priority: Priority.HIGH }),
        createMockTask({
          id: 'task-2',
          type: TaskType.TIME,
          due_datetime: new Date(Date.now() + 60 * 60 * 1000).toISOString()
        }),
        createMockTask({ id: 'task-3', type: TaskType.PRIORITY, priority: Priority.LOW })
      ]

      const sorted = sortTasksInStatus(tasks)

      expect(sorted[0].type).toBe(TaskType.TIME)
      expect(sorted[1].type).toBe(TaskType.PRIORITY)
      expect(sorted[1].priority).toBe(Priority.HIGH)
      expect(sorted[2].type).toBe(TaskType.PRIORITY)
      expect(sorted[2].priority).toBe(Priority.LOW)
    })

    it('should sort tasks with same priority by creation date (newest first)', () => {
      const baseTime = new Date('2023-01-01T00:00:00Z')
      const tasks = [
        createMockTask({
          id: 'task-1',
          priority: Priority.HIGH,
          created_at: new Date(baseTime.getTime() + 1000).toISOString()
        }),
        createMockTask({
          id: 'task-2',
          priority: Priority.HIGH,
          created_at: new Date(baseTime.getTime() + 3000).toISOString()
        }),
        createMockTask({
          id: 'task-3',
          priority: Priority.HIGH,
          created_at: new Date(baseTime.getTime() + 2000).toISOString()
        })
      ]

      const sorted = sortTasksInStatus(tasks)

      expect(sorted[0].id).toBe('task-2') // newest
      expect(sorted[1].id).toBe('task-3') // middle
      expect(sorted[2].id).toBe('task-1') // oldest
    })

    it('should handle tasks without due dates', () => {
      const tasks = [
        createMockTask({
          id: 'task-1',
          type: TaskType.TIME,
          due_datetime: null
        }),
        createMockTask({
          id: 'task-2',
          type: TaskType.TIME,
          due_datetime: new Date(Date.now() + 60 * 60 * 1000).toISOString()
        })
      ]

      const sorted = sortTasksInStatus(tasks)

      expect(sorted[0].id).toBe('task-2') // has due date
      expect(sorted[1].id).toBe('task-1') // no due date
    })
  })

  describe('getPriorityLabel', () => {
    it('should return correct labels for priorities', () => {
      expect(getPriorityLabel(Priority.HIGH)).toBe('High')
      expect(getPriorityLabel(Priority.MEDIUM)).toBe('Medium')
      expect(getPriorityLabel(Priority.LOW)).toBe('Low')
      expect(getPriorityLabel('unknown')).toBe('unknown')
    })
  })

  describe('getPriorityClass', () => {
    it('should return correct CSS classes for priorities', () => {
      expect(getPriorityClass(Priority.HIGH)).toBe('high')
      expect(getPriorityClass(Priority.MEDIUM)).toBe('medium')
      expect(getPriorityClass(Priority.LOW)).toBe('low')
      expect(getPriorityClass('unknown')).toBe('unknown')
    })
  })
})
