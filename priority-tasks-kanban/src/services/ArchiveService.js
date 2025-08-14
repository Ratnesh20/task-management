import { dataService } from './DataService.js'
import undoService from './UndoService.js'

class ArchiveService {
  constructor() {
    this.listeners = []
  }

  /**
   * Add a listener for archive service events
   * @param {Function} listener - Event listener function
   */
  addListener(listener) {
    this.listeners.push(listener)
  }

  /**
   * Remove a listener
   * @param {Function} listener - Event listener function to remove
   */
  removeListener(listener) {
    this.listeners = this.listeners.filter(l => l !== listener)
  }

  /**
   * Emit an event to all listeners
   * @param {string} type - Event type
   * @param {Object} data - Event data
   */
  emit(type, data) {
    this.listeners.forEach(listener => {
      try {
        listener({ type, data })
      } catch (error) {
        console.error('Error in archive service listener:', error)
      }
    })
  }

  /**
   * Archive a single task
   * @param {string} taskId - ID of task to archive
   * @param {string} reason - Reason for archiving
   * @returns {boolean} Success status
   */
  archiveTask(taskId, reason = 'Task archived') {
    try {
      const task = dataService.getTask(taskId)
      if (!task) {
        throw new Error('Task not found')
      }

      if (task.archived) {
        console.warn('Task is already archived:', taskId)
        return false
      }

      const archivedTask = {
        ...task,
        archived: true,
        archived_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }

      // Add history entry
      if (!archivedTask.history) {
        archivedTask.history = []
      }
      archivedTask.history.push({
        event_type: 'ARCHIVED',
        timestamp: new Date().toISOString(),
        details: reason
      })

      dataService.updateTask(taskId, archivedTask)

      this.emit('task_archived', {
        taskId,
        task: archivedTask,
        reason
      })

      return true
    } catch (error) {
      console.error('Error archiving task:', error)
      this.emit('archive_error', {
        taskId,
        error: error.message,
        operation: 'archive_task'
      })
      return false
    }
  }

  /**
   * Archive multiple tasks
   * @param {Array} taskIds - Array of task IDs to archive
   * @param {string} reason - Reason for archiving
   * @returns {Object} Result with success count and failed IDs
   */
  archiveTasks(taskIds, reason = 'Tasks archived') {
    const results = {
      success: 0,
      failed: [],
      archivedTasks: []
    }

    const tasksToArchive = []

    taskIds.forEach(taskId => {
      try {
        const task = dataService.getTask(taskId)
        if (!task) {
          results.failed.push({ taskId, error: 'Task not found' })
          return
        }

        if (task.archived) {
          results.failed.push({ taskId, error: 'Task already archived' })
          return
        }

        tasksToArchive.push(task)
      } catch (error) {
        results.failed.push({ taskId, error: error.message })
      }
    })

    // Archive all valid tasks
    tasksToArchive.forEach(task => {
      const archivedTask = {
        ...task,
        archived: true,
        archived_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }

      // Add history entry
      if (!archivedTask.history) {
        archivedTask.history = []
      }
      archivedTask.history.push({
        event_type: 'ARCHIVED',
        timestamp: new Date().toISOString(),
        details: reason
      })

      dataService.updateTask(task.id, archivedTask)
      results.success++
      results.archivedTasks.push(archivedTask)
    })

    // Create undo action for bulk archive
    if (results.success > 0) {
      undoService.createBulkUndo(
        results.archivedTasks,
        'archive',
        `${results.success} tasks archived`
      )
    }

    this.emit('tasks_archived', {
      count: results.success,
      tasks: results.archivedTasks,
      failed: results.failed,
      reason
    })

    return results
  }

  /**
   * Archive all completed tasks in a project
   * @param {string} projectId - ID of project
   * @returns {Object} Result with archived task count
   */
  archiveCompletedTasks(projectId) {
    try {
      const tasks = dataService.getTasksByProject(projectId)
      const completedTasks = tasks.filter(task => 
        task.status === 'Completed' && !task.archived && !task.deleted
      )

      if (completedTasks.length === 0) {
        return { success: 0, message: 'No completed tasks to archive' }
      }

      const result = this.archiveTasks(
        completedTasks.map(task => task.id),
        'Completed tasks archived via "Clear Completed"'
      )

      this.emit('completed_tasks_archived', {
        projectId,
        count: result.success,
        tasks: result.archivedTasks
      })

      return result
    } catch (error) {
      console.error('Error archiving completed tasks:', error)
      this.emit('archive_error', {
        projectId,
        error: error.message,
        operation: 'archive_completed'
      })
      return { success: 0, error: error.message }
    }
  }

  /**
   * Archive all completed tasks across all projects
   * @returns {Object} Result with archived task count by project
   */
  archiveAllCompletedTasks() {
    try {
      const projects = dataService.getAllProjects()
      const results = {
        totalArchived: 0,
        projectResults: {},
        archivedTasks: []
      }

      projects.forEach(project => {
        const result = this.archiveCompletedTasks(project.id)
        results.projectResults[project.id] = {
          projectName: project.name,
          count: result.success,
          failed: result.failed || []
        }
        results.totalArchived += result.success
        if (result.archivedTasks) {
          results.archivedTasks.push(...result.archivedTasks)
        }
      })

      this.emit('all_completed_archived', {
        totalCount: results.totalArchived,
        projectResults: results.projectResults
      })

      return results
    } catch (error) {
      console.error('Error archiving all completed tasks:', error)
      this.emit('archive_error', {
        error: error.message,
        operation: 'archive_all_completed'
      })
      return { totalArchived: 0, error: error.message }
    }
  }

  /**
   * Restore a task from archive
   * @param {string} taskId - ID of task to restore
   * @param {string} reason - Reason for restoring
   * @returns {boolean} Success status
   */
  restoreTask(taskId, reason = 'Task restored from archive') {
    try {
      const task = dataService.getTask(taskId)
      if (!task) {
        throw new Error('Task not found')
      }

      if (!task.archived) {
        console.warn('Task is not archived:', taskId)
        return false
      }

      const restoredTask = {
        ...task,
        archived: false,
        archived_at: null,
        updated_at: new Date().toISOString()
      }

      // Add history entry
      if (!restoredTask.history) {
        restoredTask.history = []
      }
      restoredTask.history.push({
        event_type: 'RESTORED',
        timestamp: new Date().toISOString(),
        details: reason
      })

      dataService.updateTask(taskId, restoredTask)

      this.emit('task_restored', {
        taskId,
        task: restoredTask,
        reason
      })

      return true
    } catch (error) {
      console.error('Error restoring task:', error)
      this.emit('restore_error', {
        taskId,
        error: error.message,
        operation: 'restore_task'
      })
      return false
    }
  }

  /**
   * Restore multiple tasks from archive
   * @param {Array} taskIds - Array of task IDs to restore
   * @param {string} reason - Reason for restoring
   * @returns {Object} Result with success count and failed IDs
   */
  restoreTasks(taskIds, reason = 'Tasks restored from archive') {
    const results = {
      success: 0,
      failed: [],
      restoredTasks: []
    }

    taskIds.forEach(taskId => {
      if (this.restoreTask(taskId, reason)) {
        results.success++
        const task = dataService.getTask(taskId)
        if (task) {
          results.restoredTasks.push(task)
        }
      } else {
        results.failed.push(taskId)
      }
    })

    this.emit('tasks_restored', {
      count: results.success,
      tasks: results.restoredTasks,
      failed: results.failed,
      reason
    })

    return results
  }

  /**
   * Get all archived tasks
   * @param {Object} options - Filter options
   * @returns {Array} Array of archived tasks
   */
  getArchivedTasks(options = {}) {
    const allTasks = dataService.getAllTasks()
    let archivedTasks = allTasks.filter(task => task.archived && !task.deleted)

    // Apply filters
    if (options.projectId) {
      archivedTasks = archivedTasks.filter(task => task.project_id === options.projectId)
    }

    if (options.dateFrom) {
      const fromDate = new Date(options.dateFrom)
      archivedTasks = archivedTasks.filter(task => 
        task.archived_at && new Date(task.archived_at) >= fromDate
      )
    }

    if (options.dateTo) {
      const toDate = new Date(options.dateTo)
      archivedTasks = archivedTasks.filter(task => 
        task.archived_at && new Date(task.archived_at) <= toDate
      )
    }

    if (options.search) {
      const searchTerm = options.search.toLowerCase()
      archivedTasks = archivedTasks.filter(task => 
        task.title.toLowerCase().includes(searchTerm) ||
        (task.description && task.description.toLowerCase().includes(searchTerm)) ||
        (task.tags && task.tags.some(tag => tag.toLowerCase().includes(searchTerm)))
      )
    }

    // Sort by archived date (newest first)
    archivedTasks.sort((a, b) => {
      const dateA = new Date(a.archived_at || a.updated_at)
      const dateB = new Date(b.archived_at || b.updated_at)
      return dateB - dateA
    })

    return archivedTasks
  }

  /**
   * Get total count of archived tasks
   * @returns {number} Total number of archived tasks
   */
  getArchivedTasksCount() {
    const archivedTasks = this.getArchivedTasks()
    return archivedTasks.length
  }

  /**
   * Get archived tasks count by project
   * @returns {Object} Object with project IDs as keys and counts as values
   */
  getArchivedTasksCountByProject() {
    const archivedTasks = this.getArchivedTasks()
    const counts = {}

    archivedTasks.forEach(task => {
      if (!counts[task.project_id]) {
        counts[task.project_id] = 0
      }
      counts[task.project_id]++
    })

    return counts
  }

  /**
   * Get archive statistics
   * @returns {Object} Statistics object
   */
  getArchiveStatistics() {
    const archivedTasks = this.getArchivedTasks()
    const projects = dataService.getAllProjects()
    
    const stats = {
      totalArchivedTasks: archivedTasks.length,
      archivedByProject: {},
      archivedThisWeek: 0,
      archivedThisMonth: 0,
      oldestArchived: null,
      newestArchived: null
    }

    const now = new Date()
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

    archivedTasks.forEach(task => {
      // Count by project
      const project = projects.find(p => p.id === task.project_id)
      const projectName = project ? project.name : 'Unknown Project'
      
      if (!stats.archivedByProject[projectName]) {
        stats.archivedByProject[projectName] = 0
      }
      stats.archivedByProject[projectName]++

      // Count by time period
      if (task.archived_at) {
        const archivedDate = new Date(task.archived_at)
        
        if (archivedDate >= weekAgo) {
          stats.archivedThisWeek++
        }
        
        if (archivedDate >= monthAgo) {
          stats.archivedThisMonth++
        }

        // Track oldest and newest
        if (!stats.oldestArchived || archivedDate < new Date(stats.oldestArchived)) {
          stats.oldestArchived = task.archived_at
        }
        
        if (!stats.newestArchived || archivedDate > new Date(stats.newestArchived)) {
          stats.newestArchived = task.archived_at
        }
      }
    })

    return stats
  }

  /**
   * Permanently delete archived tasks older than specified days
   * @param {number} daysOld - Number of days old
   * @param {boolean} confirm - Confirmation flag
   * @returns {Object} Result with deleted count
   */
  cleanupOldArchivedTasks(daysOld = 90, confirm = false) {
    if (!confirm) {
      throw new Error('Cleanup requires explicit confirmation')
    }

    try {
      const cutoffDate = new Date()
      cutoffDate.setDate(cutoffDate.getDate() - daysOld)

      const archivedTasks = this.getArchivedTasks()
      const tasksToDelete = archivedTasks.filter(task => {
        if (!task.archived_at) return false
        return new Date(task.archived_at) < cutoffDate
      })

      let deletedCount = 0
      tasksToDelete.forEach(task => {
        if (dataService.deleteTask(task.id)) {
          deletedCount++
        }
      })

      this.emit('archived_tasks_cleaned', {
        deletedCount,
        cutoffDate: cutoffDate.toISOString(),
        daysOld
      })

      return {
        success: true,
        deletedCount,
        cutoffDate: cutoffDate.toISOString()
      }
    } catch (error) {
      console.error('Error cleaning up archived tasks:', error)
      this.emit('cleanup_error', {
        error: error.message,
        operation: 'cleanup_archived'
      })
      return {
        success: false,
        error: error.message
      }
    }
  }
}

// Create singleton instance
const archiveService = new ArchiveService()

export default archiveService
