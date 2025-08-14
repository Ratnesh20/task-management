import React, { useState, useEffect } from 'react'
import { TaskType, TaskStatus, Priority } from '../models/types.js'
import { format, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns'
import './FilterPanel.css'

export default function FilterPanel({ 
  projects, 
  filters, 
  onFiltersChange, 
  presets, 
  onPresetSave, 
  onPresetLoad, 
  onPresetDelete,
  onPresetRename,
  isVisible,
  onToggle 
}) {
  const [localFilters, setLocalFilters] = useState(filters)
  const [searchQuery, setSearchQuery] = useState(filters.search || '')
  const [presetName, setPresetName] = useState('')
  const [showPresetInput, setShowPresetInput] = useState(false)
  const [editingPreset, setEditingPreset] = useState(null)

  useEffect(() => {
    setLocalFilters(filters)
    setSearchQuery(filters.search || '')
  }, [filters])

  // Priority display mapping
  const priorityLabels = {
    [Priority.HIGH]: 'High',
    [Priority.MEDIUM]: 'Medium', 
    [Priority.LOW]: 'Low'
  }

  const handleFilterChange = (key, value) => {
    const newFilters = { ...localFilters, [key]: value }
    setLocalFilters(newFilters)
    onFiltersChange(newFilters)
  }

  const handleSearchChange = (value) => {
    setSearchQuery(value)
    handleFilterChange('search', value)
  }

  const handleDateRangePreset = (preset) => {
    const today = new Date()
    let startDate, endDate

    switch (preset) {
      case 'today':
        startDate = startOfDay(today)
        endDate = endOfDay(today)
        break
      case 'thisWeek':
        startDate = startOfWeek(today, { weekStartsOn: 1 })
        endDate = endOfWeek(today, { weekStartsOn: 1 })
        break
      case 'thisMonth':
        startDate = startOfMonth(today)
        endDate = endOfMonth(today)
        break
      default:
        startDate = null
        endDate = null
    }

    handleFilterChange('dateRange', {
      start: startDate ? format(startDate, 'yyyy-MM-dd') : '',
      end: endDate ? format(endDate, 'yyyy-MM-dd') : ''
    })
  }

  const handleSavePreset = () => {
    if (presetName.trim()) {
      onPresetSave(presetName.trim(), localFilters)
      setPresetName('')
      setShowPresetInput(false)
    }
  }

  const handleRenamePreset = (oldName, newName) => {
    if (newName.trim() && newName !== oldName) {
      onPresetRename(oldName, newName.trim())
    }
    setEditingPreset(null)
  }

  const clearAllFilters = () => {
    const clearedFilters = {
      search: '',
      dateRange: { start: '', end: '' },
      priority: [],
      status: [],
      type: [],
      projects: [],
      tags: []
    }
    setLocalFilters(clearedFilters)
    setSearchQuery('')
    onFiltersChange(clearedFilters)
  }

  const getActiveFilterCount = () => {
    let count = 0
    if (localFilters.search) count++
    if (localFilters.dateRange?.start || localFilters.dateRange?.end) count++
    if (localFilters.priority?.length > 0) count++
    if (localFilters.status?.length > 0) count++
    if (localFilters.type?.length > 0) count++
    if (localFilters.projects?.length > 0) count++
    if (localFilters.tags?.length > 0) count++
    return count
  }

  if (!isVisible) {
    return (
      <div className="filter-panel-collapsed">
        <button 
          className="filter-toggle-btn"
          onClick={onToggle}
          title="Show filters"
        >
          🔍 Filters {getActiveFilterCount() > 0 && `(${getActiveFilterCount()})`}
        </button>
      </div>
    )
  }

  return (
    <div className="filter-panel">
      <div className="filter-panel-header">
        <h3>Filters & Search</h3>
        <div className="filter-panel-actions">
          {getActiveFilterCount() > 0 && (
            <button 
              className="clear-filters-btn"
              onClick={clearAllFilters}
              title="Clear all filters"
            >
              Clear All
            </button>
          )}
          <button 
            className="filter-toggle-btn"
            onClick={onToggle}
            title="Hide filters"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Global Search */}
      <div className="filter-section">
        <label className="filter-label">Search</label>
        <div className="search-input-container">
          <input
            type="text"
            className="search-input"
            placeholder="Search tasks by title, description, or tags..."
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
          {searchQuery && (
            <button 
              className="clear-search-btn"
              onClick={() => handleSearchChange('')}
              title="Clear search"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Date Range Filter */}
      <div className="filter-section">
        <label className="filter-label">Date Range</label>
        <div className="date-presets">
          <button 
            className="date-preset-btn"
            onClick={() => handleDateRangePreset('today')}
          >
            Today
          </button>
          <button 
            className="date-preset-btn"
            onClick={() => handleDateRangePreset('thisWeek')}
          >
            This Week
          </button>
          <button 
            className="date-preset-btn"
            onClick={() => handleDateRangePreset('thisMonth')}
          >
            This Month
          </button>
        </div>
        <div className="date-range-inputs">
          <input
            type="date"
            className="date-input"
            placeholder="Start date"
            value={localFilters.dateRange?.start || ''}
            onChange={(e) => handleFilterChange('dateRange', {
              ...localFilters.dateRange,
              start: e.target.value
            })}
          />
          <span className="date-separator">to</span>
          <input
            type="date"
            className="date-input"
            placeholder="End date"
            value={localFilters.dateRange?.end || ''}
            onChange={(e) => handleFilterChange('dateRange', {
              ...localFilters.dateRange,
              end: e.target.value
            })}
          />
        </div>
      </div>

      {/* Priority Filter */}
      <div className="filter-section">
        <label className="filter-label">Priority</label>
        <div className="checkbox-group">
          {Object.values(Priority).map(priority => (
            <label key={priority} className="checkbox-label">
              <input
                type="checkbox"
                checked={localFilters.priority?.includes(priority) || false}
                onChange={(e) => {
                  const currentPriorities = localFilters.priority || []
                  const newPriorities = e.target.checked
                    ? [...currentPriorities, priority]
                    : currentPriorities.filter(p => p !== priority)
                  handleFilterChange('priority', newPriorities)
                }}
              />
              <span className={`priority-label ${priority.toLowerCase()}`}>
                {priorityLabels[priority]}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Status Filter */}
      <div className="filter-section">
        <label className="filter-label">Status</label>
        <div className="checkbox-group">
          {Object.values(TaskStatus).map(status => (
            <label key={status} className="checkbox-label">
              <input
                type="checkbox"
                checked={localFilters.status?.includes(status) || false}
                onChange={(e) => {
                  const currentStatuses = localFilters.status || []
                  const newStatuses = e.target.checked
                    ? [...currentStatuses, status]
                    : currentStatuses.filter(s => s !== status)
                  handleFilterChange('status', newStatuses)
                }}
              />
              <span className="status-label">
                {status.replace('_', ' ')}
              </span>
            </label>
          ))}
          {/* Additional status filters */}
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={localFilters.status?.includes('SCHEDULED') || false}
              onChange={(e) => {
                const currentStatuses = localFilters.status || []
                const newStatuses = e.target.checked
                  ? [...currentStatuses, 'SCHEDULED']
                  : currentStatuses.filter(s => s !== 'SCHEDULED')
                handleFilterChange('status', newStatuses)
              }}
            />
            <span className="status-label">Scheduled</span>
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={localFilters.status?.includes('OVERDUE') || false}
              onChange={(e) => {
                const currentStatuses = localFilters.status || []
                const newStatuses = e.target.checked
                  ? [...currentStatuses, 'OVERDUE']
                  : currentStatuses.filter(s => s !== 'OVERDUE')
                handleFilterChange('status', newStatuses)
              }}
            />
            <span className="status-label">Overdue</span>
          </label>
        </div>
      </div>

      {/* Task Type Filter */}
      <div className="filter-section">
        <label className="filter-label">Task Type</label>
        <div className="checkbox-group">
          {Object.values(TaskType).map(type => (
            <label key={type} className="checkbox-label">
              <input
                type="checkbox"
                checked={localFilters.type?.includes(type) || false}
                onChange={(e) => {
                  const currentTypes = localFilters.type || []
                  const newTypes = e.target.checked
                    ? [...currentTypes, type]
                    : currentTypes.filter(t => t !== type)
                  handleFilterChange('type', newTypes)
                }}
              />
              <span className="type-label">
                {type === TaskType.TIME ? '⏰ Time-based' : '🔥 Priority-based'}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Project Filter */}
      <div className="filter-section">
        <label className="filter-label">Projects</label>
        <div className="checkbox-group">
          {projects.map(project => (
            <label key={project.id} className="checkbox-label">
              <input
                type="checkbox"
                checked={localFilters.projects?.includes(project.id) || false}
                onChange={(e) => {
                  const currentProjects = localFilters.projects || []
                  const newProjects = e.target.checked
                    ? [...currentProjects, project.id]
                    : currentProjects.filter(p => p !== project.id)
                  handleFilterChange('projects', newProjects)
                }}
              />
              <span className="project-label">
                {project.name}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Saved Presets */}
      <div className="filter-section">
        <div className="presets-header">
          <label className="filter-label">Saved Presets</label>
          <button 
            className="save-preset-btn"
            onClick={() => setShowPresetInput(true)}
            disabled={getActiveFilterCount() === 0}
            title="Save current filters as preset"
          >
            + Save
          </button>
        </div>

        {showPresetInput && (
          <div className="preset-input-container">
            <input
              type="text"
              className="preset-name-input"
              placeholder="Preset name..."
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSavePreset()}
              autoFocus
            />
            <button 
              className="save-preset-confirm-btn"
              onClick={handleSavePreset}
              disabled={!presetName.trim()}
            >
              Save
            </button>
            <button 
              className="save-preset-cancel-btn"
              onClick={() => {
                setShowPresetInput(false)
                setPresetName('')
              }}
            >
              Cancel
            </button>
          </div>
        )}

        <div className="presets-list">
          {presets.map(preset => (
            <div key={preset.name} className="preset-item">
              {editingPreset === preset.name ? (
                <div className="preset-edit-container">
                  <input
                    type="text"
                    className="preset-rename-input"
                    defaultValue={preset.name}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        handleRenamePreset(preset.name, e.target.value)
                      }
                    }}
                    onBlur={(e) => handleRenamePreset(preset.name, e.target.value)}
                    autoFocus
                  />
                </div>
              ) : (
                <>
                  <button 
                    className="preset-load-btn"
                    onClick={() => onPresetLoad(preset)}
                    title={`Load preset: ${preset.name}`}
                  >
                    {preset.name}
                  </button>
                  <div className="preset-actions">
                    <button 
                      className="preset-rename-btn"
                      onClick={() => setEditingPreset(preset.name)}
                      title="Rename preset"
                    >
                      ✏️
                    </button>
                    <button 
                      className="preset-delete-btn"
                      onClick={() => onPresetDelete(preset.name)}
                      title="Delete preset"
                    >
                      🗑️
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
          {presets.length === 0 && (
            <div className="no-presets">
              No saved presets. Apply some filters and click "Save" to create one.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
