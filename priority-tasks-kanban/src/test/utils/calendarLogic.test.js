import { describe, it, expect } from 'vitest'
import { 
  CalendarViewType,
  getWeekDays,
  getMonthDays,
  getTasksForDate,
  getTasksByDate,
  getPreviousPeriod,
  getNextPeriod,
  getPeriodTitle,
  filterTasksBySelectedDate,
  getTaskCountForDate,
  sortTasksByTime
} from '../../utils/calendarLogic.js'
import { TaskType, TaskStatus } from '../../models/types.js'

describe('Calendar Logic', () => {
  const testDate = new Date('2024-01-15') // Monday, January 15, 2024
  
  const sampleTasks = [
    {
      id: '1',
      type: TaskType.TIME,
      title: 'Morning Meeting',
      due_datetime: '2024-01-15T09:00:00.000Z',
      status: TaskStatus.TODO
    },
    {
      id: '2',
      type: TaskType.TIME,
      title: 'Lunch Break',
      due_datetime: '2024-01-15T12:00:00.000Z',
      status: TaskStatus.COMPLETED
    },
    {
      id: '3',
      type: TaskType.PRIORITY,
      title: 'Priority Task',
      status: TaskStatus.IN_PROGRESS
    },
    {
      id: '4',
      type: TaskType.TIME,
      title: 'Tomorrow Task',
      due_datetime: '2024-01-16T10:00:00.000Z',
      status: TaskStatus.TODO
    }
  ]

  describe('getWeekDays', () => {
    it('should return 7 days for a week', () => {
      const days = getWeekDays(testDate)
      expect(days).toHaveLength(7)
    })

    it('should start with Sunday', () => {
      const days = getWeekDays(testDate)
      expect(days[0].dayName).toBe('Sun')
    })

    it('should include correct date information', () => {
      const days = getWeekDays(testDate)
      const mondayIndex = days.findIndex(day => day.dayName === 'Mon')
      expect(days[mondayIndex].dayNumber).toBe('15')
    })
  })

  describe('getMonthDays', () => {
    it('should return days for full calendar month view', () => {
      const days = getMonthDays(testDate)
      expect(days.length).toBeGreaterThanOrEqual(28)
      expect(days.length).toBeLessThanOrEqual(42)
    })

    it('should mark current month days correctly', () => {
      const days = getMonthDays(testDate)
      const januaryDays = days.filter(day => day.isCurrentMonth)
      expect(januaryDays.length).toBe(31) // January has 31 days
    })
  })

  describe('getTasksForDate', () => {
    it('should return tasks for specific date', () => {
      const tasks = getTasksForDate(sampleTasks, testDate)
      expect(tasks).toHaveLength(2) // Morning Meeting and Lunch Break
      expect(tasks.map(t => t.id)).toEqual(['1', '2'])
    })

    it('should only return time-based tasks', () => {
      const tasks = getTasksForDate(sampleTasks, testDate)
      tasks.forEach(task => {
        expect(task.type).toBe(TaskType.TIME)
      })
    })

    it('should return empty array for date with no tasks', () => {
      const emptyDate = new Date('2024-01-20')
      const tasks = getTasksForDate(sampleTasks, emptyDate)
      expect(tasks).toHaveLength(0)
    })
  })

  describe('getTasksByDate', () => {
    it('should group tasks by date string', () => {
      const days = getWeekDays(testDate)
      const tasksByDate = getTasksByDate(sampleTasks, days)
      
      expect(tasksByDate.get('2024-01-15')).toHaveLength(2)
      expect(tasksByDate.get('2024-01-16')).toHaveLength(1)
    })
  })

  describe('getPreviousPeriod and getNextPeriod', () => {
    it('should navigate weeks correctly', () => {
      const prevWeek = getPreviousPeriod(testDate, CalendarViewType.WEEK)
      const nextWeek = getNextPeriod(testDate, CalendarViewType.WEEK)
      
      expect(prevWeek.getDate()).toBe(8) // January 8
      expect(nextWeek.getDate()).toBe(22) // January 22
    })

    it('should navigate months correctly', () => {
      const prevMonth = getPreviousPeriod(testDate, CalendarViewType.MONTH)
      const nextMonth = getNextPeriod(testDate, CalendarViewType.MONTH)
      
      expect(prevMonth.getMonth()).toBe(11) // December (0-indexed)
      expect(nextMonth.getMonth()).toBe(1) // February
    })
  })

  describe('getPeriodTitle', () => {
    it('should format week title correctly', () => {
      const title = getPeriodTitle(testDate, CalendarViewType.WEEK)
      expect(title).toMatch(/Jan \d+ - Jan \d+, 2024/)
    })

    it('should format month title correctly', () => {
      const title = getPeriodTitle(testDate, CalendarViewType.MONTH)
      expect(title).toBe('January 2024')
    })
  })

  describe('filterTasksBySelectedDate', () => {
    it('should include all priority tasks regardless of date', () => {
      const filtered = filterTasksBySelectedDate(sampleTasks, testDate)
      const priorityTasks = filtered.filter(task => task.type === TaskType.PRIORITY)
      expect(priorityTasks).toHaveLength(1)
    })

    it('should filter time tasks by selected date', () => {
      const filtered = filterTasksBySelectedDate(sampleTasks, testDate)
      const timeTasks = filtered.filter(task => task.type === TaskType.TIME)
      expect(timeTasks).toHaveLength(2) // Only tasks for Jan 15
    })

    it('should return all tasks when no date selected', () => {
      const filtered = filterTasksBySelectedDate(sampleTasks, null)
      expect(filtered).toHaveLength(4)
    })
  })

  describe('getTaskCountForDate', () => {
    it('should count tasks correctly', () => {
      const count = getTaskCountForDate(sampleTasks, testDate)
      expect(count).toBe(2)
    })
  })

  describe('sortTasksByTime', () => {
    it('should sort tasks by due time', () => {
      const timeTasks = sampleTasks.filter(task => task.type === TaskType.TIME)
      const sorted = sortTasksByTime(timeTasks)
      
      expect(sorted[0].title).toBe('Morning Meeting') // 9:00 AM
      expect(sorted[1].title).toBe('Lunch Break') // 12:00 PM
      expect(sorted[2].title).toBe('Tomorrow Task') // Next day
    })

    it('should handle tasks without due dates', () => {
      const tasksWithoutDates = [
        { id: '1', type: TaskType.TIME, title: 'No Date' },
        { id: '2', type: TaskType.TIME, title: 'With Date', due_datetime: '2024-01-15T09:00:00.000Z' }
      ]
      
      const sorted = sortTasksByTime(tasksWithoutDates)
      expect(sorted[0].title).toBe('With Date') // Tasks with dates come first
      expect(sorted[1].title).toBe('No Date')
    })
  })
})
