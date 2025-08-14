import { describe, it, expect, beforeEach, vi } from 'vitest'
import { DataService } from '../../services/DataService.js'
import { TaskType, TaskStatus, Priority } from '../../models/types.js'

describe('DataService', () => {
  let dataService

  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear()
    dataService = new DataService()
  })

  describe('Project CRUD operations', () => {
    it('should create a project', () => {
      const projectData = {
        title: 'Test Project',
        description: 'A test project',
        order: 1
      }
      
      const project = dataService.createProject(projectData)
      
      expect(project.title).toBe('Test Project')
      expect(project.description).toBe('A test project')
      expect(project.order).toBe(1)
      expect(project.id).toBeDefined()
    })

    it('should get a project by id', () => {
      const project = dataService.createProject({ title: 'Test Project' })
      const retrieved = dataService.getProject(project.id)
      
      expect(retrieved).toBe(project)
    })

    it('should get all projects sorted by order', () => {
      const project1 = dataService.createProject({ title: 'Project 1', order: 2 })
      const project2 = dataService.createProject({ title: 'Project 2', order: 1 })
      const project3 = dataService.createProject({ title: 'Project 3', order: 3 })
      
      const allProjects = dataService.getAllProjects()
      
      expect(allProjects).toHaveLength(3)
      expect(allProjects[0]).toBe(project2) // order 1
      expect(allProjects[1]).toBe(project1) // order 2
      expect(allProjects[2]).toBe(project3) // order 3
    })

    it('should update a project', () => {
      const project = dataService.createProject({ title: 'Original Title' })
      const updated = dataService.updateProject(project.id, { title: 'Updated Title' })
      
      expect(updated.title).toBe('Updated Title')
      expect(updated.id).toBe(project.id)
    })

    it('should delete a project without tasks', () => {
      const project = dataService.createProject({ title: 'Test Project' })
      const result = dataService.deleteProject(project.id)
      
      expect(result).toBe(true)
      expect(dataService.getProject(project.id)).toBeNull()
    })

    it('should not delete a project with tasks', () => {
      const project = dataService.createProject({ title: 'Test Project' })
      dataService.createTask({
        project_id: project.id,
        title: 'Test Task'
      })
      
      expect(() => dataService.deleteProject(project.id)).toThrow('Cannot delete project with existing tasks')
    })

    it('should throw error for invalid project data', () => {
      expect(() => dataService.createProject({ title: '' })).toThrow('Invalid project data')
    })
  })

  describe('Task CRUD operations', () => {
    let project

    beforeEach(() => {
      project = dataService.createProject({ title: 'Test Project' })
    })

    it('should create a task', () => {
      const taskData = {
        project_id: project.id,
        title: 'Test Task',
        description: 'A test task',
        type: TaskType.PRIORITY,
        priority: Priority.HIGH,
        tags: ['test']
      }
      
      const task = dataService.createTask(taskData)
      
      expect(task.title).toBe('Test Task')
      expect(task.project_id).toBe(project.id)
      expect(task.type).toBe(TaskType.PRIORITY)
      expect(task.priority).toBe(Priority.HIGH)
      expect(task.history).toHaveLength(1) // Creation history entry
    })

    it('should get a task by id', () => {
      const task = dataService.createTask({
        project_id: project.id,
        title: 'Test Task'
      })
      
      const retrieved = dataService.getTask(task.id)
      expect(retrieved).toBe(task)
    })

    it('should get all tasks (excluding deleted)', () => {
      const task1 = dataService.createTask({ project_id: project.id, title: 'Task 1' })
      const task2 = dataService.createTask({ project_id: project.id, title: 'Task 2' })
      const task3 = dataService.createTask({ project_id: project.id, title: 'Task 3' })
      
      // Delete one task
      dataService.deleteTask(task2.id)
      
      const allTasks = dataService.getAllTasks()
      expect(allTasks).toHaveLength(2)
      expect(allTasks).toContain(task1)
      expect(allTasks).toContain(task3)
      expect(allTasks).not.toContain(task2)
    })

    it('should get tasks by project', () => {
      const project2 = dataService.createProject({ title: 'Project 2' })
      
      const task1 = dataService.createTask({ project_id: project.id, title: 'Task 1' })
      const task2 = dataService.createTask({ project_id: project2.id, title: 'Task 2' })
      
      const project1Tasks = dataService.getTasksByProject(project.id)
      const project2Tasks = dataService.getTasksByProject(project2.id)
      
      expect(project1Tasks).toHaveLength(1)
      expect(project1Tasks).toContain(task1)
      expect(project2Tasks).toHaveLength(1)
      expect(project2Tasks).toContain(task2)
    })

    it('should get tasks by status', () => {
      const task1 = dataService.createTask({ 
        project_id: project.id, 
        title: 'Task 1',
        status: TaskStatus.TODO 
      })
      const task2 = dataService.createTask({ 
        project_id: project.id, 
        title: 'Task 2',
        status: TaskStatus.IN_PROGRESS 
      })
      
      const todoTasks = dataService.getTasksByStatus(TaskStatus.TODO)
      const inProgressTasks = dataService.getTasksByStatus(TaskStatus.IN_PROGRESS)
      
      expect(todoTasks).toContain(task1)
      expect(inProgressTasks).toContain(task2)
    })

    it('should update a task', () => {
      const task = dataService.createTask({
        project_id: project.id,
        title: 'Original Title'
      })
      
      const updated = dataService.updateTask(task.id, {
        title: 'Updated Title',
        status: TaskStatus.IN_PROGRESS
      })
      
      expect(updated.title).toBe('Updated Title')
      expect(updated.status).toBe(TaskStatus.IN_PROGRESS)
      expect(updated.history.length).toBeGreaterThan(1) // Should have status change history
    })

    it('should archive and restore tasks', () => {
      const task = dataService.createTask({
        project_id: project.id,
        title: 'Test Task'
      })
      
      // Archive task
      const archived = dataService.archiveTask(task.id)
      expect(archived.archived).toBe(true)
      
      const archivedTasks = dataService.getArchivedTasks()
      expect(archivedTasks).toContain(archived)
      
      // Restore task
      const restored = dataService.restoreTask(task.id)
      expect(restored.archived).toBe(false)
    })

    it('should soft delete tasks', () => {
      const task = dataService.createTask({
        project_id: project.id,
        title: 'Test Task'
      })
      
      const deleted = dataService.deleteTask(task.id)
      expect(deleted.deleted).toBe(true)
      
      const deletedTasks = dataService.getDeletedTasks()
      expect(deletedTasks).toContain(deleted)
      
      // Should not appear in regular task lists
      const allTasks = dataService.getAllTasks()
      expect(allTasks).not.toContain(deleted)
    })

    it('should permanently delete tasks', () => {
      const task = dataService.createTask({
        project_id: project.id,
        title: 'Test Task'
      })
      
      const result = dataService.permanentlyDeleteTask(task.id)
      expect(result).toBe(true)
      expect(dataService.getTask(task.id)).toBeNull()
    })

    it('should archive completed tasks in bulk', () => {
      const task1 = dataService.createTask({
        project_id: project.id,
        title: 'Task 1',
        status: TaskStatus.COMPLETED
      })
      const task2 = dataService.createTask({
        project_id: project.id,
        title: 'Task 2',
        status: TaskStatus.TODO
      })
      const task3 = dataService.createTask({
        project_id: project.id,
        title: 'Task 3',
        status: TaskStatus.COMPLETED
      })
      
      const archivedTasks = dataService.archiveCompletedTasks()
      
      expect(archivedTasks).toHaveLength(2)
      expect(task1.archived).toBe(true)
      expect(task2.archived).toBe(false)
      expect(task3.archived).toBe(true)
    })

    it('should throw error for invalid task data', () => {
      expect(() => dataService.createTask({ title: '' })).toThrow('Invalid task data')
    })

    it('should throw error for non-existent project', () => {
      expect(() => dataService.createTask({
        project_id: 'non-existent',
        title: 'Test Task'
      })).toThrow('Project with id non-existent not found')
    })
  })

  describe('Import/Export operations', () => {
    let project, task

    beforeEach(() => {
      project = dataService.createProject({ title: 'Test Project' })
      task = dataService.createTask({
        project_id: project.id,
        title: 'Test Task',
        type: TaskType.TIME,
        due_datetime: '2023-12-25T10:00:00.000Z'
      })
    })

    it('should export data as JSON', () => {
      const exportedData = dataService.exportData()
      const data = JSON.parse(exportedData)
      
      expect(data.version).toBe('1.0.0')
      expect(data.exported_at).toBeDefined()
      expect(data.projects).toHaveLength(1)
      expect(data.tasks).toHaveLength(1)
      expect(data.projects[0].title).toBe('Test Project')
      expect(data.tasks[0].title).toBe('Test Task')
    })

    it('should import data from JSON', () => {
      const exportedData = dataService.exportData()
      
      // Clear current data
      dataService.clearAllData()
      expect(dataService.getAllProjects()).toHaveLength(0)
      expect(dataService.getAllTasks()).toHaveLength(0)
      
      // Import data
      const result = dataService.importData(exportedData)
      
      expect(result.success).toBe(true)
      expect(result.imported.projects).toBe(1)
      expect(result.imported.tasks).toBe(1)
      
      const importedProjects = dataService.getAllProjects()
      const importedTasks = dataService.getAllTasks()
      
      expect(importedProjects).toHaveLength(1)
      expect(importedTasks).toHaveLength(1)
      expect(importedProjects[0].title).toBe('Test Project')
      expect(importedTasks[0].title).toBe('Test Task')
    })

    it('should handle import errors gracefully', () => {
      expect(() => dataService.importData('invalid json')).toThrow('Import failed')
      expect(() => dataService.importData({})).toThrow('Invalid import data')
    })
  })

  describe('Statistics', () => {
    beforeEach(() => {
      const project = dataService.createProject({ title: 'Test Project' })
      
      dataService.createTask({
        project_id: project.id,
        title: 'Todo Task',
        status: TaskStatus.TODO,
        type: TaskType.PRIORITY
      })
      
      dataService.createTask({
        project_id: project.id,
        title: 'In Progress Task',
        status: TaskStatus.IN_PROGRESS,
        type: TaskType.TIME,
        due_datetime: new Date(Date.now() + 60 * 60 * 1000).toISOString()
      })
      
      const completedTask = dataService.createTask({
        project_id: project.id,
        title: 'Completed Task',
        status: TaskStatus.COMPLETED,
        type: TaskType.PRIORITY
      })
      
      dataService.archiveTask(completedTask.id)
      
      dataService.createTask({
        project_id: project.id,
        title: 'Overdue Task',
        type: TaskType.TIME,
        due_datetime: new Date(Date.now() - 60 * 60 * 1000).toISOString() // 1 hour ago
      })
    })

    it('should provide accurate statistics', () => {
      const stats = dataService.getStatistics()
      
      expect(stats.projects).toBe(1)
      expect(stats.tasks.total).toBe(4)
      expect(stats.tasks.todo).toBe(2) // Todo + Overdue (auto-reverted to Todo)
      expect(stats.tasks.inProgress).toBe(1)
      expect(stats.tasks.completed).toBe(1)
      expect(stats.tasks.archived).toBe(1)
      expect(stats.tasks.overdue).toBe(1)
      expect(stats.taskTypes.time).toBe(2)
      expect(stats.taskTypes.priority).toBe(2)
    })
  })

  describe('Persistence', () => {
    it('should save and load data from localStorage', () => {
      const project = dataService.createProject({ title: 'Persistent Project' })
      const task = dataService.createTask({
        project_id: project.id,
        title: 'Persistent Task'
      })
      
      // Create new service instance (simulates app restart)
      const newDataService = new DataService()
      
      const loadedProjects = newDataService.getAllProjects()
      const loadedTasks = newDataService.getAllTasks()
      
      expect(loadedProjects).toHaveLength(1)
      expect(loadedTasks).toHaveLength(1)
      expect(loadedProjects[0].title).toBe('Persistent Project')
      expect(loadedTasks[0].title).toBe('Persistent Task')
    })
  })
})
