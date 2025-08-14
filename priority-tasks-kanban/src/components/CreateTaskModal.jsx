import React, { useState } from 'react'
import { dataService } from '../services/DataService.js'
import { TaskType, Priority, TaskStatus } from '../models/types.js'
import './CreateTaskModal.css'

export default function CreateTaskModal({ projectId, onClose, onTaskCreated }) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: TaskType.PRIORITY,
    priority: Priority.MEDIUM,
    due_datetime: '',
    tags: ''
  })
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
  }

  const validateForm = () => {
    const newErrors = {}

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required'
    }

    if (formData.type === TaskType.TIME && !formData.due_datetime) {
      newErrors.due_datetime = 'Due date/time is required for time-based tasks'
    }

    if (formData.due_datetime) {
      const dueDate = new Date(formData.due_datetime)
      if (isNaN(dueDate.getTime())) {
        newErrors.due_datetime = 'Invalid date/time format'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    setIsSubmitting(true)

    try {
      const taskData = {
        project_id: projectId,
        title: formData.title.trim(),
        description: formData.description.trim(),
        type: formData.type,
        status: TaskStatus.TODO, // Explicitly set default status
        tags: formData.tags ? formData.tags.split(',').map(tag => tag.trim()).filter(Boolean) : []
      }

      if (formData.type === TaskType.PRIORITY) {
        taskData.priority = formData.priority
      }

      if (formData.due_datetime) {
        taskData.due_datetime = new Date(formData.due_datetime).toISOString()
      }

      dataService.createTask(taskData)
      onTaskCreated()
    } catch (error) {
      setErrors({ submit: error.message })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  return (
    <div className="modal-backdrop" onClick={handleBackdropClick}>
      <div className="modal-content">
        <div className="modal-header">
          <h2>Create New Task</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit} className="task-form">
          <div className="form-group">
            <label htmlFor="title">Title *</label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              className={errors.title ? 'error' : ''}
              placeholder="Enter task title"
              autoFocus
            />
            {errors.title && <span className="error-message">{errors.title}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Enter task description (optional)"
              rows="3"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="type">Task Type</label>
              <select
                id="type"
                name="type"
                value={formData.type}
                onChange={handleChange}
              >
                <option value={TaskType.PRIORITY}>Priority-based</option>
                <option value={TaskType.TIME}>Time-based</option>
              </select>
            </div>

            {formData.type === TaskType.PRIORITY && (
              <div className="form-group">
                <label htmlFor="priority">Priority</label>
                <select
                  id="priority"
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                >
                  <option value={Priority.HIGH}>High</option>
                  <option value={Priority.MEDIUM}>Medium</option>
                  <option value={Priority.LOW}>Low</option>
                </select>
              </div>
            )}
          </div>

          {formData.type === TaskType.TIME && (
            <div className="form-group">
              <label htmlFor="due_datetime">Due Date & Time *</label>
              <input
                type="datetime-local"
                id="due_datetime"
                name="due_datetime"
                value={formData.due_datetime}
                onChange={handleChange}
                className={errors.due_datetime ? 'error' : ''}
              />
              {errors.due_datetime && <span className="error-message">{errors.due_datetime}</span>}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="tags">Tags</label>
            <input
              type="text"
              id="tags"
              name="tags"
              value={formData.tags}
              onChange={handleChange}
              placeholder="Enter tags separated by commas"
            />
            <small className="form-help">Separate multiple tags with commas</small>
          </div>

          {errors.submit && (
            <div className="error-message submit-error">{errors.submit}</div>
          )}

          <div className="form-actions">
            <button type="button" onClick={onClose} className="cancel-btn">
              Cancel
            </button>
            <button 
              type="submit" 
              className="submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
