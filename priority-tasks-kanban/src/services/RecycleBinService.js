import { dataService } from './DataService.js'
import { Project } from '../models/Project.js'
import { Task } from '../models/Task.js'

/**
 * RecycleBinService - Manages soft deletion and recovery of projects and tasks
 */
class RecycleBinService {
  constructor() {
    this.storageKey = 'priority_tasks_recycle_bin'
  }

  /**
   * Get all items from recycle bin
   */
  getRecycleBinData() {
    try {
      const data = localStorage.getItem(this.storageKey)
      if (!data) {
        return { projects: [], tasks: [] }
      }
      return JSON.parse(data)
    } catch (error) {
      console.error('Error loading recycle bin data:', error)
      return { projects: [], tasks: [] }
    }
  }

  /**
   * Save recycle bin data to storage
   */
  saveRecycleBinData(data) {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(data))
    } catch (error) {
      console.error('Error saving recycle bin data:', error)
    }
  }

  /**
   * Soft delete a project and all its tasks
   */
  softDeleteProject(projectId, reason = 'Project deleted') {
    try {
      const project = dataService.getProject(projectId)
      if (!project) {
        throw new Error(`Project with id ${projectId} not found`)
      }

      const projectTasks = dataService.getTasksByProject(projectId)
      const recycleBinData = this.getRecycleBinData()

      // Create deletion record
      const deletionRecord = {
        id: `deletion_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'project_with_tasks',
        deleted_at: new Date().toISOString(),
        reason: reason,
        project: {
          ...project,
          original_id: project.id
        },
        tasks: projectTasks.map(task => ({
          ...task,
          original_id: task.id,
          original_project_id: task.project_id
        })),
        task_count: projectTasks.length
      }

      // Add to recycle bin
      recycleBinData.projects.push(deletionRecord)

      // Remove from active data
      dataService.projects.delete(projectId)
      projectTasks.forEach(task => {
        dataService.tasks.delete(task.id)
      })

      // Save changes
      this.saveRecycleBinData(recycleBinData)
      dataService.saveToStorage()

      return {
        success: true,
        deletionId: deletionRecord.id,
        projectName: project.name,
        taskCount: projectTasks.length
      }

    } catch (error) {
      console.error('Error soft deleting project:', error)
      throw error
    }
  }

  /**
   * Restore a project and all its tasks from recycle bin
   */
  restoreProject(deletionId) {
    try {
      const recycleBinData = this.getRecycleBinData()
      const deletionRecord = recycleBinData.projects.find(record => record.id === deletionId)

      if (!deletionRecord) {
        throw new Error('Deletion record not found')
      }

      // Generate new IDs to avoid conflicts
      const newProjectId = `project_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

      // Prepare project data for restoration
      const projectData = {
        ...deletionRecord.project,
        id: newProjectId,
        restored_at: new Date().toISOString(),
        restored_from_deletion: deletionRecord.id
      }
      delete projectData.original_id

      // Create proper Project instance
      const restoredProject = new Project(projectData)
      dataService.projects.set(newProjectId, restoredProject)

      // Restore tasks with new IDs
      const restoredTasks = []
      deletionRecord.tasks.forEach(taskData => {
        const newTaskId = `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

        // Prepare task data for restoration
        const restoredTaskData = {
          ...taskData,
          id: newTaskId,
          project_id: newProjectId,
          restored_at: new Date().toISOString(),
          restored_from_deletion: deletionRecord.id
        }
        delete restoredTaskData.original_id
        delete restoredTaskData.original_project_id

        // Create proper Task instance
        const restoredTask = new Task(restoredTaskData)
        dataService.tasks.set(newTaskId, restoredTask)
        restoredTasks.push(restoredTask)
      })

      // Remove from recycle bin
      recycleBinData.projects = recycleBinData.projects.filter(record => record.id !== deletionId)

      // Save changes
      this.saveRecycleBinData(recycleBinData)
      dataService.saveToStorage()

      return {
        success: true,
        newProjectId,
        projectName: restoredProject.name, // Use name getter
        taskCount: restoredTasks.length,
        restoredTasks
      }

    } catch (error) {
      console.error('Error restoring project:', error)
      throw error
    }
  }

  /**
   * Permanently delete an item from recycle bin
   */
  permanentlyDelete(deletionId) {
    try {
      const recycleBinData = this.getRecycleBinData()
      
      const originalProjectCount = recycleBinData.projects.length
      recycleBinData.projects = recycleBinData.projects.filter(record => record.id !== deletionId)
      
      const found = recycleBinData.projects.length < originalProjectCount

      if (!found) {
        throw new Error('Deletion record not found')
      }

      this.saveRecycleBinData(recycleBinData)

      return {
        success: true,
        deletionId
      }

    } catch (error) {
      console.error('Error permanently deleting item:', error)
      throw error
    }
  }

  /**
   * Get recycle bin statistics
   */
  getRecycleBinStats() {
    const data = this.getRecycleBinData()
    
    const totalProjects = data.projects.length
    const totalTasks = data.projects.reduce((sum, project) => sum + project.task_count, 0)
    
    return {
      totalProjects,
      totalTasks,
      totalItems: totalProjects,
      isEmpty: totalProjects === 0
    }
  }

  /**
   * Clear all items from recycle bin
   */
  clearRecycleBin() {
    try {
      const stats = this.getRecycleBinStats()
      
      this.saveRecycleBinData({ projects: [], tasks: [] })

      return {
        success: true,
        deletedProjects: stats.totalProjects,
        deletedTasks: stats.totalTasks
      }

    } catch (error) {
      console.error('Error clearing recycle bin:', error)
      throw error
    }
  }
}

// Create singleton instance
const recycleBinService = new RecycleBinService()

export default recycleBinService
