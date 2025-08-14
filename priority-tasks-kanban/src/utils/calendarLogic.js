import { TaskType } from '../models/types.js'
import { 
  startOfWeek, 
  endOfWeek, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  format, 
  isSameDay, 
  isToday, 
  addWeeks, 
  subWeeks, 
  addMonths, 
  subMonths,
  startOfDay,
  endOfDay,
  parseISO
} from 'date-fns'

/**
 * Calendar Logic for Sprint 5
 * 
 * Provides utilities for:
 * - Week and month calendar generation
 * - Task filtering by date
 * - Day-based navigation
 * - Calendar view state management
 */

export const CalendarViewType = {
  WEEK: 'week',
  MONTH: 'month'
}

/**
 * Generate calendar days for week view
 */
export function getWeekDays(date = new Date()) {
  const start = startOfWeek(date, { weekStartsOn: 0 }) // Sunday start
  const end = endOfWeek(date, { weekStartsOn: 0 })
  
  return eachDayOfInterval({ start, end }).map(day => ({
    date: day,
    dateString: format(day, 'yyyy-MM-dd'),
    dayNumber: format(day, 'd'),
    dayName: format(day, 'EEE'),
    fullDayName: format(day, 'EEEE'),
    isToday: isToday(day),
    isCurrentMonth: true // All days in week view are considered current
  }))
}

/**
 * Generate calendar days for month view
 */
export function getMonthDays(date = new Date()) {
  const monthStart = startOfMonth(date)
  const monthEnd = endOfMonth(date)
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 })
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 })
  
  return eachDayOfInterval({ start: calendarStart, end: calendarEnd }).map(day => ({
    date: day,
    dateString: format(day, 'yyyy-MM-dd'),
    dayNumber: format(day, 'd'),
    dayName: format(day, 'EEE'),
    fullDayName: format(day, 'EEEE'),
    isToday: isToday(day),
    isCurrentMonth: day >= monthStart && day <= monthEnd
  }))
}

/**
 * Get tasks for a specific date
 */
export function getTasksForDate(tasks, date) {
  const targetDate = startOfDay(date)
  const nextDay = endOfDay(date)
  
  return tasks.filter(task => {
    // Only include time-based tasks with due dates
    if (task.type !== TaskType.TIME || !task.due_datetime) {
      return false
    }
    
    try {
      const taskDate = parseISO(task.due_datetime)
      return taskDate >= targetDate && taskDate <= nextDay
    } catch (error) {
      console.warn('Invalid date format for task:', task.id, task.due_datetime)
      return false
    }
  })
}

/**
 * Get tasks grouped by date for calendar period
 */
export function getTasksByDate(tasks, calendarDays) {
  const tasksByDate = new Map()
  
  calendarDays.forEach(day => {
    const dayTasks = getTasksForDate(tasks, day.date)
    tasksByDate.set(day.dateString, dayTasks)
  })
  
  return tasksByDate
}

/**
 * Navigate to previous period
 */
export function getPreviousPeriod(currentDate, viewType) {
  switch (viewType) {
    case CalendarViewType.WEEK:
      return subWeeks(currentDate, 1)
    case CalendarViewType.MONTH:
      return subMonths(currentDate, 1)
    default:
      return currentDate
  }
}

/**
 * Navigate to next period
 */
export function getNextPeriod(currentDate, viewType) {
  switch (viewType) {
    case CalendarViewType.WEEK:
      return addWeeks(currentDate, 1)
    case CalendarViewType.MONTH:
      return addMonths(currentDate, 1)
    default:
      return currentDate
  }
}

/**
 * Get period title for display
 */
export function getPeriodTitle(date, viewType) {
  switch (viewType) {
    case CalendarViewType.WEEK:
      const weekStart = startOfWeek(date, { weekStartsOn: 0 })
      const weekEnd = endOfWeek(date, { weekStartsOn: 0 })
      return `${format(weekStart, 'MMM d')} - ${format(weekEnd, 'MMM d, yyyy')}`
    case CalendarViewType.MONTH:
      return format(date, 'MMMM yyyy')
    default:
      return format(date, 'MMMM yyyy')
  }
}

/**
 * Check if a date is selected
 */
export function isDateSelected(date, selectedDate) {
  if (!selectedDate) return false
  return isSameDay(date, selectedDate)
}

/**
 * Get calendar view state
 */
export function getCalendarViewState(currentDate, viewType, selectedDate = null) {
  const days = viewType === CalendarViewType.WEEK 
    ? getWeekDays(currentDate)
    : getMonthDays(currentDate)
  
  return {
    days,
    title: getPeriodTitle(currentDate, viewType),
    selectedDate,
    viewType,
    currentDate
  }
}

/**
 * Create date filter for Kanban board
 */
export function createDateFilter(selectedDate) {
  if (!selectedDate) return null
  
  const startDate = startOfDay(selectedDate)
  const endDate = endOfDay(selectedDate)
  
  return {
    type: 'date_range',
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    label: `Tasks for ${format(selectedDate, 'MMMM d, yyyy')}`
  }
}

/**
 * Filter tasks by selected date
 */
export function filterTasksBySelectedDate(tasks, selectedDate) {
  if (!selectedDate) return tasks
  
  return tasks.filter(task => {
    // Include all priority-based tasks
    if (task.type === TaskType.PRIORITY) {
      return true
    }
    
    // Filter time-based tasks by date
    if (task.type === TaskType.TIME && task.due_datetime) {
      try {
        const taskDate = parseISO(task.due_datetime)
        return isSameDay(taskDate, selectedDate)
      } catch (error) {
        return false
      }
    }
    
    return false
  })
}

/**
 * Get task count for a specific date
 */
export function getTaskCountForDate(tasks, date) {
  return getTasksForDate(tasks, date).length
}

/**
 * Get task summary for calendar day
 */
export function getTaskSummaryForDate(tasks, date) {
  const dayTasks = getTasksForDate(tasks, date)
  
  const summary = {
    total: dayTasks.length,
    completed: dayTasks.filter(task => task.status === 'Completed').length,
    overdue: dayTasks.filter(task => {
      try {
        const taskDate = parseISO(task.due_datetime)
        return taskDate < new Date() && task.status !== 'Completed'
      } catch {
        return false
      }
    }).length,
    upcoming: dayTasks.filter(task => {
      try {
        const taskDate = parseISO(task.due_datetime)
        return taskDate >= new Date() && task.status !== 'Completed'
      } catch {
        return false
      }
    }).length
  }
  
  return summary
}

/**
 * Sort tasks by time for day view
 */
export function sortTasksByTime(tasks) {
  return tasks.sort((a, b) => {
    if (!a.due_datetime && !b.due_datetime) return 0
    if (!a.due_datetime) return 1
    if (!b.due_datetime) return -1
    
    try {
      const dateA = parseISO(a.due_datetime)
      const dateB = parseISO(b.due_datetime)
      return dateA - dateB
    } catch {
      return 0
    }
  })
}

/**
 * Get week number for display
 */
export function getWeekNumber(date) {
  const start = new Date(date.getFullYear(), 0, 1)
  const days = Math.floor((date - start) / (24 * 60 * 60 * 1000))
  return Math.ceil((days + start.getDay() + 1) / 7)
}

/**
 * Check if date is in current week
 */
export function isCurrentWeek(date) {
  const now = new Date()
  const weekStart = startOfWeek(now, { weekStartsOn: 0 })
  const weekEnd = endOfWeek(now, { weekStartsOn: 0 })
  return date >= weekStart && date <= weekEnd
}

/**
 * Check if date is in current month
 */
export function isCurrentMonth(date) {
  const now = new Date()
  return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()
}

/**
 * Get relative date description
 */
export function getRelativeDateDescription(date) {
  const now = new Date()
  const today = startOfDay(now)
  const targetDate = startOfDay(date)
  
  if (isSameDay(targetDate, today)) {
    return 'Today'
  }
  
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  if (isSameDay(targetDate, tomorrow)) {
    return 'Tomorrow'
  }
  
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  if (isSameDay(targetDate, yesterday)) {
    return 'Yesterday'
  }
  
  // Check if it's this week
  if (isCurrentWeek(targetDate)) {
    return format(targetDate, 'EEEE') // Day name
  }
  
  // Check if it's this month
  if (isCurrentMonth(targetDate)) {
    return format(targetDate, 'EEEE, MMM d') // Day name, Month day
  }
  
  return format(targetDate, 'EEEE, MMM d, yyyy') // Full date
}
