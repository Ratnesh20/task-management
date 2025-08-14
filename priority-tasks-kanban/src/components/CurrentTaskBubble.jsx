import React from 'react'
import { getSurfacingReason } from '../utils/currentTaskLogic.js'
import { TaskType } from '../models/types.js'
import { getPriorityLabel, getPriorityClass } from '../utils/taskSorting.js'
import { format } from 'date-fns'
import './CurrentTaskBubble.css'

export default function CurrentTaskBubble({ 
  task, 
  allProjectTasks, 
  currentTime = new Date(),
  onClick 
}) {
  if (!task) {
    return null
  }

  const reason = getSurfacingReason(task, allProjectTasks, currentTime)
  const timeRemaining = task.getTimeRemaining && task.getTimeRemaining(currentTime)
  
  const formatDueDate = (dateString) => {
    try {
      const date = new Date(dateString)
      return format(date, 'MMM d, h:mm a')
    } catch {
      return 'Invalid date'
    }
  }

  const getReasonLabel = (reason) => {
    switch (reason) {
      case 'active_window':
        return 'Active Now'
      case 'earliest_overdue':
        return 'Overdue'
      case 'nearest_upcoming':
        return 'Up Next'
      case 'highest_priority':
        return 'High Priority'
      default:
        return 'Current'
    }
  }

  const getReasonClass = (reason) => {
    switch (reason) {
      case 'active_window':
        return 'active'
      case 'earliest_overdue':
        return 'overdue'
      case 'nearest_upcoming':
        return 'upcoming'
      case 'highest_priority':
        return 'priority'
      default:
        return 'default'
    }
  }

  return (
    <div 
      className={`current-task-bubble ${getReasonClass(reason)}`}
      onClick={onClick}
    >
      <div className="bubble-header">
        <div className="bubble-indicator">
          <span className="bubble-icon">⭐</span>
          <span className="bubble-label">{getReasonLabel(reason)}</span>
        </div>
        {task.type === TaskType.TIME && (
          <div className="bubble-time-info">
            {timeRemaining && (
              <span className={`time-remaining ${timeRemaining.isOverdue ? 'overdue' : ''}`}>
                {timeRemaining.isOverdue ? 'Overdue by' : 'Due in'} {timeRemaining.timeString}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="bubble-content">
        <h4 className="bubble-title">{task.title}</h4>
        
        {task.description && (
          <p className="bubble-description">{task.description}</p>
        )}

        <div className="bubble-meta">
          <div className="bubble-type">
            {task.type === TaskType.TIME && (
              <span className="type-badge time">⏰ Time-based</span>
            )}
            {task.type === TaskType.PRIORITY && (
              <span className={`type-badge priority ${getPriorityClass(task.priority)}`}>
                {getPriorityLabel(task.priority)} Priority
              </span>
            )}
          </div>

          {task.due_datetime && (
            <div className="bubble-due-date">
              <span className="due-label">Due:</span>
              <span className="due-time">
                {formatDueDate(task.due_datetime)}
              </span>
            </div>
          )}
        </div>

        {task.tags.length > 0 && (
          <div className="bubble-tags">
            {task.tags.slice(0, 3).map((tag, index) => (
              <span key={index} className="bubble-tag">
                {tag}
              </span>
            ))}
            {task.tags.length > 3 && (
              <span className="bubble-tag more">+{task.tags.length - 3}</span>
            )}
          </div>
        )}
      </div>

      <div className="bubble-footer">
        <span className="bubble-id">#{task.id.slice(-6)}</span>
        <span className="bubble-status">{task.status}</span>
      </div>
    </div>
  )
}
