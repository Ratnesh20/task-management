import React, { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { TaskType } from '../models/types.js'
import { getPriorityLabel, getPriorityClass } from '../utils/taskSorting.js'
import { format } from 'date-fns'
import './TaskCard.css'

export default function TaskCard({ 
  task, 
  isDragging = false, 
  currentTime = new Date(),
  isCurrentTask = false,
  onClick 
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isSortableDragging
  } = useSortable({ id: task.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging || isSortableDragging ? 0.5 : 1
  }

  const colorState = task.getColorState(currentTime)
  const isOverdue = task.isOverdue(currentTime)
  const isApproaching = task.isApproachingDue(currentTime)
  const isScheduled = task.isScheduled && task.isScheduled(currentTime)
  const statusIndicator = task.getStatusIndicator && task.getStatusIndicator(currentTime)
  const timeRemaining = task.getTimeRemaining && task.getTimeRemaining(currentTime)

  const formatDueDate = (dateString) => {
    try {
      const date = new Date(dateString)
      return format(date, 'MMM d, h:mm a')
    } catch {
      return 'Invalid date'
    }
  }

  const getSubtaskProgress = () => {
    const total = task.getTotalSubtasksCount()
    const completed = task.getCompletedSubtasksCount()
    return { total, completed }
  }

  const subtaskProgress = getSubtaskProgress()

  const [mouseDownTime, setMouseDownTime] = useState(null)
  const [mouseDownPosition, setMouseDownPosition] = useState(null)

  // Handle mouse down to track timing and position
  const handleMouseDown = (e) => {
    setMouseDownTime(Date.now())
    setMouseDownPosition({ x: e.clientX, y: e.clientY })
  }

  // Handle task click (for editing)
  const handleTaskClick = (e) => {
    // Don't trigger if clicking on interactive elements
    if (e.target.closest('button, a, input, select, textarea')) return
    
    // Don't trigger if clicking on drag handle
    if (e.target.closest('.drag-handle')) return
    
    // Check if this was a quick click (not a drag)
    const clickTime = Date.now()
    const timeDiff = mouseDownTime ? clickTime - mouseDownTime : 0
    
    // Check if mouse moved significantly (indicates drag)
    let mouseMoved = false
    if (mouseDownPosition) {
      const moveDistance = Math.sqrt(
        Math.pow(e.clientX - mouseDownPosition.x, 2) + 
        Math.pow(e.clientY - mouseDownPosition.y, 2)
      )
      mouseMoved = moveDistance > 5 // 5px threshold
    }
    
    // Only trigger click if it was quick and mouse didn't move much
    if (timeDiff < 200 && !mouseMoved && onClick) {
      e.preventDefault()
      e.stopPropagation()
      onClick(task)
    }
  }

  // Handle task double-click (alternative way to edit)
  const handleTaskDoubleClick = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (onClick) {
      onClick(task)
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`task-card ${colorState} ${task.type} ${isDragging ? 'dragging' : ''} ${statusIndicator ? statusIndicator : ''} ${isCurrentTask ? 'current-task' : ''}`}
      onMouseDown={handleMouseDown}
      onClick={handleTaskClick}
      onDoubleClick={handleTaskDoubleClick}
      title="Quick click to edit • Hold and drag to move"
    >
      <div className="task-header">
        <h4 className="task-title">{task.title}</h4>
        <div className="task-badges">
          {task.type === TaskType.TIME && (
            <span className="task-type-badge time">⏰</span>
          )}
          {task.type === TaskType.PRIORITY && (
            <span className={`priority-badge ${getPriorityClass(task.priority)}`}>
              {getPriorityLabel(task.priority)}
            </span>
          )}
          {isOverdue && (
            <span className="overdue-badge">Overdue</span>
          )}
          {/* Add a subtle edit indicator */}
          <span className="edit-indicator" title="Click to edit task">✏️</span>
          {isApproaching && !isOverdue && (
            <span className="approaching-badge">Due Soon</span>
          )}
          {isScheduled && (
            <span className="scheduled-badge">Scheduled</span>
          )}
        </div>
      </div>

      {task.description && (
        <p className="task-description">{task.description}</p>
      )}

      {task.due_datetime && (
        <div className="task-due-date">
          <div className="due-date-info">
            <span className="due-label">Due:</span>
            <span className={`due-time ${isOverdue ? 'overdue' : isApproaching ? 'approaching' : ''}`}>
              {formatDueDate(task.due_datetime)}
            </span>
          </div>
          {timeRemaining && (
            <div className="time-remaining">
              <span className={`time-remaining-text ${timeRemaining.isOverdue ? 'overdue' : ''}`}>
                {timeRemaining.isOverdue ? 'Overdue by' : 'Due in'} {timeRemaining.timeString}
              </span>
            </div>
          )}
        </div>
      )}

      {task.tags.length > 0 && (
        <div className="task-tags">
          {task.tags.map((tag, index) => (
            <span key={index} className="task-tag">
              {tag}
            </span>
          ))}
        </div>
      )}

      {subtaskProgress.total > 0 && (
        <div className="subtask-progress">
          <div className="progress-bar">
            <div 
              className="progress-fill"
              style={{ 
                width: `${(subtaskProgress.completed / subtaskProgress.total) * 100}%` 
              }}
            />
          </div>
          <span className="progress-text">
            {subtaskProgress.completed}/{subtaskProgress.total} subtasks
          </span>
        </div>
      )}

      <div className="task-footer">
        <div className="task-meta">
          <span className="task-id">#{task.id.slice(-6)}</span>
          <span className="task-created">
            {format(new Date(task.created_at), 'MMM d')}
          </span>
        </div>
        {task.type === TaskType.PRIORITY && (
          <div className="priority-indicator">
            <span className={`priority-dot ${getPriorityClass(task.priority)}`}></span>
          </div>
        )}
        {task.type === TaskType.TIME && statusIndicator && (
          <div className="status-indicator">
            <span className={`status-dot ${statusIndicator}`}></span>
          </div>
        )}
      </div>
    </div>
  )
}
