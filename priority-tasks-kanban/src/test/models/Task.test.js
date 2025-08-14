import { describe, it, expect, beforeEach } from 'vitest'
import { Task } from '../../models/Task.js'
import { TaskType, TaskStatus, Priority } from '../../models/types.js'

describe('Task', () => {
  let task

  beforeEach(() => {
    task = new Task({
      project_id: 'project-1',
      title: 'Test Task',
      description: 'A test task',
      type: TaskType.PRIORITY,
      priority: Priority.HIGH,
      tags: ['test', 'important']
    })
  })

  describe('constructor', () => {
    it('should create a task with default values', () => {
      const defaultTask = new Task({ project_id: 'project-1' })
      
      expect(defaultTask.id).toBeDefined()
      expect(defaultTask.project_id).toBe('project-1')
      expect(defaultTask.type).toBe(TaskType.PRIORITY)
      expect(defaultTask.title).toBe('')
      expect(defaultTask.status).toBe(TaskStatus.TODO)
      expect(defaultTask.priority).toBe(Priority.MEDIUM)
      expect(defaultTask.tags).toEqual([])
      expect(defaultTask.subtasks).toEqual([])
      expect(defaultTask.archived).toBe(false)
      expect(defaultTask.deleted).toBe(false)
      expect(defaultTask.assignee).toBe('Me')
    })

    it('should create a task with provided values', () => {
      expect(task.project_id).toBe('project-1')
      expect(task.title).toBe('Test Task')
      expect(task.description).toBe('A test task')
      expect(task.type).toBe(TaskType.PRIORITY)
      expect(task.priority).toBe(Priority.HIGH)
      expect(task.tags).toEqual(['test', 'important'])
    })
  })

  describe('update', () => {
    it('should update task properties and track history', () => {
      const originalHistoryLength = task.history.length
      
      task.update({
        title: 'Updated Task',
        status: TaskStatus.IN_PROGRESS
      })
      
      expect(task.title).toBe('Updated Task')
      expect(task.status).toBe(TaskStatus.IN_PROGRESS)
      expect(task.history.length).toBe(originalHistoryLength + 1)
      expect(task.history[task.history.length - 1].event_type).toBe('status_change')
    })
  })

  describe('subtask management', () => {
    it('should add subtasks', () => {
      const subtask = task.addSubtask({
        title: 'Test Subtask',
        status: TaskStatus.TODO
      })
      
      expect(task.subtasks).toHaveLength(1)
      expect(subtask.title).toBe('Test Subtask')
      expect(subtask.task_id).toBe(task.id)
    })

    it('should remove subtasks', () => {
      const subtask = task.addSubtask({ title: 'Test Subtask' })
      const removed = task.removeSubtask(subtask.id)
      
      expect(removed).toBe(true)
      expect(task.subtasks).toHaveLength(0)
    })

    it('should update subtasks', () => {
      const subtask = task.addSubtask({ title: 'Test Subtask' })
      const updated = task.updateSubtask(subtask.id, { 
        title: 'Updated Subtask',
        status: TaskStatus.COMPLETED 
      })
      
      expect(updated.title).toBe('Updated Subtask')
      expect(updated.status).toBe(TaskStatus.COMPLETED)
    })

    it('should count completed subtasks', () => {
      task.addSubtask({ title: 'Subtask 1', status: TaskStatus.COMPLETED })
      task.addSubtask({ title: 'Subtask 2', status: TaskStatus.TODO })
      task.addSubtask({ title: 'Subtask 3', status: TaskStatus.COMPLETED })
      
      expect(task.getCompletedSubtasksCount()).toBe(2)
      expect(task.getTotalSubtasksCount()).toBe(3)
      expect(task.areAllSubtasksCompleted()).toBe(false)
    })
  })

  describe('time-based task behavior', () => {
    let timeTask

    beforeEach(() => {
      timeTask = new Task({
        project_id: 'project-1',
        title: 'Time Task',
        type: TaskType.TIME,
        due_datetime: new Date(Date.now() + 60 * 60 * 1000).toISOString() // 1 hour from now
      })
    })

    it('should identify time-based tasks', () => {
      expect(timeTask.isTimeBased()).toBe(true)
      expect(timeTask.isPriorityBased()).toBe(false)
      expect(task.isTimeBased()).toBe(false)
      expect(task.isPriorityBased()).toBe(true)
    })

    it('should detect overdue tasks', () => {
      const overdueTask = new Task({
        project_id: 'project-1',
        title: 'Overdue Task',
        type: TaskType.TIME,
        due_datetime: new Date(Date.now() - 60 * 60 * 1000).toISOString() // 1 hour ago
      })
      
      expect(overdueTask.isOverdue()).toBe(true)
      expect(timeTask.isOverdue()).toBe(false)
    })

    it('should detect approaching due tasks', () => {
      const approachingTask = new Task({
        project_id: 'project-1',
        title: 'Approaching Task',
        type: TaskType.TIME,
        due_datetime: new Date(Date.now() + 15 * 60 * 1000).toISOString() // 15 minutes from now
      })
      
      expect(approachingTask.isApproachingDue()).toBe(true)
      expect(timeTask.isApproachingDue()).toBe(false)
    })

    it('should return correct color states', () => {
      // Default task
      expect(timeTask.getColorState()).toBe('default')
      
      // Approaching due (orange)
      const approachingTask = new Task({
        project_id: 'project-1',
        type: TaskType.TIME,
        due_datetime: new Date(Date.now() + 15 * 60 * 1000).toISOString()
      })
      expect(approachingTask.getColorState()).toBe('orange')
      
      // Overdue (red after 1 hour)
      const overdueTask = new Task({
        project_id: 'project-1',
        type: TaskType.TIME,
        due_datetime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
      })
      expect(overdueTask.getColorState()).toBe('red')
    })
  })

  describe('archive and delete', () => {
    it('should archive tasks', () => {
      task.archive()
      
      expect(task.archived).toBe(true)
      expect(task.history.some(h => h.event_type === 'archived')).toBe(true)
    })

    it('should restore archived tasks', () => {
      task.archive()
      task.restore()
      
      expect(task.archived).toBe(false)
      expect(task.history.some(h => h.event_type === 'restored')).toBe(true)
    })

    it('should soft delete tasks', () => {
      task.delete()
      
      expect(task.deleted).toBe(true)
      expect(task.history.some(h => h.event_type === 'deleted')).toBe(true)
    })
  })

  describe('JSON serialization', () => {
    it('should convert to JSON', () => {
      const json = task.toJSON()
      
      expect(json.id).toBe(task.id)
      expect(json.title).toBe('Test Task')
      expect(json.type).toBe(TaskType.PRIORITY)
      expect(json.priority).toBe(Priority.HIGH)
      expect(json.tags).toEqual(['test', 'important'])
      expect(json.subtasks).toEqual([])
      expect(json.history).toEqual([])
    })

    it('should create from JSON', () => {
      const data = {
        id: 'test-id',
        project_id: 'project-1',
        title: 'JSON Task',
        type: TaskType.TIME,
        due_datetime: '2023-12-25T10:00:00.000Z'
      }
      
      const taskFromJSON = Task.fromJSON(data)
      
      expect(taskFromJSON.id).toBe('test-id')
      expect(taskFromJSON.title).toBe('JSON Task')
      expect(taskFromJSON.type).toBe(TaskType.TIME)
      expect(taskFromJSON.due_datetime).toBe('2023-12-25T10:00:00.000Z')
    })
  })

  describe('validation with defaults', () => {
    it('should validate successfully with minimal data', () => {
      const taskData = {
        project_id: 'project-1',
        title: 'Test Task'
      }
      
      const validation = Task.validate(taskData)
      expect(validation.isValid).toBe(true)
      expect(validation.errors).toHaveLength(0)
    })

    it('should validate successfully with explicit status', () => {
      const taskData = {
        project_id: 'project-1',
        title: 'Test Task',
        status: TaskStatus.TODO
      }
      
      const validation = Task.validate(taskData)
      expect(validation.isValid).toBe(true)
      expect(validation.errors).toHaveLength(0)
    })

    it('should validate successfully with explicit type and priority', () => {
      const taskData = {
        project_id: 'project-1',
        title: 'Test Task',
        type: TaskType.PRIORITY,
        priority: Priority.HIGH
      }
      
      const validation = Task.validate(taskData)
      expect(validation.isValid).toBe(true)
      expect(validation.errors).toHaveLength(0)
    })
  })
    it('should validate valid task data', () => {
      const validation = Task.validate({
        project_id: 'project-1',
        title: 'Valid Task',
        type: TaskType.PRIORITY,
        priority: Priority.HIGH,
        status: TaskStatus.TODO
      })
      
      expect(validation.isValid).toBe(true)
      expect(validation.errors).toHaveLength(0)
    })

    it('should reject invalid task data', () => {
      const validation = Task.validate({
        project_id: '',
        title: '',
        type: 'invalid',
        status: 'invalid'
      })
      
      expect(validation.isValid).toBe(false)
      expect(validation.errors.length).toBeGreaterThan(0)
    })
  })
})
