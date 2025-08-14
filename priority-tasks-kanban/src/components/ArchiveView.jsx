import React, { useState, useEffect } from 'react'
import archiveService from '../services/ArchiveService.js'
import { dataService } from '../services/DataService.js'
import { format } from 'date-fns'
import SearchHighlight from './SearchHighlight.jsx'
import './ArchiveView.css'

export default function ArchiveView({ onClose, onTaskRestore }) {
  const [archivedTasks, setArchivedTasks] = useState([])
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedTasks, setSelectedTasks] = useState(new Set())
  const [filters, setFilters] = useState({
    search: '',
    projectId: 'all',
    dateFrom: '',
    dateTo: ''
  })
  const [sortBy, setSortBy] = useState('archived_date')
  const [sortOrder, setSortOrder] = useState('desc')
  const [statistics, setStatistics] = useState(null)

  useEffect(() => {
    loadData()
    loadStatistics()

    // Listen for archive service events
    const handleArchiveEvent = (event) => {
      if (event.type === 'task_restored' || event.type === 'tasks_restored') {
        loadData()
        loadStatistics()
      }
    }

    archiveService.addListener(handleArchiveEvent)

    return () => {
      archiveService.removeListener(handleArchiveEvent)
    }
  }, [])

  useEffect(() => {
    loadArchivedTasks()
  }, [filters, sortBy, sortOrder])

  const loadData = () => {
    setProjects(dataService.getAllProjects())
  }

  const loadStatistics = () => {
    setStatistics(archiveService.getArchiveStatistics())
  }

  const loadArchivedTasks = () => {
    setLoading(true)
    try {
      const filterOptions = {
        projectId: filters.projectId !== 'all' ? filters.projectId : null,
        search: filters.search.trim() || null,
        dateFrom: filters.dateFrom || null,
        dateTo: filters.dateTo || null
      }

      let tasks = archiveService.getArchivedTasks(filterOptions)

      // Apply sorting
      tasks = sortTasks(tasks, sortBy, sortOrder)

      setArchivedTasks(tasks)
    } catch (error) {
      console.error('Error loading archived tasks:', error)
      setArchivedTasks([])
    } finally {
      setLoading(false)
    }
  }

  const sortTasks = (tasks, sortBy, order) => {
    const sorted = [...tasks].sort((a, b) => {
      let valueA, valueB

      switch (sortBy) {
        case 'title':
          valueA = a.title.toLowerCase()
          valueB = b.title.toLowerCase()
          break
        case 'project':
          const projectA = projects.find(p => p.id === a.project_id)
          const projectB = projects.find(p => p.id === b.project_id)
          valueA = projectA ? projectA.name.toLowerCase() : ''
          valueB = projectB ? projectB.name.toLowerCase() : ''
          break
        case 'archived_date':
          valueA = new Date(a.archived_at || a.updated_at)
          valueB = new Date(b.archived_at || b.updated_at)
          break
        case 'due_date':
          valueA = a.due_datetime ? new Date(a.due_datetime) : new Date(0)
          valueB = b.due_datetime ? new Date(b.due_datetime) : new Date(0)
          break
        case 'priority':
          const priorityOrder = { 'H': 3, 'M': 2, 'L': 1 }
          valueA = priorityOrder[a.priority] || 0
          valueB = priorityOrder[b.priority] || 0
          break
        default:
          return 0
      }

      if (valueA < valueB) return order === 'asc' ? -1 : 1
      if (valueA > valueB) return order === 'asc' ? 1 : -1
      return 0
    })

    return sorted
  }

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const handleTaskSelect = (taskId) => {
    setSelectedTasks(prev => {
      const newSet = new Set(prev)
      if (newSet.has(taskId)) {
        newSet.delete(taskId)
      } else {
        newSet.add(taskId)
      }
      return newSet
    })
  }

  const handleSelectAll = () => {
    if (selectedTasks.size === archivedTasks.length) {
      setSelectedTasks(new Set())
    } else {
      setSelectedTasks(new Set(archivedTasks.map(task => task.id)))
    }
  }

  const handleRestoreSelected = () => {
    if (selectedTasks.size === 0) return

    const taskIds = Array.from(selectedTasks)
    const result = archiveService.restoreTasks(taskIds, 'Tasks restored from archive view')
    
    if (result.success > 0) {
      setSelectedTasks(new Set())
      if (onTaskRestore) {
        onTaskRestore(result.restoredTasks)
      }
    }
  }

  const handleRestoreTask = (taskId) => {
    const success = archiveService.restoreTask(taskId, 'Task restored from archive view')
    if (success && onTaskRestore) {
      const task = dataService.getTask(taskId)
      if (task) {
        onTaskRestore([task])
      }
    }
  }

  const getProjectName = (projectId) => {
    const project = projects.find(p => p.id === projectId)
    return project ? project.name : 'Unknown Project'
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown'
    try {
      return format(new Date(dateString), 'MMM dd, yyyy HH:mm')
    } catch (error) {
      return 'Invalid Date'
    }
  }

  const getPriorityLabel = (priority) => {
    switch (priority) {
      case 'H': return 'High'
      case 'M': return 'Medium'
      case 'L': return 'Low'
      default: return 'None'
    }
  }

  const getPriorityClass = (priority) => {
    switch (priority) {
      case 'H': return 'priority-high'
      case 'M': return 'priority-medium'
      case 'L': return 'priority-low'
      default: return 'priority-none'
    }
  }

  return (
    <div className="archive-view">
      <div className="archive-header">
        <div className="archive-title">
          <h2>📦 Archived Tasks</h2>
          <button className="close-btn" onClick={onClose} title="Close archive view">
            ✕
          </button>
        </div>

        {statistics && (
          <div className="archive-stats">
            <div className="stat-item">
              <span className="stat-value">{statistics.totalArchivedTasks}</span>
              <span className="stat-label">Total Archived</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{statistics.archivedThisWeek}</span>
              <span className="stat-label">This Week</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{statistics.archivedThisMonth}</span>
              <span className="stat-label">This Month</span>
            </div>
          </div>
        )}
      </div>

      <div className="archive-filters">
        <div className="filter-row">
          <div className="filter-group">
            <label>Search:</label>
            <input
              type="text"
              placeholder="Search archived tasks..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="search-input"
            />
          </div>

          <div className="filter-group">
            <label>Project:</label>
            <select
              value={filters.projectId}
              onChange={(e) => handleFilterChange('projectId', e.target.value)}
              className="project-select"
            >
              <option value="all">All Projects</option>
              {projects.map(project => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Archived From:</label>
            <input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
              className="date-input"
            />
          </div>

          <div className="filter-group">
            <label>To:</label>
            <input
              type="date"
              value={filters.dateTo}
              onChange={(e) => handleFilterChange('dateTo', e.target.value)}
              className="date-input"
            />
          </div>
        </div>

        <div className="sort-row">
          <div className="sort-group">
            <label>Sort by:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="sort-select"
            >
              <option value="archived_date">Archive Date</option>
              <option value="title">Title</option>
              <option value="project">Project</option>
              <option value="due_date">Due Date</option>
              <option value="priority">Priority</option>
            </select>
            <button
              className={`sort-order-btn ${sortOrder}`}
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              title={`Sort ${sortOrder === 'asc' ? 'descending' : 'ascending'}`}
            >
              {sortOrder === 'asc' ? '↑' : '↓'}
            </button>
          </div>
        </div>
      </div>

      <div className="archive-actions">
        <div className="selection-info">
          {selectedTasks.size > 0 && (
            <span>{selectedTasks.size} of {archivedTasks.length} selected</span>
          )}
        </div>

        <div className="bulk-actions">
          {archivedTasks.length > 0 && (
            <button
              className="select-all-btn"
              onClick={handleSelectAll}
            >
              {selectedTasks.size === archivedTasks.length ? 'Deselect All' : 'Select All'}
            </button>
          )}

          {selectedTasks.size > 0 && (
            <button
              className="restore-selected-btn"
              onClick={handleRestoreSelected}
            >
              Restore Selected ({selectedTasks.size})
            </button>
          )}
        </div>
      </div>

      <div className="archive-content">
        {loading ? (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>Loading archived tasks...</p>
          </div>
        ) : archivedTasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📦</div>
            <h3>No Archived Tasks</h3>
            <p>
              {filters.search || filters.projectId !== 'all' || filters.dateFrom || filters.dateTo
                ? 'No archived tasks match your current filters.'
                : 'You haven\'t archived any tasks yet. Completed tasks can be archived using "Clear Completed" in each project.'}
            </p>
          </div>
        ) : (
          <div className="archived-tasks-list">
            {archivedTasks.map(task => (
              <div
                key={task.id}
                className={`archived-task-item ${selectedTasks.has(task.id) ? 'selected' : ''}`}
              >
                <div className="task-checkbox">
                  <input
                    type="checkbox"
                    checked={selectedTasks.has(task.id)}
                    onChange={() => handleTaskSelect(task.id)}
                  />
                </div>

                <div className="task-content">
                  <div className="task-header">
                    <h4 className="task-title">
                      <SearchHighlight text={task.title} searchTerm={filters.search} />
                    </h4>
                    <div className="task-badges">
                      {task.type === 'time' && (
                        <span className="task-type-badge time">⏰</span>
                      )}
                      {task.type === 'priority' && task.priority && (
                        <span className={`priority-badge ${getPriorityClass(task.priority)}`}>
                          {getPriorityLabel(task.priority)}
                        </span>
                      )}
                    </div>
                  </div>

                  {task.description && (
                    <p className="task-description">
                      <SearchHighlight text={task.description} searchTerm={filters.search} />
                    </p>
                  )}

                  <div className="task-meta">
                    <span className="project-name">
                      📁 {getProjectName(task.project_id)}
                    </span>
                    <span className="archived-date">
                      📦 Archived: {formatDate(task.archived_at)}
                    </span>
                    {task.due_datetime && (
                      <span className="due-date">
                        📅 Due: {formatDate(task.due_datetime)}
                      </span>
                    )}
                    <span className="status-badge">
                      {task.status}
                    </span>
                  </div>

                  {task.tags && task.tags.length > 0 && (
                    <div className="task-tags">
                      {task.tags.map((tag, index) => (
                        <span key={index} className="task-tag">
                          <SearchHighlight text={tag} searchTerm={filters.search} />
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="task-actions">
                  <button
                    className="restore-btn"
                    onClick={() => handleRestoreTask(task.id)}
                    title="Restore task"
                  >
                    ↶ Restore
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {archivedTasks.length > 0 && (
        <div className="archive-footer">
          <div className="results-info">
            Showing {archivedTasks.length} archived task{archivedTasks.length !== 1 ? 's' : ''}
          </div>
        </div>
      )}
    </div>
  )
}
