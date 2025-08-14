import { TaskType, Priority } from '../models/types.js'

// Priority order mapping for sorting
const PRIORITY_ORDER = {
  [Priority.HIGH]: 1,
  [Priority.MEDIUM]: 2,
  [Priority.LOW]: 3
}

/**
 * Sort tasks within a status according to the rules:
 * - Time tasks: Overdue tasks first (auto-bump), then by due date (earliest first)
 * - Priority tasks: High → Medium → Low, then manual drag order
 * - Mixed: Time tasks first (by due date), then priority tasks (by priority)
 */
export function sortTasksInStatus(tasks, currentTime = new Date()) {
  return [...tasks].sort((a, b) => {
    // Separate time-based and priority-based tasks
    const aIsTime = a.type === TaskType.TIME
    const bIsTime = b.type === TaskType.TIME
    
    // If both are the same type
    if (aIsTime === bIsTime) {
      if (aIsTime) {
        // Both are time-based: sort with overdue auto-bump logic
        return sortTimeBasedTasks(a, b, currentTime)
      } else {
        // Both are priority-based: sort by priority, then by creation date
        return sortByPriority(a, b)
      }
    }
    
    // Mixed types: time-based tasks come first
    return aIsTime ? -1 : 1
  })
}

/**
 * Sort time-based tasks with overdue auto-bump logic
 */
function sortTimeBasedTasks(a, b, currentTime = new Date()) {
  const aOverdue = a.shouldAutoBump && a.shouldAutoBump(currentTime)
  const bOverdue = b.shouldAutoBump && b.shouldAutoBump(currentTime)

  // Overdue tasks go to the top (auto-bump)
  if (aOverdue && !bOverdue) return -1
  if (!aOverdue && bOverdue) return 1

  // If both are overdue or both are not overdue, sort by due date
  return sortByDueDate(a, b)
}

/**
 * Sort time-based tasks by due date (earliest first)
 * Tasks without due dates go to the end
 */
function sortByDueDate(a, b) {
  if (!a.due_datetime && !b.due_datetime) {
    return new Date(a.created_at) - new Date(b.created_at)
  }
  
  if (!a.due_datetime) return 1
  if (!b.due_datetime) return -1
  
  const dateA = new Date(a.due_datetime)
  const dateB = new Date(b.due_datetime)
  
  // If dates are equal, sort by creation date
  if (dateA.getTime() === dateB.getTime()) {
    return new Date(a.created_at) - new Date(b.created_at)
  }
  
  return dateA - dateB
}

/**
 * Sort priority-based tasks by priority (High → Medium → Low)
 * Within same priority, sort by creation date (newest first for better UX)
 */
function sortByPriority(a, b) {
  const priorityA = PRIORITY_ORDER[a.priority] || 999
  const priorityB = PRIORITY_ORDER[b.priority] || 999
  
  if (priorityA !== priorityB) {
    return priorityA - priorityB
  }
  
  // Same priority: sort by creation date (newest first)
  return new Date(b.created_at) - new Date(a.created_at)
}

/**
 * Get priority display label
 */
export function getPriorityLabel(priority) {
  switch (priority) {
    case Priority.HIGH: return 'High'
    case Priority.MEDIUM: return 'Medium'
    case Priority.LOW: return 'Low'
    default: return priority
  }
}

/**
 * Get priority CSS class
 */
export function getPriorityClass(priority) {
  switch (priority) {
    case Priority.HIGH: return 'high'
    case Priority.MEDIUM: return 'medium'
    case Priority.LOW: return 'low'
    default: return 'unknown'
  }
}

/**
 * Check if a task should be surfaced to the top based on current time rules
 * This will be used in Sprint 4 for "Current Task Stack" surfacing
 */
export function shouldSurfaceTask(task) {
  if (task.type !== TaskType.TIME || !task.due_datetime) {
    return false
  }
  
  const now = new Date()
  const dueDate = new Date(task.due_datetime)
  
  // Surface if overdue
  if (now > dueDate) {
    return true
  }
  
  // Surface if due within next hour
  const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000)
  return dueDate <= oneHourFromNow
}
