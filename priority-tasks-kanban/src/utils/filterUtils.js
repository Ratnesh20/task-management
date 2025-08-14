import { parseISO, isWithinInterval, startOfDay, endOfDay } from 'date-fns'

/**
 * Filter tasks based on the provided filters
 * @param {Array} tasks - Array of tasks to filter
 * @param {Object} filters - Filter criteria
 * @returns {Array} Filtered tasks
 */
export function filterTasks(tasks, filters) {
  if (!tasks || tasks.length === 0) return []
  
  return tasks.filter(task => {
    // Search filter (title, description, tags)
    if (filters.search && filters.search.trim()) {
      const searchTerm = filters.search.toLowerCase().trim()
      const searchableText = [
        task.title || '',
        task.description || '',
        ...(task.tags || [])
      ].join(' ').toLowerCase()
      
      if (!searchableText.includes(searchTerm)) {
        return false
      }
    }

    // Priority filter
    if (filters.priority) {
      if (task.priority !== filters.priority) {
        return false
      }
    }

    // Status filter
    if (filters.status) {
      if (task.status !== filters.status) {
        return false
      }
    }

    // Project filter
    if (filters.project) {
      if (task.project_id !== filters.project) {
        return false
      }
    }

    // Task type filter
    if (filters.type) {
      if (task.type !== filters.type) {
        return false
      }
    }

    // Due date filter
    if (filters.dueDate) {
      const now = new Date()
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      const tomorrow = new Date(today)
      tomorrow.setDate(tomorrow.getDate() + 1)
      
      const thisWeekStart = new Date(today)
      thisWeekStart.setDate(today.getDate() - today.getDay())
      const thisWeekEnd = new Date(thisWeekStart)
      thisWeekEnd.setDate(thisWeekStart.getDate() + 6)
      
      const nextWeekStart = new Date(thisWeekEnd)
      nextWeekStart.setDate(thisWeekEnd.getDate() + 1)
      const nextWeekEnd = new Date(nextWeekStart)
      nextWeekEnd.setDate(nextWeekStart.getDate() + 6)

      switch (filters.dueDate) {
        case 'overdue':
          if (!task.due_datetime || new Date(task.due_datetime) >= today) {
            return false
          }
          break
        case 'today':
          if (!task.due_datetime) return false
          const taskDate = new Date(task.due_datetime)
          if (taskDate < today || taskDate >= tomorrow) {
            return false
          }
          break
        case 'tomorrow':
          if (!task.due_datetime) return false
          const taskDateTomorrow = new Date(task.due_datetime)
          const dayAfterTomorrow = new Date(tomorrow)
          dayAfterTomorrow.setDate(tomorrow.getDate() + 1)
          if (taskDateTomorrow < tomorrow || taskDateTomorrow >= dayAfterTomorrow) {
            return false
          }
          break
        case 'this_week':
          if (!task.due_datetime) return false
          const taskDateThisWeek = new Date(task.due_datetime)
          if (taskDateThisWeek < thisWeekStart || taskDateThisWeek > thisWeekEnd) {
            return false
          }
          break
        case 'next_week':
          if (!task.due_datetime) return false
          const taskDateNextWeek = new Date(task.due_datetime)
          if (taskDateNextWeek < nextWeekStart || taskDateNextWeek > nextWeekEnd) {
            return false
          }
          break
        case 'no_due_date':
          if (task.due_datetime) {
            return false
          }
          break
      }
    }

    // Date range filter (for time-based tasks)
    if (filters.dateRange && (filters.dateRange.start || filters.dateRange.end)) {
      if (!task.due_datetime) {
        // If task has no due date but date filter is applied, exclude it
        return false
      }
      
      try {
        const taskDate = parseISO(task.due_datetime)
        
        if (filters.dateRange.start && filters.dateRange.end) {
          // Both start and end dates provided
          const startDate = startOfDay(parseISO(filters.dateRange.start))
          const endDate = endOfDay(parseISO(filters.dateRange.end))
          
          if (!isWithinInterval(taskDate, { start: startDate, end: endDate })) {
            return false
          }
        } else if (filters.dateRange.start) {
          // Only start date provided
          const startDate = startOfDay(parseISO(filters.dateRange.start))
          if (taskDate < startDate) {
            return false
          }
        } else if (filters.dateRange.end) {
          // Only end date provided
          const endDate = endOfDay(parseISO(filters.dateRange.end))
          if (taskDate > endDate) {
            return false
          }
        }
      } catch (error) {
        console.warn('Error parsing task due date:', task.due_datetime, error)
        return false
      }
    }

    // Tags filter
    if (filters.tags && filters.tags.length > 0) {
      const taskTags = task.tags || []
      const hasMatchingTag = filters.tags.some(filterTag => 
        taskTags.some(taskTag => 
          taskTag.toLowerCase().includes(filterTag.toLowerCase())
        )
      )
      
      if (!hasMatchingTag) {
        return false
      }
    }

    return true
  })
}

/**
 * Check if a task is overdue
 * @param {Object} task - Task object
 * @returns {boolean} True if task is overdue
 */
function isTaskOverdue(task) {
  if (!task.due_datetime || task.status === 'COMPLETED') {
    return false
  }
  
  const now = new Date()
  const dueDate = parseISO(task.due_datetime)
  return now > dueDate
}

/**
 * Check if a task is scheduled (has future due date)
 * @param {Object} task - Task object
 * @returns {boolean} True if task is scheduled
 */
function isTaskScheduled(task) {
  if (!task.due_datetime || task.status === 'COMPLETED') {
    return false
  }
  
  const now = new Date()
  const dueDate = parseISO(task.due_datetime)
  return dueDate > now
}

/**
 * Highlight search terms in text
 * @param {string} text - Text to highlight
 * @param {string} searchTerm - Term to highlight
 * @returns {string} HTML string with highlighted terms
 */
export function highlightSearchTerm(text, searchTerm) {
  if (!text || !searchTerm) return text
  
  const regex = new RegExp(`(${escapeRegExp(searchTerm)})`, 'gi')
  return text.replace(regex, '<mark class="search-highlight">$1</mark>')
}

/**
 * Escape special regex characters
 * @param {string} string - String to escape
 * @returns {string} Escaped string
 */
function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Get all unique tags from tasks
 * @param {Array} tasks - Array of tasks
 * @returns {Array} Array of unique tags
 */
export function getAllTags(tasks) {
  const tagSet = new Set()
  
  tasks.forEach(task => {
    if (task.tags && Array.isArray(task.tags)) {
      task.tags.forEach(tag => {
        if (tag && tag.trim()) {
          tagSet.add(tag.trim())
        }
      })
    }
  })
  
  return Array.from(tagSet).sort()
}

/**
 * Create a default filter object
 * @returns {Object} Default filter object
 */
export function createDefaultFilters() {
  return {
    search: '',
    dateRange: { start: '', end: '' },
    priority: '', // Changed from array to string for single selection
    status: '', // Changed from array to string for single selection
    type: '', // Changed from array to string for single selection
    project: '', // Changed from projects array to single project string
    dueDate: '', // Added due date filter
    tags: []
  }
}

/**
 * Check if any filters are active
 * @param {Object} filters - Filter object
 * @returns {boolean} True if any filters are active
 */
export function hasActiveFilters(filters) {
  if (!filters) return false
  
  return !!(
    filters.search ||
    filters.dateRange?.start ||
    filters.dateRange?.end ||
    filters.priority ||
    filters.status ||
    filters.type ||
    filters.project ||
    filters.dueDate ||
    (filters.tags && filters.tags.length > 0)
  )
}

/**
 * Get a summary of active filters
 * @param {Object} filters - Filter object
 * @param {Array} projects - Array of projects for name lookup
 * @returns {Array} Array of filter descriptions
 */
export function getActiveFiltersSummary(filters, projects = []) {
  const summary = []
  
  if (filters.search) {
    summary.push(`Search: "${filters.search}"`)
  }
  
  if (filters.priority) {
    const priorityNames = {
      'H': 'High',
      'M': 'Medium', 
      'L': 'Low'
    }
    summary.push(`Priority: ${priorityNames[filters.priority] || filters.priority}`)
  }
  
  if (filters.status) {
    summary.push(`Status: ${filters.status}`)
  }
  
  if (filters.project) {
    const project = projects.find(p => p.id === filters.project)
    summary.push(`Project: ${project ? project.name : 'Unknown'}`)
  }
  
  if (filters.type) {
    const typeNames = {
      'priority': 'Priority Tasks',
      'time_based': 'Time-Based Tasks',
      'recurring': 'Recurring Tasks'
    }
    summary.push(`Type: ${typeNames[filters.type] || filters.type}`)
  }
  
  if (filters.dueDate) {
    const dueDateNames = {
      'overdue': 'Overdue',
      'today': 'Due Today',
      'tomorrow': 'Due Tomorrow',
      'this_week': 'Due This Week',
      'next_week': 'Due Next Week',
      'no_due_date': 'No Due Date'
    }
    summary.push(`Due: ${dueDateNames[filters.dueDate] || filters.dueDate}`)
  }
  
  if (filters.dateRange?.start || filters.dateRange?.end) {
    if (filters.dateRange.start && filters.dateRange.end) {
      summary.push(`Date: ${filters.dateRange.start} to ${filters.dateRange.end}`)
    } else if (filters.dateRange.start) {
      summary.push(`Date: from ${filters.dateRange.start}`)
    } else if (filters.dateRange.end) {
      summary.push(`Date: until ${filters.dateRange.end}`)
    }
  }
  
  if (filters.tags && filters.tags.length > 0) {
    summary.push(`Tags: ${filters.tags.join(', ')}`)
  }
  
  return summary
}

/**
 * Create built-in filter presets
 * @returns {Array} Array of preset objects
 */
export function createBuiltInPresets() {
  const today = new Date().toISOString().split('T')[0]
  
  return [
    {
      name: 'Today',
      filters: {
        ...createDefaultFilters(),
        dateRange: { start: today, end: today }
      },
      isBuiltIn: true
    },
    {
      name: 'High Priority',
      filters: {
        ...createDefaultFilters(),
        priority: ['HIGH']
      },
      isBuiltIn: true
    },
    {
      name: 'Overdue',
      filters: {
        ...createDefaultFilters(),
        status: ['OVERDUE']
      },
      isBuiltIn: true
    },
    {
      name: 'In Progress',
      filters: {
        ...createDefaultFilters(),
        status: ['IN_PROGRESS']
      },
      isBuiltIn: true
    },
    {
      name: 'Time Tasks',
      filters: {
        ...createDefaultFilters(),
        type: ['TIME']
      },
      isBuiltIn: true
    }
  ]
}
