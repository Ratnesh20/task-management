import { Project } from '../models/Project.js'
import { Task } from '../models/Task.js'
import { History } from '../models/History.js'
import { recurrenceManager } from './RecurrenceManager.js'

// Local storage keys
const STORAGE_KEYS = {
  PROJECTS: 'priority_tasks_projects',
  TASKS: 'priority_tasks_tasks',
  SETTINGS: 'priority_tasks_settings',
  RECURRENCE_DATA: 'priority_tasks_recurrence_data'
}

export class DataService {
  constructor() {
    this.projects = new Map()
    this.tasks = new Map()
    this.settings = {
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
    }
    
    this.loadFromStorage()
  }

  // Load data from localStorage
  loadFromStorage() {
    try {
      // Load projects
      const projectsData = localStorage.getItem(STORAGE_KEYS.PROJECTS)
      if (projectsData) {
        const projects = JSON.parse(projectsData)
        projects.forEach(projectData => {
          const project = Project.fromJSON(projectData)
          this.projects.set(project.id, project)
        })
      }

      // Load tasks
      const tasksData = localStorage.getItem(STORAGE_KEYS.TASKS)
      if (tasksData) {
        const tasks = JSON.parse(tasksData)
        tasks.forEach(taskData => {
          const task = Task.fromJSON(taskData)
          this.tasks.set(task.id, task)
        })
      }

      // Load settings
      const settingsData = localStorage.getItem(STORAGE_KEYS.SETTINGS)
      if (settingsData) {
        this.settings = { ...this.settings, ...JSON.parse(settingsData) }
      }

      // Load recurrence data
      const recurrenceData = localStorage.getItem(STORAGE_KEYS.RECURRENCE_DATA)
      if (recurrenceData) {
        recurrenceManager.importData(JSON.parse(recurrenceData))
      }
    } catch (error) {
      console.error('Error loading data from storage:', error)
    }
  }

  // Save data to localStorage
  saveToStorage() {
    try {
      // Save projects
      const projectsArray = Array.from(this.projects.values()).map(p => p.toJSON())
      localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projectsArray))

      // Save tasks
      const tasksArray = Array.from(this.tasks.values()).map(t => t.toJSON())
      localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasksArray))

      // Save settings
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings))

      // Save recurrence data
      const recurrenceData = recurrenceManager.exportData()
      localStorage.setItem(STORAGE_KEYS.RECURRENCE_DATA, JSON.stringify(recurrenceData))
    } catch (error) {
      console.error('Error saving data to storage:', error)
      throw error
    }
  }

  // Project CRUD operations
  createProject(projectData) {
    const validation = Project.validate(projectData)
    if (!validation.isValid) {
      throw new Error(`Invalid project data: ${validation.errors.join(', ')}`)
    }

    const project = new Project(projectData)
    this.projects.set(project.id, project)
    this.saveToStorage()
    return project
  }

  getProject(id) {
    return this.projects.get(id) || null
  }

  getAllProjects() {
    return Array.from(this.projects.values()).sort((a, b) => a.order - b.order)
  }

  updateProject(id, updates) {
    const project = this.projects.get(id)
    if (!project) {
      throw new Error(`Project with id ${id} not found`)
    }

    const validation = Project.validate({ ...project.toJSON(), ...updates })
    if (!validation.isValid) {
      throw new Error(`Invalid project data: ${validation.errors.join(', ')}`)
    }

    project.update(updates)
    this.saveToStorage()
    return project
  }

  deleteProject(id) {
    const project = this.projects.get(id)
    if (!project) {
      throw new Error(`Project with id ${id} not found`)
    }

    // Check if project has tasks
    const projectTasks = this.getTasksByProject(id)
    if (projectTasks.length > 0) {
      throw new Error('Cannot delete project with existing tasks. Use soft delete instead.')
    }

    this.projects.delete(id)
    this.saveToStorage()
    return true
  }

  /**
   * Soft delete a project (moved to RecycleBinService)
   * This method is deprecated - use RecycleBinService.softDeleteProject instead
   * @param {string} id - Project ID
   * @deprecated Use RecycleBinService.softDeleteProject instead
   */
  softDeleteProject(id) {
    console.warn('DataService.softDeleteProject is deprecated. Use RecycleBinService.softDeleteProject instead.')
    // Import here to avoid circular dependency
    const recycleBinService = require('./RecycleBinService.js').default
    return recycleBinService.softDeleteProject(id)
  }

  // Task CRUD operations
  createTask(taskData) {
    const validation = Task.validate(taskData)
    if (!validation.isValid) {
      throw new Error(`Invalid task data: ${validation.errors.join(', ')}`)
    }

    // Verify project exists
    if (!this.projects.has(taskData.project_id)) {
      throw new Error(`Project with id ${taskData.project_id} not found`)
    }

    const task = new Task(taskData)
    
    // Add creation history entry
    task.history.push(History.createTaskCreated(task.id))
    
    this.tasks.set(task.id, task)
    this.saveToStorage()
    return task
  }

  getTask(id) {
    return this.tasks.get(id) || null
  }

  getAllTasks() {
    return Array.from(this.tasks.values()).filter(task => !task.deleted)
  }

  // Get all tasks including recurring instances
  getAllTasksWithRecurring(currentDate = new Date()) {
    const baseTasks = this.getAllTasks()
    const recurringInstances = recurrenceManager.processRecurringTasks(currentDate)
    
    // Combine base tasks with recurring instances, avoiding duplicates
    const allTasks = [...baseTasks]
    
    for (const instance of recurringInstances) {
      // Only add if we don't already have this instance
      if (!allTasks.find(task => task.id === instance.id)) {
        allTasks.push(instance)
      }
    }
    
    return allTasks
  }

  getTasksByProject(projectId) {
    return Array.from(this.tasks.values()).filter(task => 
      task.project_id === projectId && !task.deleted
    )
  }

  getTasksByStatus(status) {
    return Array.from(this.tasks.values()).filter(task => 
      task.status === status && !task.deleted
    )
  }

  getArchivedTasks() {
    return Array.from(this.tasks.values()).filter(task => task.archived && !task.deleted)
  }

  getDeletedTasks() {
    return Array.from(this.tasks.values()).filter(task => task.deleted)
  }

  updateTask(id, updates) {
    const task = this.tasks.get(id)
    if (!task) {
      throw new Error(`Task with id ${id} not found`)
    }

    const validation = Task.validate({ ...task.toJSON(), ...updates })
    if (!validation.isValid) {
      throw new Error(`Invalid task data: ${validation.errors.join(', ')}`)
    }

    // Verify project exists if project_id is being updated
    if (updates.project_id && !this.projects.has(updates.project_id)) {
      throw new Error(`Project with id ${updates.project_id} not found`)
    }

    task.update(updates)
    this.saveToStorage()
    return task
  }

  deleteTask(id) {
    const task = this.tasks.get(id)
    if (!task) {
      throw new Error(`Task with id ${id} not found`)
    }

    task.delete()
    this.saveToStorage()
    return task
  }

  permanentlyDeleteTask(id) {
    const task = this.tasks.get(id)
    if (!task) {
      throw new Error(`Task with id ${id} not found`)
    }

    this.tasks.delete(id)
    this.saveToStorage()
    return true
  }

  archiveTask(id) {
    const task = this.tasks.get(id)
    if (!task) {
      throw new Error(`Task with id ${id} not found`)
    }

    task.archive()
    this.saveToStorage()
    return task
  }

  restoreTask(id) {
    const task = this.tasks.get(id)
    if (!task) {
      throw new Error(`Task with id ${id} not found`)
    }

    task.restore()
    this.saveToStorage()
    return task
  }

  // Subtask management methods
  addSubtask(taskId, subtaskData) {
    const task = this.tasks.get(taskId)
    if (!task) {
      throw new Error(`Task with id ${taskId} not found`)
    }

    const subtask = task.addSubtask(subtaskData)
    this.saveToStorage()
    return task
  }

  updateSubtask(taskId, subtaskId, updates) {
    const task = this.tasks.get(taskId)
    if (!task) {
      throw new Error(`Task with id ${taskId} not found`)
    }

    const subtask = task.updateSubtask(subtaskId, updates)
    if (!subtask) {
      throw new Error(`Subtask with id ${subtaskId} not found`)
    }

    this.saveToStorage()
    return task
  }

  removeSubtask(taskId, subtaskId) {
    const task = this.tasks.get(taskId)
    if (!task) {
      throw new Error(`Task with id ${taskId} not found`)
    }

    const success = task.removeSubtask(subtaskId)
    if (!success) {
      throw new Error(`Subtask with id ${subtaskId} not found`)
    }

    this.saveToStorage()
    return task
  }

  getSubtask(taskId, subtaskId) {
    const task = this.tasks.get(taskId)
    if (!task) {
      throw new Error(`Task with id ${taskId} not found`)
    }

    const subtask = task.subtasks.find(st => st.id === subtaskId)
    if (!subtask) {
      throw new Error(`Subtask with id ${subtaskId} not found`)
    }

    return subtask
  }

  getTaskSubtasks(taskId) {
    const task = this.tasks.get(taskId)
    if (!task) {
      throw new Error(`Task with id ${taskId} not found`)
    }

    return task.subtasks || []
  }

  // Bulk operations
  archiveCompletedTasks(projectId = null) {
    const tasks = projectId 
      ? this.getTasksByProject(projectId)
      : this.getAllTasks()
    
    const completedTasks = tasks.filter(task => task.isCompleted() && !task.archived)
    
    completedTasks.forEach(task => {
      task.archive()
    })
    
    if (completedTasks.length > 0) {
      this.saveToStorage()
    }
    
    return completedTasks
  }

  // Import/Export operations
  exportData() {
    const data = {
      version: '1.0.0',
      exported_at: new Date().toISOString(),
      timezone: this.settings.timezone,
      projects: Array.from(this.projects.values()).map(p => p.toJSON()),
      tasks: Array.from(this.tasks.values()).map(t => t.toJSON()),
      settings: this.settings
    }
    
    return JSON.stringify(data, null, 2)
  }

  importData(jsonData) {
    try {
      const data = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData
      
      if (!data.projects || !data.tasks) {
        throw new Error('Invalid import data: missing projects or tasks')
      }

      // Clear existing data
      this.projects.clear()
      this.tasks.clear()

      // Import projects
      data.projects.forEach(projectData => {
        try {
          const project = Project.fromJSON(projectData)
          this.projects.set(project.id, project)
        } catch (error) {
          console.warn('Skipping invalid project:', error.message)
        }
      })

      // Import tasks
      data.tasks.forEach(taskData => {
        try {
          const task = Task.fromJSON(taskData)
          this.tasks.set(task.id, task)
        } catch (error) {
          console.warn('Skipping invalid task:', error.message)
        }
      })

      // Import settings
      if (data.settings) {
        this.settings = { ...this.settings, ...data.settings }
      }

      this.saveToStorage()
      
      return {
        success: true,
        imported: {
          projects: this.projects.size,
          tasks: this.tasks.size
        }
      }
    } catch (error) {
      throw new Error(`Import failed: ${error.message}`)
    }
  }

  // Clear all data
  clearAllData() {
    this.projects.clear()
    this.tasks.clear()
    localStorage.removeItem(STORAGE_KEYS.PROJECTS)
    localStorage.removeItem(STORAGE_KEYS.TASKS)
    localStorage.removeItem(STORAGE_KEYS.SETTINGS)
  }

  // Get statistics
  getStatistics() {
    const allTasks = this.getAllTasks()
    const archivedTasks = this.getArchivedTasks()
    
    return {
      projects: this.projects.size,
      tasks: {
        total: allTasks.length,
        todo: allTasks.filter(t => t.status === 'To Do').length,
        inProgress: allTasks.filter(t => t.status === 'In Progress').length,
        completed: allTasks.filter(t => t.status === 'Completed').length,
        archived: archivedTasks.length,
        overdue: allTasks.filter(t => t.isOverdue()).length
      },
      taskTypes: {
        time: allTasks.filter(t => t.isTimeBased()).length,
        priority: allTasks.filter(t => t.isPriorityBased()).length
      }
    }
  }
}

// Singleton instance
export const dataService = new DataService()
