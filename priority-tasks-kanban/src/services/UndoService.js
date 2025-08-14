import { dataService } from './DataService.js'

class UndoService {
  constructor() {
    this.undoStack = []
    this.undoTimeouts = new Map()
    this.listeners = []
    this.UNDO_TIMEOUT = 10000 // 10 seconds
  }

  /**
   * Add a listener for undo service events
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
        console.error('Error in undo service listener:', error)
      }
    })
  }

  /**
   * Create an undo action for task deletion
   * @param {Object} task - Task that was deleted
   * @param {string} reason - Reason for deletion
   * @returns {string} Undo ID
   */
  createTaskDeleteUndo(task, reason = 'Task deleted') {
    const undoId = this.generateUndoId()
    const undoAction = {
      id: undoId,
      type: 'TASK_DELETE',
      timestamp: new Date().toISOString(),
      reason,
      data: {
        task: { ...task }, // Deep copy of task
        originalState: 'active'
      },
      executed: false
    }

    this.undoStack.push(undoAction)
    this.startUndoTimer(undoId)
    
    this.emit('undo_available', {
      undoId,
      message: `${reason}. Undo available for 10 seconds.`,
      type: 'task_delete'
    })

    return undoId
  }

  /**
   * Create an undo action for project deletion
   * @param {Object} project - Project that was deleted
   * @param {Array} tasks - Tasks that were in the project
   * @param {string} reason - Reason for deletion
   * @returns {string} Undo ID
   */
  createProjectDeleteUndo(project, tasks, reason = 'Project deleted') {
    const undoId = this.generateUndoId()
    const undoAction = {
      id: undoId,
      type: 'PROJECT_DELETE',
      timestamp: new Date().toISOString(),
      reason,
      data: {
        project: { ...project },
        tasks: tasks.map(task => ({ ...task })), // Deep copy of tasks
        originalState: 'active'
      },
      executed: false
    }

    this.undoStack.push(undoAction)
    this.startUndoTimer(undoId)
    
    this.emit('undo_available', {
      undoId,
      message: `${reason}. ${tasks.length} tasks also deleted. Undo available for 10 seconds.`,
      type: 'project_delete'
    })

    return undoId
  }

  /**
   * Create an undo action for bulk operations
   * @param {Array} items - Items that were affected
   * @param {string} operation - Type of operation
   * @param {string} reason - Reason for operation
   * @returns {string} Undo ID
   */
  createBulkUndo(items, operation, reason) {
    const undoId = this.generateUndoId()
    const undoAction = {
      id: undoId,
      type: 'BULK_OPERATION',
      operation,
      timestamp: new Date().toISOString(),
      reason,
      data: {
        items: items.map(item => ({ ...item })),
        originalStates: items.map(item => ({
          id: item.id,
          archived: item.archived || false,
          deleted: item.deleted || false
        }))
      },
      executed: false
    }

    this.undoStack.push(undoAction)
    this.startUndoTimer(undoId)
    
    this.emit('undo_available', {
      undoId,
      message: `${reason}. ${items.length} items affected. Undo available for 10 seconds.`,
      type: 'bulk_operation'
    })

    return undoId
  }

  /**
   * Execute an undo operation
   * @param {string} undoId - ID of the undo action
   * @returns {boolean} True if undo was successful
   */
  executeUndo(undoId) {
    const undoAction = this.undoStack.find(action => action.id === undoId)
    
    if (!undoAction) {
      console.warn('Undo action not found:', undoId)
      return false
    }

    if (undoAction.executed) {
      console.warn('Undo action already executed:', undoId)
      return false
    }

    try {
      let success = false
      
      switch (undoAction.type) {
        case 'TASK_DELETE':
          success = this.undoTaskDelete(undoAction)
          break
        case 'PROJECT_DELETE':
          success = this.undoProjectDelete(undoAction)
          break
        case 'BULK_OPERATION':
          success = this.undoBulkOperation(undoAction)
          break
        default:
          console.warn('Unknown undo action type:', undoAction.type)
          return false
      }

      if (success) {
        undoAction.executed = true
        this.clearUndoTimer(undoId)
        
        this.emit('undo_executed', {
          undoId,
          message: 'Action undone successfully',
          type: undoAction.type.toLowerCase()
        })
      }

      return success
    } catch (error) {
      console.error('Error executing undo:', error)
      this.emit('undo_error', {
        undoId,
        message: 'Failed to undo action',
        error: error.message
      })
      return false
    }
  }

  /**
   * Undo a task deletion
   * @param {Object} undoAction - Undo action data
   * @returns {boolean} Success status
   */
  undoTaskDelete(undoAction) {
    const { task } = undoAction.data
    
    // Restore the task by removing deleted flag
    const restoredTask = {
      ...task,
      deleted: false,
      updated_at: new Date().toISOString()
    }

    // Add history entry
    if (!restoredTask.history) {
      restoredTask.history = []
    }
    restoredTask.history.push({
      event_type: 'RESTORED',
      timestamp: new Date().toISOString(),
      details: 'Task restored from deletion'
    })

    dataService.updateTask(restoredTask.id, restoredTask)
    return true
  }

  /**
   * Undo a project deletion
   * @param {Object} undoAction - Undo action data
   * @returns {boolean} Success status
   */
  undoProjectDelete(undoAction) {
    const { project, tasks } = undoAction.data
    
    // Restore the project
    const restoredProject = {
      ...project,
      deleted: false,
      updated_at: new Date().toISOString()
    }

    dataService.updateProject(restoredProject.id, restoredProject)

    // Restore all tasks in the project
    tasks.forEach(task => {
      const restoredTask = {
        ...task,
        deleted: false,
        updated_at: new Date().toISOString()
      }

      if (!restoredTask.history) {
        restoredTask.history = []
      }
      restoredTask.history.push({
        event_type: 'RESTORED',
        timestamp: new Date().toISOString(),
        details: 'Task restored with project'
      })

      dataService.updateTask(restoredTask.id, restoredTask)
    })

    return true
  }

  /**
   * Undo a bulk operation
   * @param {Object} undoAction - Undo action data
   * @returns {boolean} Success status
   */
  undoBulkOperation(undoAction) {
    const { items, originalStates, operation } = undoAction.data
    
    items.forEach((item, index) => {
      const originalState = originalStates[index]
      const restoredItem = {
        ...item,
        archived: originalState.archived,
        deleted: originalState.deleted,
        updated_at: new Date().toISOString()
      }

      if (!restoredItem.history) {
        restoredItem.history = []
      }
      restoredItem.history.push({
        event_type: 'RESTORED',
        timestamp: new Date().toISOString(),
        details: `Bulk ${operation} operation undone`
      })

      if (item.project_id) {
        // It's a task
        dataService.updateTask(restoredItem.id, restoredItem)
      } else {
        // It's a project
        dataService.updateProject(restoredItem.id, restoredItem)
      }
    })

    return true
  }

  /**
   * Start the undo timer for an action
   * @param {string} undoId - Undo action ID
   */
  startUndoTimer(undoId) {
    const timeout = setTimeout(() => {
      this.expireUndo(undoId)
    }, this.UNDO_TIMEOUT)

    this.undoTimeouts.set(undoId, timeout)
  }

  /**
   * Clear the undo timer for an action
   * @param {string} undoId - Undo action ID
   */
  clearUndoTimer(undoId) {
    const timeout = this.undoTimeouts.get(undoId)
    if (timeout) {
      clearTimeout(timeout)
      this.undoTimeouts.delete(undoId)
    }
  }

  /**
   * Expire an undo action (make it permanent)
   * @param {string} undoId - Undo action ID
   */
  expireUndo(undoId) {
    const undoAction = this.undoStack.find(action => action.id === undoId)
    
    if (undoAction && !undoAction.executed) {
      undoAction.expired = true
      this.clearUndoTimer(undoId)
      
      this.emit('undo_expired', {
        undoId,
        message: 'Undo window expired. Action is now permanent.',
        type: undoAction.type.toLowerCase()
      })
    }
  }

  /**
   * Generate a unique undo ID
   * @returns {string} Unique ID
   */
  generateUndoId() {
    return `undo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * Get all available undo actions
   * @returns {Array} Array of available undo actions
   */
  getAvailableUndos() {
    return this.undoStack.filter(action => !action.executed && !action.expired)
  }

  /**
   * Clear expired undo actions from memory
   */
  cleanupExpiredUndos() {
    const now = new Date()
    this.undoStack = this.undoStack.filter(action => {
      if (action.expired || action.executed) {
        const actionTime = new Date(action.timestamp)
        const timeDiff = now - actionTime
        // Keep for 1 hour for debugging, then remove
        return timeDiff < 3600000
      }
      return true
    })
  }

  /**
   * Get undo statistics
   * @returns {Object} Statistics object
   */
  getStatistics() {
    const available = this.getAvailableUndos()
    const executed = this.undoStack.filter(action => action.executed)
    const expired = this.undoStack.filter(action => action.expired)

    return {
      total: this.undoStack.length,
      available: available.length,
      executed: executed.length,
      expired: expired.length,
      oldestAvailable: available.length > 0 
        ? available.reduce((oldest, action) => 
            new Date(action.timestamp) < new Date(oldest.timestamp) ? action : oldest
          ).timestamp
        : null
    }
  }
}

// Create singleton instance
const undoService = new UndoService()

// Cleanup expired undos every 5 minutes (only in browser environment)
if (typeof window !== 'undefined') {
  try {
    setInterval(() => {
      undoService.cleanupExpiredUndos()
    }, 300000)
  } catch (error) {
    console.warn('Could not start undo cleanup interval:', error)
  }
}

export default undoService
