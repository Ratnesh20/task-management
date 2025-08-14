import React, { useState } from 'react'
import { TaskStatus } from '../models/types.js'
import { format } from 'date-fns'
import SubtaskForm from './SubtaskForm.jsx'
import './SubtaskItem.css'

export default function SubtaskItem({
  subtask,
  isEditing,
  onToggleStatus,
  onEdit,
  onUpdate,
  onDelete,
  onCancelEdit,
  currentTime = new Date(),
  readOnly = false
}) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const isCompleted = subtask.status === TaskStatus.COMPLETED
  const isOverdue = subtask.isOverdue && subtask.isOverdue()
  
  // Format due date for display
  const formatDueDate = (dateString) => {
    if (!dateString) return null
    
    try {
      const date = new Date(dateString)
      const now = new Date(currentTime)
      
      // Check if it's today
      if (date.toDateString() === now.toDateString()) {
        return `Today ${format(date, 'h:mm a')}`
      }
      
      // Check if it's tomorrow
      const tomorrow = new Date(now)
      tomorrow.setDate(tomorrow.getDate() + 1)
      if (date.toDateString() === tomorrow.toDateString()) {
        return `Tomorrow ${format(date, 'h:mm a')}`
      }
      
      // Check if it's this week
      const weekFromNow = new Date(now)
      weekFromNow.setDate(weekFromNow.getDate() + 7)
      if (date < weekFromNow) {
        return format(date, 'EEE h:mm a')
      }
      
      return format(date, 'MMM d, h:mm a')
    } catch {
      return 'Invalid date'
    }
  }

  // Handle delete confirmation
  const handleDeleteClick = () => {
    if (showDeleteConfirm) {
      onDelete()
      setShowDeleteConfirm(false)
    } else {
      setShowDeleteConfirm(true)
    }
  }

  // Handle update from form
  const handleFormSubmit = (updates) => {
    onUpdate(updates)
  }

  const dueDateDisplay = formatDueDate(subtask.due_datetime)
  
  const itemClasses = [
    'subtask-item',
    isCompleted ? 'completed' : '',
    isOverdue ? 'overdue' : '',
    isEditing ? 'editing' : ''
  ].filter(Boolean).join(' ')

  if (isEditing && !readOnly) {
    return (
      <div className={itemClasses}>
        <SubtaskForm
          initialData={subtask}
          onSubmit={handleFormSubmit}
          onCancel={onCancelEdit}
          submitLabel="Update Subtask"
        />
      </div>
    )
  }

  return (
    <div className={itemClasses}>
      <div className="subtask-content">
        {/* Checkbox */}
        <button
          className={`subtask-checkbox ${isCompleted ? 'checked' : ''}`}
          onClick={onToggleStatus}
          disabled={readOnly}
          title={isCompleted ? 'Mark as incomplete' : 'Mark as complete'}
        >
          {isCompleted && <span className="checkmark">✓</span>}
        </button>

        {/* Subtask Details */}
        <div className="subtask-details">
          <div className="subtask-title-row">
            <span className={`subtask-title ${isCompleted ? 'completed-text' : ''}`}>
              {subtask.title}
            </span>
            
            {/* Status Badge */}
            <span className={`subtask-status-badge ${subtask.status.toLowerCase().replace(/ /g, '-')}`}>
              {subtask.status}
            </span>
          </div>

          {/* Due Date and Meta Info */}
          {(dueDateDisplay || isOverdue) && (
            <div className="subtask-meta">
              {dueDateDisplay && (
                <span className={`subtask-due-date ${isOverdue ? 'overdue' : ''}`}>
                  🕒 {dueDateDisplay}
                  {isOverdue && ' (Overdue)'}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        {!readOnly && (
          <div className="subtask-actions">
            <button
              className="subtask-action-btn edit-btn"
              onClick={onEdit}
              title="Edit subtask"
            >
              ✏️
            </button>
            
            <button
              className={`subtask-action-btn delete-btn ${showDeleteConfirm ? 'confirm' : ''}`}
              onClick={handleDeleteClick}
              onBlur={() => setShowDeleteConfirm(false)}
              title={showDeleteConfirm ? 'Click again to confirm delete' : 'Delete subtask'}
            >
              {showDeleteConfirm ? '⚠️' : '🗑️'}
            </button>
          </div>
        )}
      </div>

      {/* Delete Confirmation */}
      {showDeleteConfirm && (
        <div className="delete-confirmation">
          <span>Delete this subtask?</span>
          <button 
            className="confirm-delete-btn"
            onClick={handleDeleteClick}
          >
            Yes, Delete
          </button>
          <button 
            className="cancel-delete-btn"
            onClick={() => setShowDeleteConfirm(false)}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  )
}
