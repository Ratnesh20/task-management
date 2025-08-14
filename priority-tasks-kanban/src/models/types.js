// Core type definitions and enums

export const TaskType = {
  TIME: 'time',
  PRIORITY: 'priority'
}

export const TaskStatus = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed'
}

export const Priority = {
  HIGH: 'H',
  MEDIUM: 'M',
  LOW: 'L'
}

export const RecurrenceType = {
  DAILY: 'daily',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  WEEKDAYS_ONLY: 'weekdays-only',
  EVERY_N_DAYS: 'every-n-days',
  EVERY_N_WEEKS: 'every-n-weeks'
}

export const HistoryEventType = {
  STATUS_CHANGE: 'status_change',
  PROJECT_MOVE: 'project_move',
  PRIORITY_CHANGE: 'priority_change',
  DUE_DATE_CHANGE: 'due_date_change',
  CREATED: 'created',
  UPDATED: 'updated',
  ARCHIVED: 'archived',
  DELETED: 'deleted',
  RESTORED: 'restored'
}
