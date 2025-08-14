import { v4 as uuidv4 } from 'uuid'
import { HistoryEventType } from './types.js'

export class History {
  constructor({
    id = null,
    task_id = '',
    event_type = '',
    from = null,
    to = null,
    timestamp = null,
    metadata = {}
  } = {}) {
    this.id = id || uuidv4()
    this.task_id = task_id
    this.event_type = event_type
    this.from = from
    this.to = to
    this.timestamp = timestamp || new Date().toISOString()
    this.metadata = metadata || {}
  }

  // Convert to plain object for JSON serialization
  toJSON() {
    return {
      id: this.id,
      task_id: this.task_id,
      event_type: this.event_type,
      from: this.from,
      to: this.to,
      timestamp: this.timestamp,
      metadata: this.metadata
    }
  }

  // Create from plain object (for JSON import)
  static fromJSON(data) {
    return new History(data)
  }

  // Create a status change history entry
  static createStatusChange(taskId, fromStatus, toStatus, metadata = {}) {
    return new History({
      task_id: taskId,
      event_type: HistoryEventType.STATUS_CHANGE,
      from: fromStatus,
      to: toStatus,
      metadata
    })
  }

  // Create a project move history entry
  static createProjectMove(taskId, fromProjectId, toProjectId, metadata = {}) {
    return new History({
      task_id: taskId,
      event_type: HistoryEventType.PROJECT_MOVE,
      from: fromProjectId,
      to: toProjectId,
      metadata
    })
  }

  // Create a priority change history entry
  static createPriorityChange(taskId, fromPriority, toPriority, metadata = {}) {
    return new History({
      task_id: taskId,
      event_type: HistoryEventType.PRIORITY_CHANGE,
      from: fromPriority,
      to: toPriority,
      metadata
    })
  }

  // Create a due date change history entry
  static createDueDateChange(taskId, fromDate, toDate, metadata = {}) {
    return new History({
      task_id: taskId,
      event_type: HistoryEventType.DUE_DATE_CHANGE,
      from: fromDate,
      to: toDate,
      metadata
    })
  }

  // Create a task creation history entry
  static createTaskCreated(taskId, metadata = {}) {
    return new History({
      task_id: taskId,
      event_type: HistoryEventType.CREATED,
      from: null,
      to: 'created',
      metadata
    })
  }

  // Validation
  static validate(data) {
    const errors = []
    
    if (!data.task_id || typeof data.task_id !== 'string') {
      errors.push('Task ID is required and must be a string')
    }
    
    if (!Object.values(HistoryEventType).includes(data.event_type)) {
      errors.push(`Event type must be one of: ${Object.values(HistoryEventType).join(', ')}`)
    }
    
    if (data.timestamp && isNaN(new Date(data.timestamp).getTime())) {
      errors.push('Timestamp must be a valid ISO 8601 date string')
    }
    
    return {
      isValid: errors.length === 0,
      errors
    }
  }
}
