import React, { useState, useEffect } from 'react'
import { format } from 'date-fns'
import { TaskType, TaskStatus, Priority } from '../models/types.js'
import { dataService } from '../services/DataService.js'
import { recurrenceManager } from '../services/RecurrenceManager.js'
import SubtaskList from './SubtaskList.jsx'
import RecurrenceForm from './RecurrenceForm.jsx'
import SeriesVisualization from './SeriesVisualization.jsx'
import './TaskDetail.css'

export default function TaskDetail({ 
  task, 
  onClose, 
  onTaskUpdate, 
  onTaskDelete,
  currentTime = new Date(),
  readOnly = false 
}) {
  const [subtasks, setSubtasks] = useState([])
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showRecurrenceForm, setShowRecurrenceForm] = useState(false)
  const [showSeriesVisualization, setShowSeriesVisualization] = useState(false)

  // Load subtasks
  useEffect(() => {
    if (task) {
      loadSubtasks()
    }
  }, [task])

  const loadSubtasks = async () => {
    try {
      setLoading(true)
      const taskSubtasks = task.subtasks || []
      setSubtasks(taskSubtasks)
    } catch (err) {
      setError('Failed to load subtasks')
      console.error('Error loading subtasks:', err)
    } finally {
      setLoading(false)
    }
  }

  // Initialize edit data
  useEffect(() => {
    if (task && isEditing) {
      setEditData({
        title: task.title,
        description: task.description || '',
        status: task.status,
        priority: task.priority || Priority.MEDIUM,
        due_datetime: task.due_datetime 
          ? new Date(task.due_datetime).toISOString().slice(0, 16)
          : '',
        tags: task.tags ? task.tags.join(', ') : ''
      })
    }
  }, [task, isEditing])

  // Handle subtask operations
  const handleSubtaskCreate = async (subtaskData) => {
    try {
      const updatedTask = dataService.addSubtask(task.id, subtaskData)
      setSubtasks(updatedTask.subtasks)
      
      if (onTaskUpdate) {
        onTaskUpdate(updatedTask)
      }
    } catch (err) {
      console.error('Error creating subtask:', err)
      setError('Failed to create subtask')
    }
  }

  const handleSubtaskUpdate = async (subtaskId, updates) => {
    try {
      const updatedTask = dataService.updateSubtask(task.id, subtaskId, updates)
      setSubtasks(updatedTask.subtasks)
      
      if (onTaskUpdate) {
        onTaskUpdate(updatedTask)
      }
    } catch (err) {
      console.error('Error updating subtask:', err)
      setError('Failed to update subtask')
    }
  }

  const handleSubtaskDelete = async (subtaskId) => {
    try {
      const updatedTask = dataService.removeSubtask(task.id, subtaskId)
      setSubtasks(updatedTask.subtasks)
      
      if (onTaskUpdate) {
        onTaskUpdate(updatedTask)
      }
    } catch (err) {
      console.error('Error deleting subtask:', err)
      setError('Failed to delete subtask')
    }
  }

  // Handle recurrence operations
  const handleRecurrenceSave = (recurrence) => {
    try {
      const updatedTask = dataService.updateTask(task.id, { recurrence })
      
      if (onTaskUpdate) {
        onTaskUpdate(updatedTask)
      }
      
      setShowRecurrenceForm(false)
    } catch (err) {
      console.error('Error saving recurrence:', err)
      setError('Failed to save recurrence')
    }
  }

  const handleRecurrenceRemove = () => {
    try {
      const updatedTask = dataService.updateTask(task.id, { recurrence: null })
      
      if (onTaskUpdate) {
        onTaskUpdate(updatedTask)
      }
      
      setShowRecurrenceForm(false)
    } catch (err) {
      console.error('Error removing recurrence:', err)
      setError('Failed to remove recurrence')
    }
  }

  const handleSkipOccurrence = (seriesId, occurrenceDate) => {
    // This will be handled by the RecurrenceManager
    console.log('Skipping occurrence:', seriesId, occurrenceDate)
  }

  const handleUnskipOccurrence = (seriesId, occurrenceDate) => {
    // This will be handled by the RecurrenceManager
    console.log('Unskipping occurrence:', seriesId, occurrenceDate)
  }

  const handleCustomizeOccurrence = (seriesId, occurrenceDate, customizations) => {
    // This will be handled by the RecurrenceManager
    console.log('Customizing occurrence:', seriesId, occurrenceDate, customizations)
  }

  // Handle task editing
  const handleEditToggle = () => {
    setIsEditing(!isEditing)
    setError(null)
  }

  const handleEditChange = (e) => {
    const { name, value } = e.target
    setEditData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleEditSave = async () => {
    try {
      const updates = {
        title: editData.title.trim(),
        description: editData.description.trim(),
        status: editData.status,
        priority: editData.priority,
        due_datetime: editData.due_datetime 
          ? new Date(editData.due_datetime).toISOString()
          : null,
        tags: editData.tags 
          ? editData.tags.split(',').map(tag => tag.trim()).filter(Boolean)
          : []
      }

      const updatedTask = dataService.updateTask(task.id, updates)
      
      if (onTaskUpdate) {
        onTaskUpdate(updatedTask)
      }
      
      setIsEditing(false)
    } catch (err) {
      console.error('Error updating task:', err)
      setError('Failed to update task')
    }
  }

  const handleEditCancel = () => {
    setIsEditing(false)
    setError(null)
  }

  // Handle task deletion
  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this task? This action cannot be undone.')) {
      try {
        dataService.deleteTask(task.id)
        
        if (onTaskDelete) {
          onTaskDelete(task.id)
        }
        
        onClose()
      } catch (err) {
        console.error('Error deleting task:', err)
        setError('Failed to delete task')
      }
    }
  }

  // Format dates for display
  const formatDate = (dateString) => {
    if (!dateString) return 'Not set'
    
    try {
      const date = new Date(dateString)
      return format(date, 'PPP p') // e.g., "January 1, 2024 at 2:30 PM"
    } catch {
      return 'Invalid date'
    }
  }

  if (!task) {
    return null
  }

  const isTimeBasedTask = task.type === TaskType.TIME
  const isPriorityTask = task.type === TaskType.PRIORITY
  const isOverdue = task.isOverdue && task.isOverdue()

  return (
    <div className="task-detail-overlay" onClick={onClose}>
      <div className="task-detail-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="task-detail-header">
          <div className="task-detail-title-section">
            {isEditing ? (
              <input
                type="text"
                name="title"
                value={editData.title}
                onChange={handleEditChange}
                className="task-title-edit"
                placeholder="Task title..."
              />
            ) : (
              <h2 className="task-detail-title">{task.title}</h2>
            )}
            
            <div className="task-badges">
              <span className={`task-type-badge ${task.type.toLowerCase()}`}>
                {task.type === TaskType.TIME ? '⏰ Time' : '⭐ Priority'}
              </span>
              
              <span className={`task-status-badge ${task.status.toLowerCase().replace(/ /g, '-')}`}>
                {task.status}
              </span>
              
              {isPriorityTask && task.priority && (
                <span className={`priority-badge ${task.priority.toLowerCase()}`}>
                  {task.priority} Priority
                </span>
              )}
              
              {isOverdue && (
                <span className="overdue-badge">Overdue</span>
              )}
            </div>
          </div>

          <div className="task-detail-actions">
            {!readOnly && (
              <>
                {isEditing ? (
                  <>
                    <button className="save-btn" onClick={handleEditSave}>
                      Save
                    </button>
                    <button className="cancel-btn" onClick={handleEditCancel}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <button className="edit-btn" onClick={handleEditToggle}>
                      Edit
                    </button>
                    <button className="delete-btn" onClick={handleDelete}>
                      Delete
                    </button>
                  </>
                )}
              </>
            )}
            
            <button className="close-btn" onClick={onClose}>
              ×
            </button>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="error-banner">
            {error}
            <button onClick={() => setError(null)}>×</button>
          </div>
        )}

        {/* Content */}
        <div className="task-detail-content">
          {/* Description */}
          <div className="task-detail-section">
            <h3>Description</h3>
            {isEditing ? (
              <textarea
                name="description"
                value={editData.description}
                onChange={handleEditChange}
                className="task-description-edit"
                placeholder="Task description..."
                rows={4}
              />
            ) : (
              <p className="task-description">
                {task.description || 'No description provided.'}
              </p>
            )}
          </div>

          {/* Task Details */}
          <div className="task-detail-section">
            <h3>Details</h3>
            <div className="task-details-grid">
              {/* Status */}
              <div className="detail-item">
                <label>Status</label>
                {isEditing ? (
                  <select
                    name="status"
                    value={editData.status}
                    onChange={handleEditChange}
                    className="detail-select"
                  >
                    <option value={TaskStatus.TODO}>To Do</option>
                    <option value={TaskStatus.IN_PROGRESS}>In Progress</option>
                    <option value={TaskStatus.COMPLETED}>Completed</option>
                  </select>
                ) : (
                  <span className="detail-value">{task.status}</span>
                )}
              </div>

              {/* Priority (for priority tasks) */}
              {isPriorityTask && (
                <div className="detail-item">
                  <label>Priority</label>
                  {isEditing ? (
                    <select
                      name="priority"
                      value={editData.priority}
                      onChange={handleEditChange}
                      className="detail-select"
                    >
                      <option value={Priority.LOW}>Low</option>
                      <option value={Priority.MEDIUM}>Medium</option>
                      <option value={Priority.HIGH}>High</option>
                    </select>
                  ) : (
                    <span className="detail-value">{task.priority} Priority</span>
                  )}
                </div>
              )}

              {/* Due Date (for time tasks) */}
              {isTimeBasedTask && (
                <div className="detail-item">
                  <label>Due Date</label>
                  {isEditing ? (
                    <input
                      type="datetime-local"
                      name="due_datetime"
                      value={editData.due_datetime}
                      onChange={handleEditChange}
                      className="detail-input"
                    />
                  ) : (
                    <span className={`detail-value ${isOverdue ? 'overdue' : ''}`}>
                      {formatDate(task.due_datetime)}
                    </span>
                  )}
                </div>
              )}

              {/* Recurrence (for time tasks) */}
              {isTimeBasedTask && !readOnly && (
                <div className="detail-item full-width">
                  <label>Recurrence</label>
                  <div className="recurrence-section">
                    {task.recurrence ? (
                      <div className="recurrence-display">
                        <div className="recurrence-info">
                          <span className="recurrence-description">
                            🔄 {task.recurrence.getDetailedDescription()}
                          </span>
                          <div className="recurrence-actions">
                            <button
                              type="button"
                              className="btn-link"
                              onClick={() => setShowSeriesVisualization(true)}
                            >
                              📅 View Series
                            </button>
                            <button
                              type="button"
                              className="btn-link"
                              onClick={() => setShowRecurrenceForm(true)}
                            >
                              ✏️ Edit
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="no-recurrence">
                        <span className="no-recurrence-text">No recurrence set</span>
                        <button
                          type="button"
                          className="btn-link"
                          onClick={() => setShowRecurrenceForm(true)}
                        >
                          🔄 Add Recurrence
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Created Date */}
              <div className="detail-item">
                <label>Created</label>
                <span className="detail-value">{formatDate(task.created_at)}</span>
              </div>

              {/* Updated Date */}
              <div className="detail-item">
                <label>Last Updated</label>
                <span className="detail-value">{formatDate(task.updated_at)}</span>
              </div>

              {/* Tags */}
              <div className="detail-item full-width">
                <label>Tags</label>
                {isEditing ? (
                  <input
                    type="text"
                    name="tags"
                    value={editData.tags}
                    onChange={handleEditChange}
                    className="detail-input"
                    placeholder="Enter tags separated by commas..."
                  />
                ) : (
                  <div className="task-tags">
                    {task.tags && task.tags.length > 0 ? (
                      task.tags.map((tag, index) => (
                        <span key={index} className="task-tag">
                          {tag}
                        </span>
                      ))
                    ) : (
                      <span className="detail-value">No tags</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Subtasks */}
          {!loading && (
            <div className="task-detail-section">
              <SubtaskList
                task={task}
                subtasks={subtasks}
                onSubtaskCreate={handleSubtaskCreate}
                onSubtaskUpdate={handleSubtaskUpdate}
                onSubtaskDelete={handleSubtaskDelete}
                currentTime={currentTime}
                readOnly={readOnly}
              />
            </div>
          )}

          {loading && (
            <div className="loading-subtasks">
              Loading subtasks...
            </div>
          )}
        </div>
      </div>

      {/* Recurrence Form Modal */}
      {showRecurrenceForm && (
        <div className="modal-overlay" onClick={() => setShowRecurrenceForm(false)}>
          <div className="modal-content recurrence-modal" onClick={(e) => e.stopPropagation()}>
            <RecurrenceForm
              recurrence={task.recurrence}
              taskDueDate={task.due_datetime}
              onSave={handleRecurrenceSave}
              onCancel={() => setShowRecurrenceForm(false)}
              onRemove={handleRecurrenceRemove}
            />
          </div>
        </div>
      )}

      {/* Series Visualization Modal */}
      {showSeriesVisualization && task.recurrence && (
        <div className="modal-overlay" onClick={() => setShowSeriesVisualization(false)}>
          <div className="modal-content series-modal" onClick={(e) => e.stopPropagation()}>
            <SeriesVisualization
              task={task}
              onSkipOccurrence={handleSkipOccurrence}
              onUnskipOccurrence={handleUnskipOccurrence}
              onCustomizeOccurrence={handleCustomizeOccurrence}
              onClose={() => setShowSeriesVisualization(false)}
            />
          </div>
        </div>
      )}
    </div>
  )
}
