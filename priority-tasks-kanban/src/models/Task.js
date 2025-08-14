import { v4 as uuidv4 } from 'uuid'
import { TaskType, TaskStatus, Priority } from './types.js'
import { Subtask } from './Subtask.js'
import { History } from './History.js'
import { Recurrence } from './Recurrence.js'

export class Task {
  constructor({
    id = null,
    project_id = '',
    type = TaskType.PRIORITY,
    title = '',
    description = '',
    tags = [],
    priority = Priority.MEDIUM,
    status = TaskStatus.TODO,
    due_datetime = null,
    recurrence = null,
    subtasks = [],
    archived = false,
    deleted = false,
    assignee = 'Me', // Single-user for now
    created_at = null,
    updated_at = null,
    history = []
  } = {}) {
    this.id = id || uuidv4()
    this.project_id = project_id
    this.type = type
    this.title = title
    this.description = description
    this.tags = Array.isArray(tags) ? tags : []
    this.priority = priority
    this.status = status
    this.due_datetime = due_datetime
    this.recurrence = recurrence ? (recurrence instanceof Recurrence ? recurrence : Recurrence.fromJSON(recurrence)) : null
    this.subtasks = Array.isArray(subtasks) ? subtasks.map(st => st instanceof Subtask ? st : Subtask.fromJSON(st)) : []
    this.archived = archived
    this.deleted = deleted
    this.assignee = assignee
    this.created_at = created_at || new Date().toISOString()
    this.updated_at = updated_at || new Date().toISOString()
    this.history = Array.isArray(history) ? history.map(h => h instanceof History ? h : History.fromJSON(h)) : []
  }

  // Update task and set updated_at timestamp
  update(updates) {
    const oldValues = { ...this }
    Object.assign(this, updates)
    this.updated_at = new Date().toISOString()
    
    // Track changes in history
    this._trackChanges(oldValues, updates)
    
    return this
  }

  // Private method to track changes in history
  _trackChanges(oldValues, updates) {
    if (updates.status && updates.status !== oldValues.status) {
      this.history.push(History.createStatusChange(this.id, oldValues.status, updates.status))
    }
    
    if (updates.project_id && updates.project_id !== oldValues.project_id) {
      this.history.push(History.createProjectMove(this.id, oldValues.project_id, updates.project_id))
    }
    
    if (updates.priority && updates.priority !== oldValues.priority) {
      this.history.push(History.createPriorityChange(this.id, oldValues.priority, updates.priority))
    }
    
    if (updates.due_datetime !== undefined && updates.due_datetime !== oldValues.due_datetime) {
      this.history.push(History.createDueDateChange(this.id, oldValues.due_datetime, updates.due_datetime))
    }
  }

  // Add a subtask
  addSubtask(subtaskData) {
    const subtask = new Subtask({ ...subtaskData, task_id: this.id })
    this.subtasks.push(subtask)
    this.updated_at = new Date().toISOString()
    return subtask
  }

  // Remove a subtask
  removeSubtask(subtaskId) {
    const index = this.subtasks.findIndex(st => st.id === subtaskId)
    if (index > -1) {
      this.subtasks.splice(index, 1)
      this.updated_at = new Date().toISOString()
      return true
    }
    return false
  }

  // Update a subtask
  updateSubtask(subtaskId, updates) {
    const subtask = this.subtasks.find(st => st.id === subtaskId)
    if (subtask) {
      subtask.update(updates)
      this.updated_at = new Date().toISOString()
      return subtask
    }
    return null
  }

  // Get completed subtasks count
  getCompletedSubtasksCount() {
    return this.subtasks.filter(st => st.isCompleted()).length
  }

  // Get total subtasks count
  getTotalSubtasksCount() {
    return this.subtasks.length
  }

  // Check if all subtasks are completed
  areAllSubtasksCompleted() {
    return this.subtasks.length > 0 && this.subtasks.every(st => st.isCompleted())
  }

  // Check if task is completed
  isCompleted() {
    return this.status === TaskStatus.COMPLETED
  }

  // Check if task is time-based
  isTimeBased() {
    return this.type === TaskType.TIME
  }

  // Check if task is priority-based
  isPriorityBased() {
    return this.type === TaskType.PRIORITY
  }

  // Check if task is overdue (for time-based tasks)
  isOverdue(currentTime = new Date()) {
    if (!this.isTimeBased() || !this.due_datetime || this.isCompleted()) {
      return false
    }
    
    const now = currentTime.getTime()
    const dueDate = new Date(this.due_datetime).getTime()
    return now > dueDate
  }

  // Check if task is approaching due time (within 30 minutes)
  isApproachingDue(currentTime = new Date()) {
    if (!this.isTimeBased() || !this.due_datetime || this.isCompleted()) {
      return false
    }
    
    const now = currentTime.getTime()
    const dueDate = new Date(this.due_datetime).getTime()
    const timeDiff = dueDate - now
    
    // Within 30 minutes and still in the future
    return timeDiff > 0 && timeDiff <= (30 * 60 * 1000)
  }

  // Check if task is scheduled (has future due date, not approaching)
  isScheduled(currentTime = new Date()) {
    if (!this.isTimeBased() || !this.due_datetime) {
      return false
    }
    
    const now = currentTime.getTime()
    const dueDate = new Date(this.due_datetime).getTime()
    const timeDiff = dueDate - now
    
    // In the future and not approaching (more than 30 minutes away)
    return timeDiff > (30 * 60 * 1000)
  }

  // Get color state based on time thresholds
  getColorState(currentTime = new Date()) {
    if (!this.isTimeBased() || !this.due_datetime || this.isCompleted()) {
      return 'default'
    }
    
    const now = currentTime.getTime()
    const dueDate = new Date(this.due_datetime).getTime()
    const timeDiff = dueDate - now

    // Task is overdue
    if (timeDiff < 0) {
      const overdueTime = Math.abs(timeDiff)
      
      // Red: 1 hour or more past due
      if (overdueTime >= (60 * 60 * 1000)) {
        return 'red'
      }
      
      // Orange: just overdue (less than 1 hour)
      return 'orange'
    }

    // Task is approaching due (within 30 minutes)
    if (timeDiff <= (30 * 60 * 1000)) {
      return 'orange'
    }
    
    return 'default'
  }

  // Get status indicator for time-based tasks
  getStatusIndicator(currentTime = new Date()) {
    if (!this.isTimeBased()) {
      return null
    }

    if (this.isOverdue(currentTime)) {
      return 'overdue'
    }

    if (this.isApproachingDue(currentTime)) {
      return 'approaching'
    }

    if (this.isScheduled(currentTime)) {
      return 'scheduled'
    }

    return null
  }

  // Check if task should be auto-bumped to top due to being overdue
  shouldAutoBump(currentTime = new Date()) {
    return this.isOverdue(currentTime) && !this.isCompleted()
  }

  // Check if task should auto-revert to "To Do" status when overdue
  shouldAutoRevertToTodo(currentTime = new Date()) {
    return this.isOverdue(currentTime) && 
           !this.isCompleted() && 
           this.status !== TaskStatus.TODO
  }

  // Get time remaining in human-readable format
  getTimeRemaining(currentTime = new Date()) {
    if (!this.isTimeBased() || !this.due_datetime) {
      return null
    }

    const now = currentTime.getTime()
    const dueTime = new Date(this.due_datetime).getTime()
    const timeDiff = dueTime - now

    const isOverdue = timeDiff < 0
    const absTimeDiff = Math.abs(timeDiff)

    const days = Math.floor(absTimeDiff / (24 * 60 * 60 * 1000))
    const hours = Math.floor((absTimeDiff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000))
    const minutes = Math.floor((absTimeDiff % (60 * 60 * 1000)) / (60 * 1000))

    let timeString = ''
    
    if (days > 0) {
      timeString = `${days}d ${hours}h`
    } else if (hours > 0) {
      timeString = `${hours}h ${minutes}m`
    } else {
      timeString = `${minutes}m`
    }

    return {
      isOverdue,
      timeString,
      totalMinutes: Math.floor(absTimeDiff / (60 * 1000))
    }
  }

  // Archive task
  archive() {
    this.archived = true
    this.updated_at = new Date().toISOString()
    this.history.push(new History({
      task_id: this.id,
      event_type: 'archived',
      from: 'active',
      to: 'archived'
    }))
    return this
  }

  // Restore task from archive
  restore() {
    this.archived = false
    this.updated_at = new Date().toISOString()
    this.history.push(new History({
      task_id: this.id,
      event_type: 'restored',
      from: 'archived',
      to: 'active'
    }))
    return this
  }

  // Soft delete task
  delete() {
    this.deleted = true
    this.updated_at = new Date().toISOString()
    this.history.push(new History({
      task_id: this.id,
      event_type: 'deleted',
      from: 'active',
      to: 'deleted'
    }))
    return this
  }

  // Convert to plain object for JSON serialization
  toJSON() {
    return {
      id: this.id,
      project_id: this.project_id,
      type: this.type,
      title: this.title,
      description: this.description,
      tags: this.tags,
      priority: this.priority,
      status: this.status,
      due_datetime: this.due_datetime,
      recurrence: this.recurrence ? this.recurrence.toJSON() : null,
      subtasks: this.subtasks.map(st => st.toJSON()),
      archived: this.archived,
      deleted: this.deleted,
      assignee: this.assignee,
      created_at: this.created_at,
      updated_at: this.updated_at,
      history: this.history.map(h => h.toJSON())
    }
  }

  // Create from plain object (for JSON import)
  static fromJSON(data) {
    return new Task(data)
  }

  // Validation
  static validate(data) {
    const errors = []
    
    if (!data.title || typeof data.title !== 'string' || data.title.trim().length === 0) {
      errors.push('Title is required and must be a non-empty string')
    }
    
    if (!data.project_id || typeof data.project_id !== 'string') {
      errors.push('Project ID is required and must be a string')
    }
    
    // Validate type (use default if not provided)
    const type = data.type || TaskType.PRIORITY
    if (!Object.values(TaskType).includes(type)) {
      errors.push(`Type must be one of: ${Object.values(TaskType).join(', ')}`)
    }
    
    // Validate status (use default if not provided)
    const status = data.status || TaskStatus.TODO
    if (!Object.values(TaskStatus).includes(status)) {
      errors.push(`Status must be one of: ${Object.values(TaskStatus).join(', ')}`)
    }
    
    // Validate priority for priority-based tasks (use default if not provided)
    if (type === TaskType.PRIORITY) {
      const priority = data.priority || Priority.MEDIUM
      if (!Object.values(Priority).includes(priority)) {
        errors.push(`Priority must be one of: ${Object.values(Priority).join(', ')}`)
      }
    }
    
    if (data.due_datetime && isNaN(new Date(data.due_datetime).getTime())) {
      errors.push('Due datetime must be a valid ISO 8601 date string')
    }
    
    if (data.tags && !Array.isArray(data.tags)) {
      errors.push('Tags must be an array')
    }
    
    if (data.subtasks && !Array.isArray(data.subtasks)) {
      errors.push('Subtasks must be an array')
    }
    
    if (data.history && !Array.isArray(data.history)) {
      errors.push('History must be an array')
    }
    
    return {
      isValid: errors.length === 0,
      errors
    }
  }
}
