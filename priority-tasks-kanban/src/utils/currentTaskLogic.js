import { TaskType, TaskStatus } from '../models/types.js'

/**
 * Current Task Surfacing Logic
 * 
 * Surfacing order for time-based tasks:
 * 1. Active window task (if start <= now < end)
 * 2. Earliest overdue task
 * 3. Nearest upcoming task
 * 
 * Time-based tasks outrank priority-based tasks in surfacing
 * Within time-based tasks, earliest due time wins ties
 */

/**
 * Get the current actionable task for a project
 */
export function getCurrentTask(tasks, currentTime = new Date()) {
  if (!tasks || tasks.length === 0) {
    return null
  }

  // Filter out completed and archived tasks
  const activeTasks = tasks.filter(task => 
    task.status !== TaskStatus.COMPLETED && !task.archived && !task.deleted
  )

  if (activeTasks.length === 0) {
    return null
  }

  // Separate time-based and priority-based tasks
  const timeTasks = activeTasks.filter(task => task.type === TaskType.TIME && task.due_datetime)
  const priorityTasks = activeTasks.filter(task => task.type === TaskType.PRIORITY)

  // If we have time-based tasks, find the current one using surfacing rules
  if (timeTasks.length > 0) {
    const currentTimeTask = findCurrentTimeTask(timeTasks, currentTime)
    if (currentTimeTask) {
      return currentTimeTask
    }
  }

  // If no current time task, fall back to highest priority task
  if (priorityTasks.length > 0) {
    return findHighestPriorityTask(priorityTasks)
  }

  // If no priority tasks, return the first time task (if any)
  if (timeTasks.length > 0) {
    return timeTasks[0]
  }

  // Fallback to first active task
  return activeTasks[0]
}

/**
 * Find the current time-based task using surfacing rules
 */
function findCurrentTimeTask(timeTasks, currentTime) {
  const now = currentTime.getTime()

  // 1. Check for active window tasks (start <= now < end)
  const activeWindowTasks = timeTasks.filter(task => {
    if (!task.start_datetime || !task.due_datetime) {
      return false
    }
    const startTime = new Date(task.start_datetime).getTime()
    const endTime = new Date(task.due_datetime).getTime()
    return startTime <= now && now < endTime
  })

  if (activeWindowTasks.length > 0) {
    // If multiple active window tasks, return earliest due
    return activeWindowTasks.sort((a, b) => 
      new Date(a.due_datetime) - new Date(b.due_datetime)
    )[0]
  }

  // 2. Check for overdue tasks
  const overdueTasks = timeTasks.filter(task => {
    if (!task.due_datetime) return false
    const dueTime = new Date(task.due_datetime).getTime()
    return now > dueTime
  })

  if (overdueTasks.length > 0) {
    // Return earliest overdue (most urgent)
    return overdueTasks.sort((a, b) => 
      new Date(a.due_datetime) - new Date(b.due_datetime)
    )[0]
  }

  // 3. Check for upcoming tasks
  const upcomingTasks = timeTasks.filter(task => {
    if (!task.due_datetime) return false
    const dueTime = new Date(task.due_datetime).getTime()
    return now <= dueTime
  })

  if (upcomingTasks.length > 0) {
    // Return nearest upcoming
    return upcomingTasks.sort((a, b) => 
      new Date(a.due_datetime) - new Date(b.due_datetime)
    )[0]
  }

  return null
}

/**
 * Find the highest priority task from priority-based tasks
 */
function findHighestPriorityTask(priorityTasks) {
  const priorityOrder = { 'H': 1, 'M': 2, 'L': 3 }
  
  return priorityTasks.sort((a, b) => {
    const aPriority = priorityOrder[a.priority] || 999
    const bPriority = priorityOrder[b.priority] || 999
    
    if (aPriority !== bPriority) {
      return aPriority - bPriority
    }
    
    // Tie-breaker: newest first
    return new Date(b.created_at) - new Date(a.created_at)
  })[0]
}

/**
 * Check if a task should be surfaced as current
 */
export function isCurrentTask(task, allProjectTasks, currentTime = new Date()) {
  const currentTask = getCurrentTask(allProjectTasks, currentTime)
  return currentTask && currentTask.id === task.id
}

/**
 * Get current tasks for all projects
 */
export function getCurrentTasksForProjects(projects, allTasks, currentTime = new Date()) {
  const currentTasks = new Map()
  
  projects.forEach(project => {
    const projectTasks = allTasks.filter(task => task.project_id === project.id)
    const currentTask = getCurrentTask(projectTasks, currentTime)
    
    if (currentTask) {
      currentTasks.set(project.id, currentTask)
    }
  })
  
  return currentTasks
}

/**
 * Get surfacing reason for a task (for debugging/display)
 */
export function getSurfacingReason(task, allProjectTasks, currentTime = new Date()) {
  if (!isCurrentTask(task, allProjectTasks, currentTime)) {
    return null
  }

  if (task.type !== TaskType.TIME || !task.due_datetime) {
    return 'highest_priority'
  }

  const now = currentTime.getTime()
  const dueTime = new Date(task.due_datetime).getTime()

  // Check for active window
  if (task.start_datetime) {
    const startTime = new Date(task.start_datetime).getTime()
    if (startTime <= now && now < dueTime) {
      return 'active_window'
    }
  }

  // Check if overdue
  if (now > dueTime) {
    return 'earliest_overdue'
  }

  // Must be upcoming
  return 'nearest_upcoming'
}

/**
 * Sort tasks with current task surfaced to top
 */
export function sortTasksWithCurrentFirst(tasks, currentTime = new Date()) {
  const currentTask = getCurrentTask(tasks, currentTime)
  
  if (!currentTask) {
    return tasks
  }

  // Move current task to front, maintain order for others
  const otherTasks = tasks.filter(task => task.id !== currentTask.id)
  return [currentTask, ...otherTasks]
}

/**
 * Get task urgency score for sorting (higher = more urgent)
 */
export function getTaskUrgencyScore(task, currentTime = new Date()) {
  if (task.status === TaskStatus.COMPLETED || task.archived || task.deleted) {
    return 0
  }

  // Priority-based tasks get base scores
  if (task.type === TaskType.PRIORITY) {
    const priorityScores = { 'H': 100, 'M': 50, 'L': 25 }
    return priorityScores[task.priority] || 10
  }

  // Time-based tasks get higher scores based on time sensitivity
  if (task.type === TaskType.TIME && task.due_datetime) {
    const now = currentTime.getTime()
    const dueTime = new Date(task.due_datetime).getTime()
    const timeDiff = dueTime - now

    // Active window tasks (if start time exists)
    if (task.start_datetime) {
      const startTime = new Date(task.start_datetime).getTime()
      if (startTime <= now && now < dueTime) {
        return 1000 // Highest priority
      }
    }

    // Overdue tasks
    if (timeDiff < 0) {
      const overdueHours = Math.abs(timeDiff) / (1000 * 60 * 60)
      return 800 + Math.min(overdueHours * 10, 100) // 800-900 range
    }

    // Upcoming tasks - more urgent as they get closer
    const hoursUntilDue = timeDiff / (1000 * 60 * 60)
    if (hoursUntilDue <= 24) {
      return 700 - (hoursUntilDue * 10) // 700-460 range for next 24 hours
    }

    return 400 // Future tasks
  }

  return 10 // Fallback
}

/**
 * Get all current tasks across all projects with metadata
 */
export function getCurrentTasksSummary(projects, allTasks, currentTime = new Date()) {
  const summary = {
    totalCurrentTasks: 0,
    activeWindowTasks: 0,
    overdueTasks: 0,
    upcomingTasks: 0,
    priorityTasks: 0,
    currentTasksByProject: new Map()
  }

  projects.forEach(project => {
    const projectTasks = allTasks.filter(task => task.project_id === project.id)
    const currentTask = getCurrentTask(projectTasks, currentTime)
    
    if (currentTask) {
      summary.totalCurrentTasks++
      summary.currentTasksByProject.set(project.id, {
        task: currentTask,
        reason: getSurfacingReason(currentTask, projectTasks, currentTime)
      })

      // Categorize the current task
      const reason = getSurfacingReason(currentTask, projectTasks, currentTime)
      switch (reason) {
        case 'active_window':
          summary.activeWindowTasks++
          break
        case 'earliest_overdue':
          summary.overdueTasks++
          break
        case 'nearest_upcoming':
          summary.upcomingTasks++
          break
        case 'highest_priority':
          summary.priorityTasks++
          break
      }
    }
  })

  return summary
}
