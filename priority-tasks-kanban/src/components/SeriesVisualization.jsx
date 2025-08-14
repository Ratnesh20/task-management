import React, { useState, useEffect } from 'react'
import { format, parseISO, addMonths } from 'date-fns'
import { TaskStatus } from '../models/types.js'
import { recurrenceManager } from '../services/RecurrenceManager.js'
import './SeriesVisualization.css'

export default function SeriesVisualization({
  task,
  onSkipOccurrence,
  onUnskipOccurrence,
  onCustomizeOccurrence,
  onClose
}) {
  const [visualization, setVisualization] = useState(null)
  const [selectedOccurrence, setSelectedOccurrence] = useState(null)
  const [showCustomizeModal, setShowCustomizeModal] = useState(false)
  const [customizationData, setCustomizationData] = useState({})

  useEffect(() => {
    if (task && task.recurrence) {
      loadVisualization()
    }
  }, [task])

  const loadVisualization = () => {
    const startDate = new Date(task.due_datetime)
    const endDate = addMonths(startDate, 6) // Show 6 months ahead
    
    const viz = recurrenceManager.getSeriesVisualization(task, startDate, endDate)
    setVisualization(viz)
  }

  const handleSkipOccurrence = (occurrence) => {
    if (recurrenceManager.isOccurrenceSkipped(task.id, occurrence.date)) {
      // Unskip
      recurrenceManager.unskipOccurrence(task.id, occurrence.date)
      if (onUnskipOccurrence) {
        onUnskipOccurrence(task.id, occurrence.date)
      }
    } else {
      // Skip
      recurrenceManager.skipOccurrence(task.id, occurrence.date)
      if (onSkipOccurrence) {
        onSkipOccurrence(task.id, occurrence.date)
      }
    }
    
    loadVisualization() // Refresh
  }

  const handleCustomizeOccurrence = (occurrence) => {
    setSelectedOccurrence(occurrence)
    
    // Load existing customizations
    const existing = recurrenceManager.getOccurrenceCustomizations(task.id, occurrence.date)
    setCustomizationData({
      title: existing.title || task.title,
      description: existing.description || task.description,
      priority: existing.priority || task.priority
    })
    
    setShowCustomizeModal(true)
  }

  const handleSaveCustomization = () => {
    if (selectedOccurrence) {
      recurrenceManager.customizeOccurrence(
        task.id, 
        selectedOccurrence.date, 
        customizationData
      )
      
      if (onCustomizeOccurrence) {
        onCustomizeOccurrence(task.id, selectedOccurrence.date, customizationData)
      }
      
      setShowCustomizeModal(false)
      setSelectedOccurrence(null)
      loadVisualization() // Refresh
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case TaskStatus.TODO:
        return '⭕'
      case TaskStatus.IN_PROGRESS:
        return '🔄'
      case TaskStatus.COMPLETED:
        return '✅'
      default:
        return '⭕'
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case TaskStatus.TODO:
        return '#6c757d'
      case TaskStatus.IN_PROGRESS:
        return '#ffc107'
      case TaskStatus.COMPLETED:
        return '#28a745'
      default:
        return '#6c757d'
    }
  }

  if (!visualization) {
    return (
      <div className="series-visualization">
        <div className="loading">Loading series visualization...</div>
      </div>
    )
  }

  return (
    <div className="series-visualization">
      <div className="series-header">
        <div className="series-info">
          <h3>🔄 Recurring Task Series</h3>
          <h4>{visualization.title}</h4>
          <p className="recurrence-description">
            {visualization.recurrenceDescription}
          </p>
          <div className="series-stats">
            <span className="stat">
              📅 {visualization.totalOccurrences} occurrences shown
            </span>
          </div>
        </div>
        <button 
          className="close-btn"
          onClick={onClose}
          title="Close"
        >
          ×
        </button>
      </div>

      <div className="occurrences-list">
        <div className="list-header">
          <h5>Upcoming Occurrences</h5>
          <p>Click on any occurrence to skip or customize it</p>
        </div>

        <div className="occurrences-grid">
          {visualization.occurrences.map((occurrence, index) => (
            <div 
              key={occurrence.date}
              className={`occurrence-item ${occurrence.isSkipped ? 'skipped' : ''} ${occurrence.isCustomized ? 'customized' : ''}`}
            >
              <div className="occurrence-header">
                <div className="occurrence-date">
                  <span className="date-text">{occurrence.displayDate}</span>
                  <span className="date-index">#{index + 1}</span>
                </div>
                <div className="occurrence-status">
                  <span 
                    className="status-icon"
                    style={{ color: getStatusColor(occurrence.status) }}
                  >
                    {getStatusIcon(occurrence.status)}
                  </span>
                </div>
              </div>

              <div className="occurrence-indicators">
                {occurrence.isSkipped && (
                  <span className="indicator skipped-indicator">
                    🚫 Skipped
                  </span>
                )}
                {occurrence.isCustomized && (
                  <span className="indicator customized-indicator">
                    ✏️ Customized
                  </span>
                )}
                {occurrence.hasInstance && (
                  <span className="indicator instance-indicator">
                    📋 Generated
                  </span>
                )}
              </div>

              <div className="occurrence-actions">
                <button
                  className={`action-btn skip-btn ${occurrence.isSkipped ? 'unskip' : 'skip'}`}
                  onClick={() => handleSkipOccurrence(occurrence)}
                  title={occurrence.isSkipped ? 'Unskip this occurrence' : 'Skip this occurrence'}
                >
                  {occurrence.isSkipped ? '↩️ Unskip' : '🚫 Skip'}
                </button>
                
                <button
                  className="action-btn customize-btn"
                  onClick={() => handleCustomizeOccurrence(occurrence)}
                  title="Customize this occurrence"
                >
                  ✏️ Customize
                </button>
              </div>
            </div>
          ))}
        </div>

        {visualization.occurrences.length === 0 && (
          <div className="no-occurrences">
            <p>No upcoming occurrences found</p>
          </div>
        )}
      </div>

      {/* Customization Modal */}
      {showCustomizeModal && selectedOccurrence && (
        <div className="modal-overlay" onClick={() => setShowCustomizeModal(false)}>
          <div className="customize-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h4>Customize Occurrence</h4>
              <p>{selectedOccurrence.displayDate}</p>
            </div>

            <div className="modal-content">
              <div className="form-group">
                <label>Title</label>
                <input
                  type="text"
                  value={customizationData.title || ''}
                  onChange={(e) => setCustomizationData(prev => ({
                    ...prev,
                    title: e.target.value
                  }))}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={customizationData.description || ''}
                  onChange={(e) => setCustomizationData(prev => ({
                    ...prev,
                    description: e.target.value
                  }))}
                  className="form-textarea"
                  rows="3"
                />
              </div>

              <div className="form-group">
                <label>Priority</label>
                <select
                  value={customizationData.priority || 'Medium'}
                  onChange={(e) => setCustomizationData(prev => ({
                    ...prev,
                    priority: e.target.value
                  }))}
                  className="form-select"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            <div className="modal-actions">
              <button
                className="btn btn-secondary"
                onClick={() => setShowCustomizeModal(false)}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSaveCustomization}
              >
                Save Customization
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
