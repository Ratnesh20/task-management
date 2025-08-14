import { TaskType, TaskStatus } from '../models/types.js'

// Time threshold constants (in milliseconds)
export const TIME_THRESHOLDS = {
  APPROACHING_WARNING: 30 * 60 * 1000, // 30 minutes before due
  OVERDUE_CRITICAL: 60 * 60 * 1000,    // 1 hour after due
}

// Color states for time-based tasks
export const COLOR_STATES = {
  DEFAULT: 'default',
  ORANGE: 'orange',   // Approaching due or just overdue
  RED: 'red'          // Critically overdue
}

// Task status indicators
export const STATUS_INDICATORS = {
  SCHEDULED: 'scheduled',
  OVERDUE: 'overdue',
  APPROACHING: 'approaching'
}

/**
 * Calculate the color state for a time-based task
 */
export function calculateColorState(task, currentTime = new Date()) {
  if (!task || task.type !== TaskType.TIME || !task.due_datetime) {
    return COLOR_STATES.DEFAULT
  }

  // Completed tasks always show default color
  if (task.status === TaskStatus.COMPLETED) {
    return COLOR_STATES.DEFAULT
  }

  const now = currentTime.getTime()
  const dueTime = new Date(task.due_datetime).getTime()
  const timeDiff = dueTime - now

  // Task is overdue
  if (timeDiff < 0) {
    const overdueTime = Math.abs(timeDiff)
    
    // Red: 1 hour or more past due
    if (overdueTime >= TIME_THRESHOLDS.OVERDUE_CRITICAL) {
      return COLOR_STATES.RED
    }
    
    // Orange: just overdue (less than 1 hour)
    return COLOR_STATES.ORANGE
  }

  // Task is approaching due (within 30 minutes)
  if (timeDiff <= TIME_THRESHOLDS.APPROACHING_WARNING) {
    return COLOR_STATES.ORANGE
  }

  return COLOR_STATES.DEFAULT
}

/**
 * Check if a task is overdue
 */
export function isTaskOverdue(task, currentTime = new Date()) {
  if (!task || task.type !== TaskType.TIME || !task.due_datetime) {
    return false
  }

  // Completed tasks are never considered overdue
  if (task.status === TaskStatus.COMPLETED) {
    return false
  }

  const now = currentTime.getTime()
  const dueTime = new Date(task.due_datetime).getTime()
  
  return now > dueTime
}

/**
 * Check if a task is approaching its due time (within 30 minutes)
 */
export function isTaskApproachingDue(task, currentTime = new Date()) {
  if (!task || task.type !== TaskType.TIME || !task.due_datetime) {
    return false
  }

  // Completed tasks are not approaching
  if (task.status === TaskStatus.COMPLETED) {
    return false
  }

  const now = currentTime.getTime()
  const dueTime = new Date(task.due_datetime).getTime()
  const timeDiff = dueTime - now

  // Must be in the future and within 30 minutes
  return timeDiff > 0 && timeDiff <= TIME_THRESHOLDS.APPROACHING_WARNING
}

/**
 * Check if a task is scheduled (has a future due date)
 */
export function isTaskScheduled(task, currentTime = new Date()) {
  if (!task || task.type !== TaskType.TIME || !task.due_datetime) {
    return false
  }

  const now = currentTime.getTime()
  const dueTime = new Date(task.due_datetime).getTime()
  
  return dueTime > now && !isTaskApproachingDue(task, currentTime)
}

/**
 * Get the status indicator for a time-based task
 */
export function getTaskStatusIndicator(task, currentTime = new Date()) {
  if (!task || task.type !== TaskType.TIME) {
    return null
  }

  if (isTaskOverdue(task, currentTime)) {
    return STATUS_INDICATORS.OVERDUE
  }

  if (isTaskApproachingDue(task, currentTime)) {
    return STATUS_INDICATORS.APPROACHING
  }

  if (isTaskScheduled(task, currentTime)) {
    return STATUS_INDICATORS.SCHEDULED
  }

  return null
}

/**
 * Check if a task should be auto-bumped to the top due to being overdue
 */
export function shouldAutoBumpTask(task, currentTime = new Date()) {
  return isTaskOverdue(task, currentTime) && task.status !== TaskStatus.COMPLETED
}

/**
 * Check if a task should have its status auto-reverted to "To Do" due to being overdue
 */
export function shouldAutoRevertToTodo(task, currentTime = new Date()) {
  return isTaskOverdue(task, currentTime) && 
         task.status !== TaskStatus.COMPLETED && 
         task.status !== TaskStatus.TODO
}

/**
 * Get time remaining until due date in a human-readable format
 */
export function getTimeRemaining(task, currentTime = new Date()) {
  if (!task || task.type !== TaskType.TIME || !task.due_datetime) {
    return null
  }

  const now = currentTime.getTime()
  const dueTime = new Date(task.due_datetime).getTime()
  const timeDiff = dueTime - now

  const isOverdue = timeDiff < 0
  const absTimeDiff = Math.abs(timeDiff)

  const days = Math.floor(absTimeDiff / (24 * 60 * 60 * 1000))
  const hours = Math.floor((absTimeDiff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000))
  const minutes = Math.floor((absTimeDiff % (60 * 60 * 1000)) / (60 * 1000))

  let timeString = ''
  
  if (days > 0) {
    timeString = `${days}d ${hours}h`
  } else if (hours > 0) {
    timeString = `${hours}h ${minutes}m`
  } else {
    timeString = `${minutes}m`
  }

  return {
    isOverdue,
    timeString,
    totalMinutes: Math.floor(absTimeDiff / (60 * 1000))
  }
}

/**
 * Sort time-based tasks with overdue tasks at the top
 */
export function sortTimeBasedTasks(tasks, currentTime = new Date()) {
  return [...tasks].sort((a, b) => {
    const aOverdue = shouldAutoBumpTask(a, currentTime)
    const bOverdue = shouldAutoBumpTask(b, currentTime)

    // Overdue tasks go to the top
    if (aOverdue && !bOverdue) return -1
    if (!aOverdue && bOverdue) return 1

    // If both are overdue or both are not overdue, sort by due date
    if (!a.due_datetime && !b.due_datetime) {
      return new Date(a.created_at) - new Date(b.created_at)
    }
    
    if (!a.due_datetime) return 1
    if (!b.due_datetime) return -1
    
    const dateA = new Date(a.due_datetime)
    const dateB = new Date(b.due_datetime)
    
    return dateA - dateB
  })
}

/**
 * Process overdue tasks and apply auto-revert logic
 */
export function processOverdueTasks(tasks, currentTime = new Date()) {
  const updatedTasks = []
  const changedTasks = []

  for (const task of tasks) {
    if (shouldAutoRevertToTodo(task, currentTime)) {
      // Create updated task with reverted status
      const updatedTask = {
        ...task,
        status: TaskStatus.TODO,
        updated_at: currentTime.toISOString()
      }
      
      updatedTasks.push(updatedTask)
      changedTasks.push({
        task: updatedTask,
        change: 'auto_revert_to_todo',
        reason: 'overdue'
      })
    } else {
      updatedTasks.push(task)
    }
  }

  return {
    tasks: updatedTasks,
    changes: changedTasks
  }
}

/**
 * Create a simulated clock for testing time-based functionality
 */
export class SimulatedClock {
  constructor(initialTime = new Date()) {
    this.currentTime = new Date(initialTime)
    this.listeners = []
  }

  getCurrentTime() {
    return new Date(this.currentTime)
  }

  setTime(time) {
    this.currentTime = new Date(time)
    this.notifyListeners()
  }

  advanceTime(milliseconds) {
    this.currentTime = new Date(this.currentTime.getTime() + milliseconds)
    this.notifyListeners()
  }

  advanceMinutes(minutes) {
    this.advanceTime(minutes * 60 * 1000)
  }

  advanceHours(hours) {
    this.advanceTime(hours * 60 * 60 * 1000)
  }

  advanceDays(days) {
    this.advanceTime(days * 24 * 60 * 60 * 1000)
  }

  onTimeChange(callback) {
    this.listeners.push(callback)
  }

  removeListener(callback) {
    this.listeners = this.listeners.filter(listener => listener !== callback)
  }

  notifyListeners() {
    this.listeners.forEach(listener => listener(this.getCurrentTime()))
  }
}
