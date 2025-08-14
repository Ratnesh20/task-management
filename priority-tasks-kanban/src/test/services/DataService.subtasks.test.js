import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { DataService } from '../../services/DataService.js'
import { Task } from '../../models/Task.js'
import { Subtask } from '../../models/Subtask.js'
import { TaskType, TaskStatus, Priority } from '../../models/types.js'

describe('DataService - Subtask Management', () => {
  let dataService
  let testTask

  beforeEach(() => {
    // Clear localStorage
    localStorage.clear()
    
    // Create fresh DataService instance
    dataService = new DataService()
    
    // Create a test project
    const project = dataService.createProject({
      title: 'Test Project',
      description: 'A test project'
    })
    
    // Create a test task
    testTask = dataService.createTask({
      project_id: project.id,
      title: 'Test Task',
      description: 'A test task',
      type: TaskType.PRIORITY,
      priority: Priority.HIGH
    })
  })

  afterEach(() => {
    localStorage.clear()
  })

  describe('addSubtask', () => {
    it('should add a subtask to a task', () => {
      const subtaskData = {
        title: 'Test Subtask',
        status: TaskStatus.TODO
      }

      const updatedTask = dataService.addSubtask(testTask.id, subtaskData)

      expect(updatedTask.subtasks).toHaveLength(1)
      expect(updatedTask.subtasks[0].title).toBe('Test Subtask')
      expect(updatedTask.subtasks[0].task_id).toBe(testTask.id)
      expect(updatedTask.subtasks[0].status).toBe(TaskStatus.TODO)
    })

    it('should throw error for non-existent task', () => {
      expect(() => {
        dataService.addSubtask('non-existent', { title: 'Test' })
      }).toThrow('Task with id non-existent not found')
    })

    it('should save to storage after adding subtask', () => {
      const subtaskData = {
        title: 'Test Subtask',
        status: TaskStatus.TODO
      }

      dataService.addSubtask(testTask.id, subtaskData)

      // Create new DataService instance to test persistence
      const newDataService = new DataService()
      const loadedTask = newDataService.getTask(testTask.id)
      
      expect(loadedTask.subtasks).toHaveLength(1)
      expect(loadedTask.subtasks[0].title).toBe('Test Subtask')
    })
  })

  describe('updateSubtask', () => {
    let subtaskId

    beforeEach(() => {
      const updatedTask = dataService.addSubtask(testTask.id, {
        title: 'Test Subtask',
        status: TaskStatus.TODO
      })
      subtaskId = updatedTask.subtasks[0].id
    })

    it('should update a subtask', () => {
      const updates = {
        title: 'Updated Subtask',
        status: TaskStatus.COMPLETED
      }

      const updatedTask = dataService.updateSubtask(testTask.id, subtaskId, updates)
      const subtask = updatedTask.subtasks[0]

      expect(subtask.title).toBe('Updated Subtask')
      expect(subtask.status).toBe(TaskStatus.COMPLETED)
    })

    it('should throw error for non-existent task', () => {
      expect(() => {
        dataService.updateSubtask('non-existent', subtaskId, { title: 'Test' })
      }).toThrow('Task with id non-existent not found')
    })

    it('should throw error for non-existent subtask', () => {
      expect(() => {
        dataService.updateSubtask(testTask.id, 'non-existent', { title: 'Test' })
      }).toThrow('Subtask with id non-existent not found')
    })

    it('should save to storage after updating subtask', () => {
      const updates = {
        title: 'Updated Subtask',
        status: TaskStatus.COMPLETED
      }

      dataService.updateSubtask(testTask.id, subtaskId, updates)

      // Create new DataService instance to test persistence
      const newDataService = new DataService()
      const loadedTask = newDataService.getTask(testTask.id)
      
      expect(loadedTask.subtasks[0].title).toBe('Updated Subtask')
      expect(loadedTask.subtasks[0].status).toBe(TaskStatus.COMPLETED)
    })
  })

  describe('removeSubtask', () => {
    let subtaskId

    beforeEach(() => {
      const updatedTask = dataService.addSubtask(testTask.id, {
        title: 'Test Subtask',
        status: TaskStatus.TODO
      })
      subtaskId = updatedTask.subtasks[0].id
    })

    it('should remove a subtask', () => {
      const updatedTask = dataService.removeSubtask(testTask.id, subtaskId)

      expect(updatedTask.subtasks).toHaveLength(0)
    })

    it('should throw error for non-existent task', () => {
      expect(() => {
        dataService.removeSubtask('non-existent', subtaskId)
      }).toThrow('Task with id non-existent not found')
    })

    it('should throw error for non-existent subtask', () => {
      expect(() => {
        dataService.removeSubtask(testTask.id, 'non-existent')
      }).toThrow('Subtask with id non-existent not found')
    })

    it('should save to storage after removing subtask', () => {
      dataService.removeSubtask(testTask.id, subtaskId)

      // Create new DataService instance to test persistence
      const newDataService = new DataService()
      const loadedTask = newDataService.getTask(testTask.id)
      
      expect(loadedTask.subtasks).toHaveLength(0)
    })
  })

  describe('getSubtask', () => {
    let subtaskId

    beforeEach(() => {
      const updatedTask = dataService.addSubtask(testTask.id, {
        title: 'Test Subtask',
        status: TaskStatus.TODO
      })
      subtaskId = updatedTask.subtasks[0].id
    })

    it('should get a specific subtask', () => {
      const subtask = dataService.getSubtask(testTask.id, subtaskId)

      expect(subtask.title).toBe('Test Subtask')
      expect(subtask.id).toBe(subtaskId)
    })

    it('should throw error for non-existent task', () => {
      expect(() => {
        dataService.getSubtask('non-existent', subtaskId)
      }).toThrow('Task with id non-existent not found')
    })

    it('should throw error for non-existent subtask', () => {
      expect(() => {
        dataService.getSubtask(testTask.id, 'non-existent')
      }).toThrow('Subtask with id non-existent not found')
    })
  })

  describe('getTaskSubtasks', () => {
    it('should get all subtasks for a task', () => {
      // Add multiple subtasks
      dataService.addSubtask(testTask.id, {
        title: 'Subtask 1',
        status: TaskStatus.TODO
      })
      dataService.addSubtask(testTask.id, {
        title: 'Subtask 2',
        status: TaskStatus.COMPLETED
      })

      const subtasks = dataService.getTaskSubtasks(testTask.id)

      expect(subtasks).toHaveLength(2)
      expect(subtasks[0].title).toBe('Subtask 1')
      expect(subtasks[1].title).toBe('Subtask 2')
    })

    it('should return empty array for task with no subtasks', () => {
      const subtasks = dataService.getTaskSubtasks(testTask.id)

      expect(subtasks).toHaveLength(0)
    })

    it('should throw error for non-existent task', () => {
      expect(() => {
        dataService.getTaskSubtasks('non-existent')
      }).toThrow('Task with id non-existent not found')
    })
  })

  describe('subtask progress tracking', () => {
    it('should track subtask completion progress', () => {
      // Add subtasks
      dataService.addSubtask(testTask.id, {
        title: 'Subtask 1',
        status: TaskStatus.TODO
      })
      dataService.addSubtask(testTask.id, {
        title: 'Subtask 2',
        status: TaskStatus.COMPLETED
      })
      dataService.addSubtask(testTask.id, {
        title: 'Subtask 3',
        status: TaskStatus.IN_PROGRESS
      })

      const task = dataService.getTask(testTask.id)

      expect(task.getTotalSubtasksCount()).toBe(3)
      expect(task.getCompletedSubtasksCount()).toBe(1)
      expect(task.areAllSubtasksCompleted()).toBe(false)
    })

    it('should detect when all subtasks are completed', () => {
      // Add completed subtasks
      dataService.addSubtask(testTask.id, {
        title: 'Subtask 1',
        status: TaskStatus.COMPLETED
      })
      dataService.addSubtask(testTask.id, {
        title: 'Subtask 2',
        status: TaskStatus.COMPLETED
      })

      const task = dataService.getTask(testTask.id)

      expect(task.areAllSubtasksCompleted()).toBe(true)
    })
  })

  describe('subtask with due dates', () => {
    it('should handle subtasks with due dates', () => {
      const dueDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      
      const updatedTask = dataService.addSubtask(testTask.id, {
        title: 'Timed Subtask',
        status: TaskStatus.TODO,
        due_datetime: dueDate
      })

      const subtask = updatedTask.subtasks[0]
      expect(subtask.due_datetime).toBe(dueDate)
    })

    it('should detect overdue subtasks', () => {
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
      
      const updatedTask = dataService.addSubtask(testTask.id, {
        title: 'Overdue Subtask',
        status: TaskStatus.TODO,
        due_datetime: pastDate
      })

      const subtask = updatedTask.subtasks[0]
      expect(subtask.isOverdue()).toBe(true)
    })
  })
})
