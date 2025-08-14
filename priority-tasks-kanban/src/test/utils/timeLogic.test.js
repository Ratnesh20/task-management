import { describe, it, expect } from 'vitest'
import {
  calculateColorState,
  isTaskOverdue,
  isTaskApproachingDue,
  isTaskScheduled,
  getTaskStatusIndicator,
  shouldAutoBumpTask,
  shouldAutoRevertToTodo,
  getTimeRemaining,
  sortTimeBasedTasks,
  processOverdueTasks,
  SimulatedClock,
  COLOR_STATES,
  STATUS_INDICATORS,
  TIME_THRESHOLDS
} from '../../utils/timeLogic.js'
import { TaskType, TaskStatus } from '../../models/types.js'

describe('timeLogic', () => {
  const createMockTask = (overrides = {}) => ({
    id: 'task-1',
    type: TaskType.TIME,
    status: TaskStatus.TODO,
    due_datetime: null,
    created_at: new Date().toISOString(),
    ...overrides
  })

  describe('calculateColorState', () => {
    it('should return default for non-time tasks', () => {
      const task = createMockTask({ type: TaskType.PRIORITY })
      const result = calculateColorState(task)
      expect(result).toBe(COLOR_STATES.DEFAULT)
    })

    it('should return default for tasks without due date', () => {
      const task = createMockTask({ due_datetime: null })
      const result = calculateColorState(task)
      expect(result).toBe(COLOR_STATES.DEFAULT)
    })

    it('should return default for completed tasks', () => {
      const now = new Date()
      const task = createMockTask({
        status: TaskStatus.COMPLETED,
        due_datetime: new Date(now.getTime() - 60 * 60 * 1000).toISOString() // 1 hour ago
      })
      const result = calculateColorState(task, now)
      expect(result).toBe(COLOR_STATES.DEFAULT)
    })

    it('should return orange for tasks approaching due (within 30 minutes)', () => {
      const now = new Date()
      const task = createMockTask({
        due_datetime: new Date(now.getTime() + 15 * 60 * 1000).toISOString() // 15 minutes from now
      })
      const result = calculateColorState(task, now)
      expect(result).toBe(COLOR_STATES.ORANGE)
    })

    it('should return orange for tasks just overdue (less than 1 hour)', () => {
      const now = new Date()
      const task = createMockTask({
        due_datetime: new Date(now.getTime() - 30 * 60 * 1000).toISOString() // 30 minutes ago
      })
      const result = calculateColorState(task, now)
      expect(result).toBe(COLOR_STATES.ORANGE)
    })

    it('should return red for tasks critically overdue (1+ hours)', () => {
      const now = new Date()
      const task = createMockTask({
        due_datetime: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString() // 2 hours ago
      })
      const result = calculateColorState(task, now)
      expect(result).toBe(COLOR_STATES.RED)
    })

    it('should return default for tasks due in the future (more than 30 minutes)', () => {
      const now = new Date()
      const task = createMockTask({
        due_datetime: new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString() // 2 hours from now
      })
      const result = calculateColorState(task, now)
      expect(result).toBe(COLOR_STATES.DEFAULT)
    })
  })

  describe('isTaskOverdue', () => {
    it('should return false for non-time tasks', () => {
      const task = createMockTask({ type: TaskType.PRIORITY })
      expect(isTaskOverdue(task)).toBe(false)
    })

    it('should return false for tasks without due date', () => {
      const task = createMockTask({ due_datetime: null })
      expect(isTaskOverdue(task)).toBe(false)
    })

    it('should return false for completed tasks', () => {
      const now = new Date()
      const task = createMockTask({
        status: TaskStatus.COMPLETED,
        due_datetime: new Date(now.getTime() - 60 * 60 * 1000).toISOString()
      })
      expect(isTaskOverdue(task, now)).toBe(false)
    })

    it('should return true for overdue tasks', () => {
      const now = new Date()
      const task = createMockTask({
        due_datetime: new Date(now.getTime() - 60 * 60 * 1000).toISOString() // 1 hour ago
      })
      expect(isTaskOverdue(task, now)).toBe(true)
    })

    it('should return false for future tasks', () => {
      const now = new Date()
      const task = createMockTask({
        due_datetime: new Date(now.getTime() + 60 * 60 * 1000).toISOString() // 1 hour from now
      })
      expect(isTaskOverdue(task, now)).toBe(false)
    })
  })

  describe('isTaskApproachingDue', () => {
    it('should return true for tasks due within 30 minutes', () => {
      const now = new Date()
      const task = createMockTask({
        due_datetime: new Date(now.getTime() + 15 * 60 * 1000).toISOString() // 15 minutes from now
      })
      expect(isTaskApproachingDue(task, now)).toBe(true)
    })

    it('should return false for tasks due in more than 30 minutes', () => {
      const now = new Date()
      const task = createMockTask({
        due_datetime: new Date(now.getTime() + 45 * 60 * 1000).toISOString() // 45 minutes from now
      })
      expect(isTaskApproachingDue(task, now)).toBe(false)
    })

    it('should return false for overdue tasks', () => {
      const now = new Date()
      const task = createMockTask({
        due_datetime: new Date(now.getTime() - 15 * 60 * 1000).toISOString() // 15 minutes ago
      })
      expect(isTaskApproachingDue(task, now)).toBe(false)
    })
  })

  describe('shouldAutoBumpTask', () => {
    it('should return true for overdue non-completed tasks', () => {
      const now = new Date()
      const task = createMockTask({
        status: TaskStatus.TODO,
        due_datetime: new Date(now.getTime() - 60 * 60 * 1000).toISOString()
      })
      expect(shouldAutoBumpTask(task, now)).toBe(true)
    })

    it('should return false for overdue completed tasks', () => {
      const now = new Date()
      const task = createMockTask({
        status: TaskStatus.COMPLETED,
        due_datetime: new Date(now.getTime() - 60 * 60 * 1000).toISOString()
      })
      expect(shouldAutoBumpTask(task, now)).toBe(false)
    })

    it('should return false for non-overdue tasks', () => {
      const now = new Date()
      const task = createMockTask({
        status: TaskStatus.TODO,
        due_datetime: new Date(now.getTime() + 60 * 60 * 1000).toISOString()
      })
      expect(shouldAutoBumpTask(task, now)).toBe(false)
    })
  })

  describe('shouldAutoRevertToTodo', () => {
    it('should return true for overdue in-progress tasks', () => {
      const now = new Date()
      const task = createMockTask({
        status: TaskStatus.IN_PROGRESS,
        due_datetime: new Date(now.getTime() - 60 * 60 * 1000).toISOString()
      })
      expect(shouldAutoRevertToTodo(task, now)).toBe(true)
    })

    it('should return false for overdue todo tasks', () => {
      const now = new Date()
      const task = createMockTask({
        status: TaskStatus.TODO,
        due_datetime: new Date(now.getTime() - 60 * 60 * 1000).toISOString()
      })
      expect(shouldAutoRevertToTodo(task, now)).toBe(false)
    })

    it('should return false for overdue completed tasks', () => {
      const now = new Date()
      const task = createMockTask({
        status: TaskStatus.COMPLETED,
        due_datetime: new Date(now.getTime() - 60 * 60 * 1000).toISOString()
      })
      expect(shouldAutoRevertToTodo(task, now)).toBe(false)
    })
  })

  describe('getTimeRemaining', () => {
    it('should return null for non-time tasks', () => {
      const task = createMockTask({ type: TaskType.PRIORITY })
      expect(getTimeRemaining(task)).toBeNull()
    })

    it('should return correct time remaining for future tasks', () => {
      const now = new Date()
      const task = createMockTask({
        due_datetime: new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString() // 2 hours from now
      })
      const result = getTimeRemaining(task, now)
      
      expect(result.isOverdue).toBe(false)
      expect(result.timeString).toBe('2h 0m')
      expect(result.totalMinutes).toBe(120)
    })

    it('should return correct time overdue for past tasks', () => {
      const now = new Date()
      const task = createMockTask({
        due_datetime: new Date(now.getTime() - 90 * 60 * 1000).toISOString() // 1.5 hours ago
      })
      const result = getTimeRemaining(task, now)
      
      expect(result.isOverdue).toBe(true)
      expect(result.timeString).toBe('1h 30m')
      expect(result.totalMinutes).toBe(90)
    })
  })

  describe('sortTimeBasedTasks', () => {
    it('should sort overdue tasks to the top', () => {
      const now = new Date()
      const tasks = [
        createMockTask({
          id: 'task-1',
          due_datetime: new Date(now.getTime() + 60 * 60 * 1000).toISOString() // 1 hour from now
        }),
        createMockTask({
          id: 'task-2',
          due_datetime: new Date(now.getTime() - 60 * 60 * 1000).toISOString() // 1 hour ago (overdue)
        }),
        createMockTask({
          id: 'task-3',
          due_datetime: new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString() // 2 hours from now
        })
      ]

      const sorted = sortTimeBasedTasks(tasks, now)
      expect(sorted[0].id).toBe('task-2') // Overdue task first
    })

    it('should sort by due date when no tasks are overdue', () => {
      const now = new Date()
      const tasks = [
        createMockTask({
          id: 'task-1',
          due_datetime: new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString() // 2 hours from now
        }),
        createMockTask({
          id: 'task-2',
          due_datetime: new Date(now.getTime() + 1 * 60 * 60 * 1000).toISOString() // 1 hour from now
        }),
        createMockTask({
          id: 'task-3',
          due_datetime: new Date(now.getTime() + 3 * 60 * 60 * 1000).toISOString() // 3 hours from now
        })
      ]

      const sorted = sortTimeBasedTasks(tasks, now)
      expect(sorted[0].id).toBe('task-2') // Earliest due date
      expect(sorted[1].id).toBe('task-1')
      expect(sorted[2].id).toBe('task-3')
    })
  })

  describe('processOverdueTasks', () => {
    it('should auto-revert overdue in-progress tasks to todo', () => {
      const now = new Date()
      const tasks = [
        createMockTask({
          id: 'task-1',
          status: TaskStatus.IN_PROGRESS,
          due_datetime: new Date(now.getTime() - 60 * 60 * 1000).toISOString() // 1 hour ago
        }),
        createMockTask({
          id: 'task-2',
          status: TaskStatus.TODO,
          due_datetime: new Date(now.getTime() + 60 * 60 * 1000).toISOString() // 1 hour from now
        })
      ]

      const result = processOverdueTasks(tasks, now)
      
      expect(result.changes).toHaveLength(1)
      expect(result.changes[0].task.id).toBe('task-1')
      expect(result.changes[0].task.status).toBe(TaskStatus.TODO)
      expect(result.changes[0].change).toBe('auto_revert_to_todo')
    })

    it('should not change completed overdue tasks', () => {
      const now = new Date()
      const tasks = [
        createMockTask({
          id: 'task-1',
          status: TaskStatus.COMPLETED,
          due_datetime: new Date(now.getTime() - 60 * 60 * 1000).toISOString() // 1 hour ago
        })
      ]

      const result = processOverdueTasks(tasks, now)
      
      expect(result.changes).toHaveLength(0)
      expect(result.tasks[0].status).toBe(TaskStatus.COMPLETED)
    })
  })

  describe('SimulatedClock', () => {
    it('should initialize with current time', () => {
      const initialTime = new Date('2023-12-01T10:00:00Z')
      const clock = new SimulatedClock(initialTime)
      
      expect(clock.getCurrentTime().getTime()).toBe(initialTime.getTime())
    })

    it('should advance time correctly', () => {
      const initialTime = new Date('2023-12-01T10:00:00Z')
      const clock = new SimulatedClock(initialTime)
      
      clock.advanceMinutes(30)
      
      const expectedTime = new Date('2023-12-01T10:30:00Z')
      expect(clock.getCurrentTime().getTime()).toBe(expectedTime.getTime())
    })

    it('should notify listeners when time changes', () => {
      const clock = new SimulatedClock()
      let notificationCount = 0
      
      clock.onTimeChange(() => {
        notificationCount++
      })
      
      clock.advanceMinutes(30)
      clock.advanceHours(1)
      
      expect(notificationCount).toBe(2)
    })

    it('should allow setting specific time', () => {
      const clock = new SimulatedClock()
      const specificTime = new Date('2023-12-01T15:30:00Z')
      
      clock.setTime(specificTime)
      
      expect(clock.getCurrentTime().getTime()).toBe(specificTime.getTime())
    })
  })

  describe('TIME_THRESHOLDS', () => {
    it('should have correct threshold values', () => {
      expect(TIME_THRESHOLDS.APPROACHING_WARNING).toBe(30 * 60 * 1000) // 30 minutes
      expect(TIME_THRESHOLDS.OVERDUE_CRITICAL).toBe(60 * 60 * 1000)    // 1 hour
    })
  })
})
