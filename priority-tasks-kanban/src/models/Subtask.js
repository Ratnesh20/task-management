import { v4 as uuidv4 } from 'uuid'
import { TaskStatus } from './types.js'

export class Subtask {
  constructor({
    id = null,
    task_id = '',
    title = '',
    status = TaskStatus.TODO,
    due_datetime = null,
    created_at = null,
    updated_at = null
  } = {}) {
    this.id = id || uuidv4()
    this.task_id = task_id
    this.title = title
    this.status = status
    this.due_datetime = due_datetime
    this.created_at = created_at || new Date().toISOString()
    this.updated_at = updated_at || new Date().toISOString()
  }

  // Update subtask and set updated_at timestamp
  update(updates) {
    Object.assign(this, updates)
    this.updated_at = new Date().toISOString()
    return this
  }

  // Convert to plain object for JSON serialization
  toJSON() {
    return {
      id: this.id,
      task_id: this.task_id,
      title: this.title,
      status: this.status,
      due_datetime: this.due_datetime,
      created_at: this.created_at,
      updated_at: this.updated_at
    }
  }

  // Create from plain object (for JSON import)
  static fromJSON(data) {
    return new Subtask(data)
  }

  // Check if subtask is completed
  isCompleted() {
    return this.status === TaskStatus.COMPLETED
  }

  // Check if subtask is overdue
  isOverdue() {
    if (!this.due_datetime || this.isCompleted()) {
      return false
    }
    
    const now = new Date()
    const dueDate = new Date(this.due_datetime)
    return now > dueDate
  }

  // Validation
  static validate(data) {
    const errors = []
    
    if (!data.title || typeof data.title !== 'string' || data.title.trim().length === 0) {
      errors.push('Title is required and must be a non-empty string')
    }
    
    if (!data.task_id || typeof data.task_id !== 'string') {
      errors.push('Task ID is required and must be a string')
    }
    
    if (!Object.values(TaskStatus).includes(data.status)) {
      errors.push(`Status must be one of: ${Object.values(TaskStatus).join(', ')}`)
    }
    
    if (data.due_datetime && isNaN(new Date(data.due_datetime).getTime())) {
      errors.push('Due datetime must be a valid ISO 8601 date string')
    }
    
    return {
      isValid: errors.length === 0,
      errors
    }
  }
}
