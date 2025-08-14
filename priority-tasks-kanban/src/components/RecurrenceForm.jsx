import React, { useState, useEffect } from 'react'
import { RecurrenceType } from '../models/types.js'
import { Recurrence } from '../models/Recurrence.js'
import { format, addDays, addWeeks, addMonths } from 'date-fns'
import './RecurrenceForm.css'

export default function RecurrenceForm({
  recurrence = null,
  onSave,
  onCancel,
  onRemove,
  taskDueDate = null
}) {
  const [formData, setFormData] = useState({
    type: RecurrenceType.DAILY,
    interval: 1,
    endDate: '',
    endType: 'never' // 'never', 'date', 'count'
  })

  const [preview, setPreview] = useState([])
  const [showPreview, setShowPreview] = useState(false)

  // Initialize form data
  useEffect(() => {
    if (recurrence) {
      setFormData({
        type: recurrence.type,
        interval: recurrence.interval,
        endDate: recurrence.end_date ? format(new Date(recurrence.end_date), 'yyyy-MM-dd') : '',
        endType: recurrence.end_date ? 'date' : 'never'
      })
    }
  }, [recurrence])

  // Generate preview when form data changes
  useEffect(() => {
    generatePreview()
  }, [formData, taskDueDate])

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const generatePreview = () => {
    if (!taskDueDate) return

    try {
      const tempRecurrence = new Recurrence({
        type: formData.type,
        interval: formData.interval,
        end_date: formData.endType === 'date' && formData.endDate ? 
          new Date(formData.endDate).toISOString() : null
      })

      const startDate = new Date(taskDueDate)
      const endDate = addMonths(startDate, 3) // Show 3 months ahead
      const occurrences = tempRecurrence.getOccurrencesBetween(startDate, endDate, 10)
      
      setPreview(occurrences.slice(0, 8)) // Show first 8 occurrences
    } catch (error) {
      console.error('Error generating preview:', error)
      setPreview([])
    }
  }

  const handleSave = () => {
    try {
      const recurrenceData = {
        type: formData.type,
        interval: formData.interval,
        end_date: formData.endType === 'date' && formData.endDate ? 
          new Date(formData.endDate).toISOString() : null
      }

      const newRecurrence = recurrence ? 
        recurrence.update(recurrenceData) : 
        new Recurrence(recurrenceData)

      if (onSave) {
        onSave(newRecurrence)
      }
    } catch (error) {
      console.error('Error saving recurrence:', error)
    }
  }

  const handleRemove = () => {
    if (onRemove) {
      onRemove()
    }
  }

  const getTypeDescription = (type) => {
    switch (type) {
      case RecurrenceType.DAILY:
        return 'Every day'
      case RecurrenceType.WEEKLY:
        return 'Every week'
      case RecurrenceType.MONTHLY:
        return 'Every month'
      case RecurrenceType.WEEKDAYS_ONLY:
        return 'Weekdays only (Mon-Fri)'
      case RecurrenceType.EVERY_N_DAYS:
        return 'Every N days'
      case RecurrenceType.EVERY_N_WEEKS:
        return 'Every N weeks'
      default:
        return 'Custom'
    }
  }

  const getIntervalLabel = (type) => {
    switch (type) {
      case RecurrenceType.DAILY:
      case RecurrenceType.EVERY_N_DAYS:
        return 'days'
      case RecurrenceType.WEEKLY:
      case RecurrenceType.EVERY_N_WEEKS:
        return 'weeks'
      case RecurrenceType.MONTHLY:
        return 'months'
      default:
        return 'intervals'
    }
  }

  const showIntervalInput = () => {
    return [
      RecurrenceType.DAILY,
      RecurrenceType.WEEKLY,
      RecurrenceType.MONTHLY,
      RecurrenceType.EVERY_N_DAYS,
      RecurrenceType.EVERY_N_WEEKS
    ].includes(formData.type)
  }

  return (
    <div className="recurrence-form">
      <div className="form-header">
        <h3>🔄 Recurring Task</h3>
        <p>Set up a recurring schedule for this task</p>
      </div>

      <div className="form-section">
        <label className="form-label">Repeat Pattern</label>
        <select
          value={formData.type}
          onChange={(e) => handleInputChange('type', e.target.value)}
          className="form-select"
        >
          <option value={RecurrenceType.DAILY}>Daily</option>
          <option value={RecurrenceType.WEEKLY}>Weekly</option>
          <option value={RecurrenceType.MONTHLY}>Monthly</option>
          <option value={RecurrenceType.WEEKDAYS_ONLY}>Weekdays Only</option>
          <option value={RecurrenceType.EVERY_N_DAYS}>Every N Days</option>
          <option value={RecurrenceType.EVERY_N_WEEKS}>Every N Weeks</option>
        </select>
        <div className="form-help">
          {getTypeDescription(formData.type)}
        </div>
      </div>

      {showIntervalInput() && (
        <div className="form-section">
          <label className="form-label">
            Repeat every
          </label>
          <div className="interval-input">
            <input
              type="number"
              min="1"
              max="365"
              value={formData.interval}
              onChange={(e) => handleInputChange('interval', parseInt(e.target.value) || 1)}
              className="form-input interval-number"
            />
            <span className="interval-label">{getIntervalLabel(formData.type)}</span>
          </div>
        </div>
      )}

      <div className="form-section">
        <label className="form-label">End Recurrence</label>
        <div className="end-options">
          <label className="radio-option">
            <input
              type="radio"
              name="endType"
              value="never"
              checked={formData.endType === 'never'}
              onChange={(e) => handleInputChange('endType', e.target.value)}
            />
            <span>Never</span>
          </label>
          <label className="radio-option">
            <input
              type="radio"
              name="endType"
              value="date"
              checked={formData.endType === 'date'}
              onChange={(e) => handleInputChange('endType', e.target.value)}
            />
            <span>On date</span>
          </label>
        </div>
        
        {formData.endType === 'date' && (
          <input
            type="date"
            value={formData.endDate}
            onChange={(e) => handleInputChange('endDate', e.target.value)}
            className="form-input"
            min={taskDueDate ? format(new Date(taskDueDate), 'yyyy-MM-dd') : ''}
          />
        )}
      </div>

      {taskDueDate && (
        <div className="form-section">
          <div className="preview-header">
            <button
              type="button"
              className="preview-toggle"
              onClick={() => setShowPreview(!showPreview)}
            >
              {showPreview ? '🔽' : '▶️'} Preview Next Occurrences
            </button>
          </div>
          
          {showPreview && (
            <div className="preview-list">
              {preview.length > 0 ? (
                <>
                  {preview.map((date, index) => (
                    <div key={index} className="preview-item">
                      <span className="preview-date">
                        {format(date, 'EEE, MMM d, yyyy')}
                      </span>
                      <span className="preview-time">
                        {format(date, 'h:mm a')}
                      </span>
                    </div>
                  ))}
                  {preview.length >= 8 && (
                    <div className="preview-more">
                      ... and more
                    </div>
                  )}
                </>
              ) : (
                <div className="preview-empty">
                  No occurrences to preview
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="form-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onCancel}
        >
          Cancel
        </button>
        
        {recurrence && (
          <button
            type="button"
            className="btn btn-danger"
            onClick={handleRemove}
          >
            Remove Recurrence
          </button>
        )}
        
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleSave}
        >
          {recurrence ? 'Update Recurrence' : 'Add Recurrence'}
        </button>
      </div>
    </div>
  )
}
