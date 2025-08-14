import React, { useState, useEffect } from 'react'
import { TaskStatus } from '../models/types.js'
import { Subtask } from '../models/Subtask.js'
import './SubtaskForm.css'

export default function SubtaskForm({
  initialData = null,
  onSubmit,
  onCancel,
  submitLabel = 'Add Subtask'
}) {
  const [formData, setFormData] = useState({
    title: '',
    status: TaskStatus.TODO,
    due_datetime: ''
  })
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Initialize form data
  useEffect(() => {
    if (initialData) {
      setFormData({
        title: initialData.title || '',
        status: initialData.status || TaskStatus.TODO,
        due_datetime: initialData.due_datetime 
          ? new Date(initialData.due_datetime).toISOString().slice(0, 16)
          : ''
      })
    }
  }, [initialData])

  // Handle input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: null
      }))
    }
  }

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (isSubmitting) return
    
    // Validate form
    const newErrors = {}
    
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required'
    }
    
    if (formData.due_datetime && isNaN(new Date(formData.due_datetime).getTime())) {
      newErrors.due_datetime = 'Invalid date format'
    }
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }
    
    setIsSubmitting(true)
    
    try {
      // Prepare subtask data
      const subtaskData = {
        title: formData.title.trim(),
        status: formData.status,
        due_datetime: formData.due_datetime 
          ? new Date(formData.due_datetime).toISOString()
          : null
      }
      
      // Validate using Subtask model
      const validation = Subtask.validate({
        ...subtaskData,
        task_id: 'temp' // Required for validation but will be set by parent
      })
      
      if (!validation.isValid) {
        setErrors({ submit: validation.errors.join(', ') })
        return
      }
      
      // Submit the form
      await onSubmit(subtaskData)
      
      // Reset form if this is a create form (no initialData)
      if (!initialData) {
        setFormData({
          title: '',
          status: TaskStatus.TODO,
          due_datetime: ''
        })
      }
      
    } catch (error) {
      setErrors({ submit: error.message })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle cancel
  const handleCancel = () => {
    if (onCancel) {
      onCancel()
    }
  }

  return (
    <form className="subtask-form" onSubmit={handleSubmit}>
      <div className="subtask-form-content">
        {/* Title Input */}
        <div className="form-group">
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleInputChange}
            placeholder="Enter subtask title..."
            className={`form-input ${errors.title ? 'error' : ''}`}
            disabled={isSubmitting}
            autoFocus
          />
          {errors.title && (
            <span className="error-message">{errors.title}</span>
          )}
        </div>

        {/* Status and Due Date Row */}
        <div className="form-row">
          {/* Status Select */}
          <div className="form-group">
            <label htmlFor="status" className="form-label">Status</label>
            <select
              id="status"
              name="status"
              value={formData.status}
              onChange={handleInputChange}
              className="form-select"
              disabled={isSubmitting}
            >
              <option value={TaskStatus.TODO}>To Do</option>
              <option value={TaskStatus.IN_PROGRESS}>In Progress</option>
              <option value={TaskStatus.COMPLETED}>Completed</option>
            </select>
          </div>

          {/* Due Date Input */}
          <div className="form-group">
            <label htmlFor="due_datetime" className="form-label">Due Date (Optional)</label>
            <input
              type="datetime-local"
              id="due_datetime"
              name="due_datetime"
              value={formData.due_datetime}
              onChange={handleInputChange}
              className={`form-input ${errors.due_datetime ? 'error' : ''}`}
              disabled={isSubmitting}
            />
            {errors.due_datetime && (
              <span className="error-message">{errors.due_datetime}</span>
            )}
          </div>
        </div>

        {/* Submit Error */}
        {errors.submit && (
          <div className="error-message submit-error">
            {errors.submit}
          </div>
        )}

        {/* Form Actions */}
        <div className="form-actions">
          <button
            type="submit"
            className="submit-btn"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Saving...' : submitLabel}
          </button>
          
          <button
            type="button"
            className="cancel-btn"
            onClick={handleCancel}
            disabled={isSubmitting}
          >
            Cancel
          </button>
        </div>
      </div>
    </form>
  )
}
