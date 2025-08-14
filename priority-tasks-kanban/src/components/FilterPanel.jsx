import React, { useState } from 'react'
import { getFilterOptions, FILTER_PRESETS } from '../utils/taskFilters.js'
import './FilterPanel.css'

export default function FilterPanel({ 
  filters, 
  onFiltersChange, 
  tasks, 
  projects, 
  isVisible, 
  onToggle 
}) {
  const [activePreset, setActivePreset] = useState(null)
  const filterOptions = getFilterOptions(tasks, projects)

  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value }
    onFiltersChange(newFilters)
    setActivePreset(null) // Clear active preset when manually changing filters
  }

  const handlePresetClick = (presetKey) => {
    const preset = FILTER_PRESETS[presetKey]
    onFiltersChange(preset.filters)
    setActivePreset(presetKey)
  }

  const handleClearFilters = () => {
    onFiltersChange({
      taskType: 'all',
      priority: 'all',
      status: 'all',
      projectId: 'all',
      keyword: '',
      dateFrom: '',
      dateTo: '',
      showOverdueOnly: false,
      showArchived: false
    })
    setActivePreset(null)
  }

  const hasActiveFilters = () => {
    return filters.taskType !== 'all' ||
           filters.priority !== 'all' ||
           filters.status !== 'all' ||
           filters.projectId !== 'all' ||
           filters.keyword.trim() !== '' ||
           filters.dateFrom !== '' ||
           filters.dateTo !== '' ||
           filters.showOverdueOnly ||
           filters.showArchived
  }

  const getFilteredTaskCount = () => {
    // This would be calculated by the parent component
    return tasks.length
  }

  return (
    <div className={`filter-panel ${isVisible ? 'visible' : 'hidden'}`}>
      <div className="filter-header">
        <h3>Filters</h3>
        <button className="toggle-btn" onClick={onToggle}>
          {isVisible ? '×' : '☰'}
        </button>
      </div>

      {isVisible && (
        <div className="filter-content">
          {/* Quick Presets */}
          <div className="filter-section">
            <h4>Quick Filters</h4>
            <div className="preset-buttons">
              {Object.entries(FILTER_PRESETS).map(([key, preset]) => (
                <button
                  key={key}
                  className={`preset-btn ${activePreset === key ? 'active' : ''}`}
                  onClick={() => handlePresetClick(key)}
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          {/* Search */}
          <div className="filter-section">
            <label htmlFor="keyword-search">Search</label>
            <input
              id="keyword-search"
              type="text"
              placeholder="Search tasks..."
              value={filters.keyword}
              onChange={(e) => handleFilterChange('keyword', e.target.value)}
              className="search-input"
            />
          </div>

          {/* Task Type Filter */}
          <div className="filter-section">
            <label htmlFor="task-type-filter">Task Type</label>
            <select
              id="task-type-filter"
              value={filters.taskType}
              onChange={(e) => handleFilterChange('taskType', e.target.value)}
            >
              {filterOptions.taskTypes.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Priority Filter */}
          <div className="filter-section">
            <label htmlFor="priority-filter">Priority</label>
            <select
              id="priority-filter"
              value={filters.priority}
              onChange={(e) => handleFilterChange('priority', e.target.value)}
            >
              {filterOptions.priorities.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="filter-section">
            <label htmlFor="status-filter">Status</label>
            <select
              id="status-filter"
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              {filterOptions.statuses.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Project Filter */}
          <div className="filter-section">
            <label htmlFor="project-filter">Project</label>
            <select
              id="project-filter"
              value={filters.projectId}
              onChange={(e) => handleFilterChange('projectId', e.target.value)}
            >
              {filterOptions.projects.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Date Range Filter */}
          <div className="filter-section">
            <label>Date Range</label>
            <div className="date-range">
              <input
                type="date"
                placeholder="From"
                value={filters.dateFrom}
                onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
              />
              <input
                type="date"
                placeholder="To"
                value={filters.dateTo}
                onChange={(e) => handleFilterChange('dateTo', e.target.value)}
              />
            </div>
          </div>

          {/* Toggle Filters */}
          <div className="filter-section">
            <div className="toggle-filters">
              <label className="toggle-label">
                <input
                  type="checkbox"
                  checked={filters.showOverdueOnly}
                  onChange={(e) => handleFilterChange('showOverdueOnly', e.target.checked)}
                />
                Show overdue only
              </label>
              <label className="toggle-label">
                <input
                  type="checkbox"
                  checked={filters.showArchived}
                  onChange={(e) => handleFilterChange('showArchived', e.target.checked)}
                />
                Include archived
              </label>
            </div>
          </div>

          {/* Filter Actions */}
          <div className="filter-actions">
            <div className="filter-info">
              {hasActiveFilters() && (
                <span className="active-filters-count">
                  {getFilteredTaskCount()} tasks shown
                </span>
              )}
            </div>
            {hasActiveFilters() && (
              <button className="clear-filters-btn" onClick={handleClearFilters}>
                Clear All
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
