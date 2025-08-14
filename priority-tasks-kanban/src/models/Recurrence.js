import { v4 as uuidv4 } from 'uuid'
import { RecurrenceType } from './types.js'
import { 
  addDays, 
  addWeeks, 
  addMonths, 
  format, 
  parseISO, 
  isSameDay, 
  getDay,
  startOfDay,
  isAfter,
  isBefore
} from 'date-fns'

export class Recurrence {
  constructor({
    id = null,
    type = RecurrenceType.DAILY,
    interval = 1,
    days_of_week = [], // For weekly recurrence: [0,1,2,3,4,5,6] where 0=Sunday
    day_of_month = null, // For monthly recurrence: 1-31
    end_date = null, // Optional end date for recurrence
    exceptions = [], // Array of ISO date strings to skip
    created_at = null,
    updated_at = null
  } = {}) {
    this.id = id || uuidv4()
    this.type = type
    this.interval = interval
    this.days_of_week = days_of_week
    this.day_of_month = day_of_month
    this.end_date = end_date
    this.exceptions = exceptions || []
    this.created_at = created_at || new Date().toISOString()
    this.updated_at = updated_at || new Date().toISOString()
  }

  // Update recurrence and set updated_at timestamp
  update(updates) {
    Object.assign(this, updates)
    this.updated_at = new Date().toISOString()
    return this
  }

  // Add an exception date (skip this occurrence)
  addException(date) {
    const dateString = typeof date === 'string' ? date : format(date, 'yyyy-MM-dd')
    if (!this.exceptions.includes(dateString)) {
      this.exceptions.push(dateString)
      this.updated_at = new Date().toISOString()
    }
    return this
  }

  // Remove an exception date
  removeException(date) {
    const dateString = typeof date === 'string' ? date : format(date, 'yyyy-MM-dd')
    const index = this.exceptions.indexOf(dateString)
    if (index > -1) {
      this.exceptions.splice(index, 1)
      this.updated_at = new Date().toISOString()
    }
    return this
  }

  // Check if a date is an exception
  isException(date) {
    const dateString = typeof date === 'string' ? date : format(date, 'yyyy-MM-dd')
    return this.exceptions.includes(dateString)
  }

  // Generate next occurrence date from a given date
  getNextOccurrence(fromDate) {
    const startDate = typeof fromDate === 'string' ? parseISO(fromDate) : fromDate
    let nextDate = startDate

    switch (this.type) {
      case RecurrenceType.DAILY:
        nextDate = addDays(startDate, this.interval)
        break

      case RecurrenceType.WEEKLY:
        nextDate = addWeeks(startDate, this.interval)
        break

      case RecurrenceType.MONTHLY:
        nextDate = addMonths(startDate, this.interval)
        break

      case RecurrenceType.WEEKDAYS_ONLY:
        nextDate = this.getNextWeekday(startDate)
        break

      case RecurrenceType.EVERY_N_DAYS:
        nextDate = addDays(startDate, this.interval)
        break

      case RecurrenceType.EVERY_N_WEEKS:
        nextDate = addWeeks(startDate, this.interval)
        break

      default:
        nextDate = addDays(startDate, 1)
    }

    // Skip exceptions
    while (this.isException(nextDate)) {
      nextDate = this.getNextOccurrence(nextDate)
    }

    // Check end date
    if (this.end_date && isAfter(nextDate, parseISO(this.end_date))) {
      return null
    }

    return nextDate
  }

  // Get next weekday (Monday-Friday)
  getNextWeekday(fromDate) {
    let nextDate = addDays(fromDate, 1)
    const dayOfWeek = getDay(nextDate)
    
    // If it's Saturday (6) or Sunday (0), move to Monday
    if (dayOfWeek === 0) { // Sunday
      nextDate = addDays(nextDate, 1) // Move to Monday
    } else if (dayOfWeek === 6) { // Saturday
      nextDate = addDays(nextDate, 2) // Move to Monday
    }
    
    return nextDate
  }

  // Generate all occurrences between two dates
  getOccurrencesBetween(startDate, endDate, limit = 100) {
    const occurrences = []
    const start = typeof startDate === 'string' ? parseISO(startDate) : startDate
    const end = typeof endDate === 'string' ? parseISO(endDate) : endDate
    
    let currentDate = start
    let count = 0

    while (currentDate && isBefore(currentDate, end) && count < limit) {
      if (!this.isException(currentDate)) {
        occurrences.push(new Date(currentDate))
      }
      
      currentDate = this.getNextOccurrence(currentDate)
      count++
    }

    return occurrences
  }

  // Get human-readable description of recurrence pattern
  getDescription() {
    switch (this.type) {
      case RecurrenceType.DAILY:
        return this.interval === 1 ? 'Daily' : `Every ${this.interval} days`

      case RecurrenceType.WEEKLY:
        return this.interval === 1 ? 'Weekly' : `Every ${this.interval} weeks`

      case RecurrenceType.MONTHLY:
        return this.interval === 1 ? 'Monthly' : `Every ${this.interval} months`

      case RecurrenceType.WEEKDAYS_ONLY:
        return 'Weekdays only (Mon-Fri)'

      case RecurrenceType.EVERY_N_DAYS:
        return `Every ${this.interval} days`

      case RecurrenceType.EVERY_N_WEEKS:
        return `Every ${this.interval} weeks`

      default:
        return 'Custom recurrence'
    }
  }

  // Get detailed description including end date and exceptions
  getDetailedDescription() {
    let description = this.getDescription()
    
    if (this.end_date) {
      description += ` until ${format(parseISO(this.end_date), 'MMM d, yyyy')}`
    }
    
    if (this.exceptions.length > 0) {
      description += ` (${this.exceptions.length} exception${this.exceptions.length > 1 ? 's' : ''})`
    }
    
    return description
  }

  // Check if recurrence is still active
  isActive(currentDate = new Date()) {
    if (this.end_date) {
      return isBefore(currentDate, parseISO(this.end_date))
    }
    return true
  }

  // Convert to plain object for JSON serialization
  toJSON() {
    return {
      id: this.id,
      type: this.type,
      interval: this.interval,
      days_of_week: this.days_of_week,
      day_of_month: this.day_of_month,
      end_date: this.end_date,
      exceptions: this.exceptions,
      created_at: this.created_at,
      updated_at: this.updated_at
    }
  }

  // Create from plain object (for JSON import)
  static fromJSON(data) {
    return new Recurrence(data)
  }

  // Validation
  static validate(data) {
    const errors = []
    
    if (!data.type || !Object.values(RecurrenceType).includes(data.type)) {
      errors.push('Invalid recurrence type')
    }
    
    if (data.interval && (typeof data.interval !== 'number' || data.interval < 1)) {
      errors.push('Interval must be a positive number')
    }
    
    if (data.end_date) {
      try {
        parseISO(data.end_date)
      } catch (error) {
        errors.push('Invalid end date format')
      }
    }
    
    if (data.exceptions && !Array.isArray(data.exceptions)) {
      errors.push('Exceptions must be an array')
    }
    
    return {
      isValid: errors.length === 0,
      errors
    }
  }

  // Create common recurrence patterns
  static createDaily(interval = 1, endDate = null) {
    return new Recurrence({
      type: RecurrenceType.DAILY,
      interval,
      end_date: endDate
    })
  }

  static createWeekly(interval = 1, endDate = null) {
    return new Recurrence({
      type: RecurrenceType.WEEKLY,
      interval,
      end_date: endDate
    })
  }

  static createMonthly(interval = 1, endDate = null) {
    return new Recurrence({
      type: RecurrenceType.MONTHLY,
      interval,
      end_date: endDate
    })
  }

  static createWeekdaysOnly(endDate = null) {
    return new Recurrence({
      type: RecurrenceType.WEEKDAYS_ONLY,
      interval: 1,
      end_date: endDate
    })
  }

  static createEveryNDays(days, endDate = null) {
    return new Recurrence({
      type: RecurrenceType.EVERY_N_DAYS,
      interval: days,
      end_date: endDate
    })
  }

  static createEveryNWeeks(weeks, endDate = null) {
    return new Recurrence({
      type: RecurrenceType.EVERY_N_WEEKS,
      interval: weeks,
      end_date: endDate
    })
  }
}
