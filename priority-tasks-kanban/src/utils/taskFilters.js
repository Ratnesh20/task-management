import { TaskType, TaskStatus, Priority } from '../models/types.js'

/**
 * Filter tasks based on provided criteria
 */
export function filterTasks(tasks, filters) {
  return tasks.filter(task => {
    // Task type filter
    if (filters.taskType && filters.taskType !== 'all') {
      if (task.type !== filters.taskType) {
        return false
      }
    }
    
    // Priority filter (only applies to priority-based tasks)
    if (filters.priority && filters.priority !== 'all') {
      if (task.type !== TaskType.PRIORITY || task.priority !== filters.priority) {
        return false
      }
    }
    
    // Status filter
    if (filters.status && filters.status !== 'all') {
      if (task.status !== filters.status) {
        return false
      }
    }
    
    // Project filter
    if (filters.projectId && filters.projectId !== 'all') {
      if (task.project_id !== filters.projectId) {
        return false
      }
    }
    
    // Keyword search (title, description, tags)
    if (filters.keyword && filters.keyword.trim()) {
      const keyword = filters.keyword.toLowerCase().trim()
      const searchableText = [
        task.title,
        task.description,
        ...task.tags
      ].join(' ').toLowerCase()
      
      if (!searchableText.includes(keyword)) {
        return false
      }
    }
    
    // Date range filter (for time-based tasks)
    if (filters.dateFrom || filters.dateTo) {
      if (task.type !== TaskType.TIME || !task.due_datetime) {
        return false
      }
      
      const taskDate = new Date(task.due_datetime)
      
      if (filters.dateFrom) {
        const fromDate = new Date(filters.dateFrom)
        if (taskDate < fromDate) {
          return false
        }
      }
      
      if (filters.dateTo) {
        const toDate = new Date(filters.dateTo)
        toDate.setHours(23, 59, 59, 999) // End of day
        if (taskDate > toDate) {
          return false
        }
      }
    }
    
    // Overdue filter
    if (filters.showOverdueOnly) {
      if (!task.isOverdue()) {
        return false
      }
    }
    
    // Archived filter
    if (!filters.showArchived && task.archived) {
      return false
    }
    
    return true
  })
}

/**
 * Get available filter options based on current tasks
 */
export function getFilterOptions(tasks, projects) {
  const options = {
    taskTypes: [
      { value: 'all', label: 'All Types' },
      { value: TaskType.TIME, label: 'Time-based' },
      { value: TaskType.PRIORITY, label: 'Priority-based' }
    ],
    priorities: [
      { value: 'all', label: 'All Priorities' },
      { value: Priority.HIGH, label: 'High' },
      { value: Priority.MEDIUM, label: 'Medium' },
      { value: Priority.LOW, label: 'Low' }
    ],
    statuses: [
      { value: 'all', label: 'All Statuses' },
      { value: TaskStatus.TODO, label: 'To Do' },
      { value: TaskStatus.IN_PROGRESS, label: 'In Progress' },
      { value: TaskStatus.COMPLETED, label: 'Completed' }
    ],
    projects: [
      { value: 'all', label: 'All Projects' },
      ...projects.map(project => ({
        value: project.id,
        label: project.title
      }))
    ]
  }
  
  return options
}

/**
 * Create default filter state
 */
export function createDefaultFilters() {
  return {
    taskType: 'all',
    priority: 'all',
    status: 'all',
    projectId: 'all',
    keyword: '',
    dateFrom: '',
    dateTo: '',
    showOverdueOnly: false,
    showArchived: false
  }
}

/**
 * Predefined filter presets
 */
export const FILTER_PRESETS = {
  today: {
    name: 'Today',
    filters: {
      ...createDefaultFilters(),
      taskType: TaskType.TIME,
      dateFrom: new Date().toISOString().split('T')[0],
      dateTo: new Date().toISOString().split('T')[0]
    }
  },
  highPriority: {
    name: 'High Priority',
    filters: {
      ...createDefaultFilters(),
      priority: Priority.HIGH
    }
  },
  overdue: {
    name: 'Overdue',
    filters: {
      ...createDefaultFilters(),
      showOverdueOnly: true
    }
  },
  inProgress: {
    name: 'In Progress',
    filters: {
      ...createDefaultFilters(),
      status: TaskStatus.IN_PROGRESS
    }
  },
  thisWeek: {
    name: 'This Week',
    filters: {
      ...createDefaultFilters(),
      taskType: TaskType.TIME,
      dateFrom: getStartOfWeek().toISOString().split('T')[0],
      dateTo: getEndOfWeek().toISOString().split('T')[0]
    }
  }
}

/**
 * Helper function to get start of current week (Monday)
 */
function getStartOfWeek() {
  const now = new Date()
  const day = now.getDay()
  const diff = now.getDate() - day + (day === 0 ? -6 : 1) // Adjust when day is Sunday
  return new Date(now.setDate(diff))
}

/**
 * Helper function to get end of current week (Sunday)
 */
function getEndOfWeek() {
  const startOfWeek = getStartOfWeek()
  return new Date(startOfWeek.getTime() + 6 * 24 * 60 * 60 * 1000)
}
