import { describe, it, expect, beforeEach, vi } from 'vitest'
import { TimeManager } from '../../services/TimeManager.js'
import { TaskStatus, TaskType } from '../../models/types.js'

// Mock the dataService
vi.mock('../../services/DataService.js', () => ({
  dataService: {
    getAllTasks: vi.fn(),
    updateTask: vi.fn()
  }
}))

import { dataService } from '../../services/DataService.js'

describe('TimeManager', () => {
  let timeManager

  beforeEach(() => {
    timeManager = new TimeManager()
    vi.clearAllMocks()
  })

  const createMockTask = (overrides = {}) => ({
    id: 'task-1',
    type: TaskType.TIME,
    status: TaskStatus.TODO,
    due_datetime: null,
    created_at: new Date().toISOString(),
    shouldAutoBump: vi.fn(() => false),
    shouldAutoRevertToTodo: vi.fn(() => false),
    isOverdue: vi.fn(() => false),
    isApproachingDue: vi.fn(() => false),
    ...overrides
  })

  describe('processTimeBasedTasks', () => {
    it('should process overdue tasks and apply auto-revert logic', () => {
      const now = new Date()
      const mockTask = createMockTask({
        id: 'task-1',
        status: TaskStatus.IN_PROGRESS,
        shouldAutoRevertToTodo: vi.fn(() => true)
      })

      dataService.getAllTasks.mockReturnValue([mockTask])
      dataService.updateTask.mockResolvedValue()

      const changes = timeManager.processTimeBasedTasks(now)

      expect(dataService.updateTask).toHaveBeenCalledWith('task-1', {
        status: TaskStatus.TODO
      })
      expect(changes).toHaveLength(1)
    })

    it('should not process non-time tasks', () => {
      const mockTask = createMockTask({
        type: TaskType.PRIORITY
      })

      dataService.getAllTasks.mockReturnValue([mockTask])

      const changes = timeManager.processTimeBasedTasks()

      expect(dataService.updateTask).not.toHaveBeenCalled()
      expect(changes).toHaveLength(0)
    })

    it('should not process tasks without due dates', () => {
      const mockTask = createMockTask({
        due_datetime: null
      })

      dataService.getAllTasks.mockReturnValue([mockTask])

      const changes = timeManager.processTimeBasedTasks()

      expect(dataService.updateTask).not.toHaveBeenCalled()
      expect(changes).toHaveLength(0)
    })

    it('should handle update errors gracefully', () => {
      const mockTask = createMockTask({
        shouldAutoRevertToTodo: vi.fn(() => true)
      })

      dataService.getAllTasks.mockReturnValue([mockTask])
      dataService.updateTask.mockRejectedValue(new Error('Update failed'))

      // Should not throw
      expect(() => timeManager.processTimeBasedTasks()).not.toThrow()
    })
  })

  describe('getUrgentTasks', () => {
    it('should return overdue and approaching tasks', () => {
      const now = new Date()
      const overdueTask = createMockTask({
        id: 'overdue-task',
        isOverdue: vi.fn(() => true),
        isApproachingDue: vi.fn(() => false)
      })
      const approachingTask = createMockTask({
        id: 'approaching-task',
        isOverdue: vi.fn(() => false),
        isApproachingDue: vi.fn(() => true)
      })
      const normalTask = createMockTask({
        id: 'normal-task',
        isOverdue: vi.fn(() => false),
        isApproachingDue: vi.fn(() => false)
      })

      dataService.getAllTasks.mockReturnValue([overdueTask, approachingTask, normalTask])

      const urgentTasks = timeManager.getUrgentTasks(now)

      expect(urgentTasks).toHaveLength(2)
      expect(urgentTasks.map(t => t.id)).toEqual(['overdue-task', 'approaching-task'])
    })

    it('should exclude completed tasks', () => {
      const completedOverdueTask = createMockTask({
        status: TaskStatus.COMPLETED,
        isOverdue: vi.fn(() => true)
      })

      dataService.getAllTasks.mockReturnValue([completedOverdueTask])

      const urgentTasks = timeManager.getUrgentTasks()

      expect(urgentTasks).toHaveLength(0)
    })
  })

  describe('getOverdueTasksCount', () => {
    it('should return correct count of overdue tasks', () => {
      const overdueTask1 = createMockTask({
        id: 'task-1',
        isOverdue: vi.fn(() => true)
      })
      const overdueTask2 = createMockTask({
        id: 'task-2',
        isOverdue: vi.fn(() => true)
      })
      const normalTask = createMockTask({
        id: 'task-3',
        isOverdue: vi.fn(() => false)
      })

      dataService.getAllTasks.mockReturnValue([overdueTask1, overdueTask2, normalTask])

      const count = timeManager.getOverdueTasksCount()

      expect(count).toBe(2)
    })

    it('should exclude completed overdue tasks from count', () => {
      const completedOverdueTask = createMockTask({
        status: TaskStatus.COMPLETED,
        isOverdue: vi.fn(() => true)
      })

      dataService.getAllTasks.mockReturnValue([completedOverdueTask])

      const count = timeManager.getOverdueTasksCount()

      expect(count).toBe(0)
    })
  })

  describe('getApproachingTasks', () => {
    it('should return tasks approaching due time', () => {
      const approachingTask = createMockTask({
        id: 'approaching-task',
        isApproachingDue: vi.fn(() => true)
      })
      const normalTask = createMockTask({
        id: 'normal-task',
        isApproachingDue: vi.fn(() => false)
      })

      dataService.getAllTasks.mockReturnValue([approachingTask, normalTask])

      const approachingTasks = timeManager.getApproachingTasks()

      expect(approachingTasks).toHaveLength(1)
      expect(approachingTasks[0].id).toBe('approaching-task')
    })
  })

  describe('sortTasksWithOverdueFirst', () => {
    it('should sort overdue tasks to the top', () => {
      const now = new Date()
      const overdueTask = createMockTask({
        id: 'overdue-task',
        type: TaskType.TIME,
        shouldAutoBump: vi.fn(() => true),
        due_datetime: new Date(now.getTime() - 60 * 60 * 1000).toISOString()
      })
      const normalTask = createMockTask({
        id: 'normal-task',
        type: TaskType.TIME,
        shouldAutoBump: vi.fn(() => false),
        due_datetime: new Date(now.getTime() + 60 * 60 * 1000).toISOString()
      })

      const sorted = timeManager.sortTasksWithOverdueFirst([normalTask, overdueTask], now)

      expect(sorted[0].id).toBe('overdue-task')
      expect(sorted[1].id).toBe('normal-task')
    })

    it('should maintain order for non-time tasks', () => {
      const priorityTask1 = createMockTask({
        id: 'priority-1',
        type: TaskType.PRIORITY
      })
      const priorityTask2 = createMockTask({
        id: 'priority-2',
        type: TaskType.PRIORITY
      })

      const sorted = timeManager.sortTasksWithOverdueFirst([priorityTask1, priorityTask2])

      expect(sorted[0].id).toBe('priority-1')
      expect(sorted[1].id).toBe('priority-2')
    })
  })

  describe('listeners', () => {
    it('should add and notify listeners', () => {
      const listener = vi.fn()
      timeManager.addListener(listener)

      timeManager.notifyListeners({ type: 'test', data: 'test-data' })

      expect(listener).toHaveBeenCalledWith({ type: 'test', data: 'test-data' })
    })

    it('should remove listeners', () => {
      const listener = vi.fn()
      timeManager.addListener(listener)
      timeManager.removeListener(listener)

      timeManager.notifyListeners({ type: 'test' })

      expect(listener).not.toHaveBeenCalled()
    })

    it('should handle listener errors gracefully', () => {
      const errorListener = vi.fn(() => {
        throw new Error('Listener error')
      })
      const normalListener = vi.fn()

      timeManager.addListener(errorListener)
      timeManager.addListener(normalListener)

      // Should not throw and should still call other listeners
      expect(() => timeManager.notifyListeners({ type: 'test' })).not.toThrow()
      expect(normalListener).toHaveBeenCalled()
    })
  })

  describe('start and stop', () => {
    it('should start and stop automatic updates', () => {
      vi.useFakeTimers()

      timeManager.setUpdateFrequency(1000) // 1 second for testing
      timeManager.start()

      expect(timeManager.updateInterval).toBeDefined()

      timeManager.stop()

      expect(timeManager.updateInterval).toBeNull()

      vi.useRealTimers()
    })

    it('should process tasks immediately on start', () => {
      const spy = vi.spyOn(timeManager, 'processTimeBasedTasks')
      dataService.getAllTasks.mockReturnValue([])

      timeManager.start()

      expect(spy).toHaveBeenCalled()

      timeManager.stop()
    })
  })

  describe('forceUpdate', () => {
    it('should immediately process tasks', () => {
      const mockTask = createMockTask({
        shouldAutoRevertToTodo: vi.fn(() => true)
      })

      dataService.getAllTasks.mockReturnValue([mockTask])

      const changes = timeManager.forceUpdate()

      expect(changes).toHaveLength(1)
      expect(dataService.updateTask).toHaveBeenCalled()
    })
  })
})
