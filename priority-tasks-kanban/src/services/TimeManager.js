import { TaskStatus } from '../models/types.js'
import { dataService } from './DataService.js'

/**
 * TimeManager handles time-based task logic and automatic updates
 */
export class TimeManager {
  constructor() {
    this.updateInterval = null
    this.updateFrequency = 60000 // Check every minute
    this.listeners = []
  }

  /**
   * Start automatic time-based updates
   */
  start() {
    if (this.updateInterval) {
      this.stop()
    }

    this.updateInterval = setInterval(() => {
      this.processTimeBasedTasks()
    }, this.updateFrequency)

    // Process immediately on start
    this.processTimeBasedTasks()
  }

  /**
   * Stop automatic updates
   */
  stop() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval)
      this.updateInterval = null
    }
  }

  /**
   * Process all time-based tasks and apply overdue logic
   */
  processTimeBasedTasks(currentTime = new Date()) {
    const allTasks = dataService.getAllTasks()
    const changes = []

    for (const task of allTasks) {
      if (task.type !== 'time' || !task.due_datetime) {
        continue
      }

      const wasChanged = this.processTask(task, currentTime)
      if (wasChanged) {
        changes.push(task)
      }
    }

    // Notify listeners if any changes occurred
    if (changes.length > 0) {
      this.notifyListeners({
        type: 'tasks_updated',
        tasks: changes,
        timestamp: currentTime
      })
    }

    return changes
  }

  /**
   * Process a single task for overdue logic
   */
  processTask(task, currentTime = new Date()) {
    let hasChanged = false

    // Auto-revert overdue tasks to "To Do" status
    if (task.shouldAutoRevertToTodo(currentTime)) {
      try {
        dataService.updateTask(task.id, {
          status: TaskStatus.TODO
        })
        hasChanged = true
      } catch (error) {
        console.error('Error auto-reverting task to Todo:', error)
      }
    }

    return hasChanged
  }

  /**
   * Get tasks that need immediate attention (overdue or approaching due)
   */
  getUrgentTasks(currentTime = new Date()) {
    const allTasks = dataService.getAllTasks()
    
    return allTasks.filter(task => {
      if (task.type !== 'time' || !task.due_datetime || task.status === TaskStatus.COMPLETED) {
        return false
      }

      return task.isOverdue(currentTime) || task.isApproachingDue(currentTime)
    })
  }

  /**
   * Get overdue tasks count
   */
  getOverdueTasksCount(currentTime = new Date()) {
    const allTasks = dataService.getAllTasks()
    
    return allTasks.filter(task => {
      return task.type === 'time' && 
             task.due_datetime && 
             task.status !== TaskStatus.COMPLETED &&
             task.isOverdue(currentTime)
    }).length
  }

  /**
   * Get tasks approaching due (within 30 minutes)
   */
  getApproachingTasks(currentTime = new Date()) {
    const allTasks = dataService.getAllTasks()
    
    return allTasks.filter(task => {
      return task.type === 'time' && 
             task.due_datetime && 
             task.status !== TaskStatus.COMPLETED &&
             task.isApproachingDue(currentTime)
    })
  }

  /**
   * Sort tasks with overdue tasks at the top
   */
  sortTasksWithOverdueFirst(tasks, currentTime = new Date()) {
    return [...tasks].sort((a, b) => {
      // Only apply special sorting to time-based tasks
      if (a.type !== 'time' && b.type !== 'time') {
        return 0 // Keep original order for non-time tasks
      }

      const aOverdue = a.type === 'time' && a.shouldAutoBump(currentTime)
      const bOverdue = b.type === 'time' && b.shouldAutoBump(currentTime)

      // Overdue tasks go to the top
      if (aOverdue && !bOverdue) return -1
      if (!aOverdue && bOverdue) return 1

      // If both are time-based, sort by due date
      if (a.type === 'time' && b.type === 'time') {
        if (!a.due_datetime && !b.due_datetime) {
          return new Date(a.created_at) - new Date(b.created_at)
        }
        
        if (!a.due_datetime) return 1
        if (!b.due_datetime) return -1
        
        const dateA = new Date(a.due_datetime)
        const dateB = new Date(b.due_datetime)
        
        return dateA - dateB
      }

      return 0
    })
  }

  /**
   * Add listener for time-based updates
   */
  addListener(callback) {
    this.listeners.push(callback)
  }

  /**
   * Remove listener
   */
  removeListener(callback) {
    this.listeners = this.listeners.filter(listener => listener !== callback)
  }

  /**
   * Notify all listeners of changes
   */
  notifyListeners(event) {
    this.listeners.forEach(listener => {
      try {
        listener(event)
      } catch (error) {
        console.error('Error in time manager listener:', error)
      }
    })
  }

  /**
   * Set update frequency (for testing)
   */
  setUpdateFrequency(milliseconds) {
    this.updateFrequency = milliseconds
    
    if (this.updateInterval) {
      this.stop()
      this.start()
    }
  }

  /**
   * Force immediate processing (for testing)
   */
  forceUpdate(currentTime = new Date()) {
    return this.processTimeBasedTasks(currentTime)
  }
}

// Singleton instance
export const timeManager = new TimeManager()
