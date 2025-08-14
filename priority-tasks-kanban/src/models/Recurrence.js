import { v4 as uuidv4 } from 'uuid'
import { RecurrenceType } from './types.js'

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

  // Add an exception date
  addException(dateString) {
    if (!this.exceptions.includes(dateString)) {
      this.exceptions.push(dateString)
      this.updated_at = new Date().toISOString()
    }
    return this
  }

  // Remove an exception date
  removeException(dateString) {
    const index = this.exceptions.indexOf(dateString)
    if (index > -1) {
      this.exceptions.splice(index, 1)
      this.updated_at = new Date().toISOString()
    }
    return this
  }

  // Check if a date is an exception
  isException(dateString) {
    return this.exceptions.includes(dateString)
  }

  // Calculate next occurrence date from a given date
  getNextOccurrence(fromDate) {
    const date = new Date(fromDate)
    let nextDate = new Date(date)

    switch (this.type) {
      case RecurrenceType.DAILY:
        nextDate.setDate(nextDate.getDate() + this.interval)
        break
      
      case RecurrenceType.WEEKLY:
        nextDate.setDate(nextDate.getDate() + (7 * this.interval))
        break
      
      case RecurrenceType.MONTHLY:
        nextDate.setMonth(nextDate.getMonth() + this.interval)
        if (this.day_of_month) {
          nextDate.setDate(this.day_of_month)
        }
        break
      
      case RecurrenceType.WEEKDAYS_ONLY:
        do {
          nextDate.setDate(nextDate.getDate() + 1)
        } while (nextDate.getDay() === 0 || nextDate.getDay() === 6) // Skip weekends
        break
      
      case RecurrenceType.EVERY_N_DAYS:
        nextDate.setDate(nextDate.getDate() + this.interval)
        break
      
      case RecurrenceType.EVERY_N_WEEKS:
        nextDate.setDate(nextDate.getDate() + (7 * this.interval))
        break
      
      default:
        return null
    }

    // Check if we've passed the end date
    if (this.end_date && nextDate > new Date(this.end_date)) {
      return null
    }

    // Skip exceptions
    const nextDateString = nextDate.toISOString().split('T')[0]
    if (this.isException(nextDateString)) {
      return this.getNextOccurrence(nextDate)
    }

    return nextDate
  }

  // Validation
  static validate(data) {
    const errors = []
    
    if (!Object.values(RecurrenceType).includes(data.type)) {
      errors.push(`Type must be one of: ${Object.values(RecurrenceType).join(', ')}`)
    }
    
    if (typeof data.interval !== 'number' || data.interval < 1) {
      errors.push('Interval must be a positive number')
    }
    
    if (data.days_of_week && (!Array.isArray(data.days_of_week) || 
        data.days_of_week.some(day => typeof day !== 'number' || day < 0 || day > 6))) {
      errors.push('Days of week must be an array of numbers 0-6')
    }
    
    if (data.day_of_month && (typeof data.day_of_month !== 'number' || 
        data.day_of_month < 1 || data.day_of_month > 31)) {
      errors.push('Day of month must be a number between 1-31')
    }
    
    if (data.end_date && isNaN(new Date(data.end_date).getTime())) {
      errors.push('End date must be a valid ISO 8601 date string')
    }
    
    if (data.exceptions && (!Array.isArray(data.exceptions) || 
        data.exceptions.some(ex => isNaN(new Date(ex).getTime())))) {
      errors.push('Exceptions must be an array of valid ISO 8601 date strings')
    }
    
    return {
      isValid: errors.length === 0,
      errors
    }
  }
}
