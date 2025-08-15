import React, { useState, useEffect, useRef } from 'react'
import { DndContext, DragOverlay, closestCenter } from '@dnd-kit/core'
import { SortableContext, horizontalListSortingStrategy } from '@dnd-kit/sortable'
import { dataService } from '../services/DataService.js'
import { timeManager } from '../services/TimeManager.js'
import { filterTasks, createDefaultFilters, hasActiveFilters, getActiveFiltersSummary } from '../utils/filterUtils.js'
import { getCurrentTasksSummary } from '../utils/currentTaskLogic.js'
import presetService from '../services/PresetService.js'
// Try to re-enable UndoService first
import undoService from '../services/UndoService.js'
import archiveService from '../services/ArchiveService.js'
import recycleBinService from '../services/RecycleBinService.js'
import accessibilityService from '../services/AccessibilityService.js'
import mobileService from '../services/MobileService.js'
import ProjectColumn from './ProjectColumn.jsx'
import TaskCard from './TaskCard.jsx'
import TaskDetail from './TaskDetail.jsx'
import CreateTaskModal from './CreateTaskModal.jsx'
import CreateProjectModal from './CreateProjectModal.jsx'
import ArchiveView from './ArchiveView.jsx'
import RecycleBinView from './RecycleBinView.jsx'
import UndoSnackbar from './UndoSnackbar.jsx'
import Settings from './Settings.jsx'
import './KanbanBoard.css'

export default function KanbanBoard({ currentView, onViewChange, ViewType }) {
  const [projects, setProjects] = useState([])
  const [allTasks, setAllTasks] = useState([])
  const [filteredTasks, setFilteredTasks] = useState([])
  const [activeTask, setActiveTask] = useState(null)
  const [selectedTask, setSelectedTask] = useState(null)
  const [showCreateTask, setShowCreateTask] = useState(false)
  const [showCreateProject, setShowCreateProject] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showArchive, setShowArchive] = useState(false)
  const [showRecycleBin, setShowRecycleBin] = useState(false)
  const [selectedProjectId, setSelectedProjectId] = useState(null)
  const [filters, setFilters] = useState(createDefaultFilters())
  const [tempFilters, setTempFilters] = useState(createDefaultFilters()) // Temporary filters for editing
  const [presets, setPresets] = useState([])
  const [showFilters, setShowFilters] = useState(false)
  const [filterDropdownPosition, setFilterDropdownPosition] = useState({ top: 0, right: 0 })
  const [showHamburgerMenu, setShowHamburgerMenu] = useState(false)
  const [currentTime, setCurrentTime] = useState(new Date())
  const filterDropdownRef = useRef(null)
  const hamburgerMenuRef = useRef(null)

  // Handle click outside filter dropdown and hamburger menu
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filterDropdownRef.current && !filterDropdownRef.current.contains(event.target)) {
        setShowFilters(false)
      }
      if (hamburgerMenuRef.current && !hamburgerMenuRef.current.contains(event.target)) {
        setShowHamburgerMenu(false)
      }
    }

    if (showFilters || showHamburgerMenu) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showFilters, showHamburgerMenu])

  // Accessibility and Mobile Setup
  useEffect(() => {
    // Register keyboard shortcuts
    accessibilityService.registerKeyboardShortcut('ctrl+n', () => {
      setShowCreateProject(true)
      accessibilityService.announce('New project dialog opened')
    }, 'Create new project')

    accessibilityService.registerKeyboardShortcut('ctrl+f', () => {
      setShowFilters(!showFilters)
      accessibilityService.announce(showFilters ? 'Filters closed' : 'Filters opened')
    }, 'Toggle filters')

    accessibilityService.registerKeyboardShortcut('ctrl+shift+a', () => {
      setShowArchive(true)
      accessibilityService.announce('Archive opened')
    }, 'Open archive')

    accessibilityService.registerKeyboardShortcut('ctrl+shift+r', () => {
      setShowRecycleBin(true)
      accessibilityService.announce('Recycle bin opened')
    }, 'Open recycle bin')

    // Mobile gesture handlers
    const handleSwipeLeft = () => {
      if (!showFilters && mobileService.isMobile()) {
        setShowFilters(true)
        accessibilityService.announce('Filters opened by swipe gesture')
      }
    }

    const handleSwipeRight = () => {
      if (showFilters && mobileService.isMobile()) {
        setShowFilters(false)
        accessibilityService.announce('Filters closed by swipe gesture')
      }
    }

    const handlePullRefresh = () => {
      loadData()
      accessibilityService.announce('Data refreshed')
      mobileService.showMobileToast('Data refreshed')
    }

    window.addEventListener('swipeleft', handleSwipeLeft)
    window.addEventListener('swiperight', handleSwipeRight)
    window.addEventListener('pullrefresh', handlePullRefresh)

    return () => {
      window.removeEventListener('swipeleft', handleSwipeLeft)
      window.removeEventListener('swiperight', handleSwipeRight)
      window.removeEventListener('pullrefresh', handlePullRefresh)
    }
  }, [showFilters])

  // Load data on component mount
  useEffect(() => {
    loadData()
    
    // Start time manager for automatic overdue processing
    timeManager.start()
    
    // Listen for time-based updates
    const handleTimeUpdate = (event) => {
      if (event.type === 'tasks_updated') {
        loadData()
      }
    }
    
    timeManager.addListener(handleTimeUpdate)
    
    // Update current time every minute for UI updates
    const timeInterval = setInterval(() => {
      setCurrentTime(new Date())
    }, 60000)
    
    return () => {
      timeManager.stop()
      timeManager.removeListener(handleTimeUpdate)
      clearInterval(timeInterval)
    }
  }, [])

  // Apply filters when tasks or filters change
  useEffect(() => {
    const filtered = filterTasks(allTasks, filters)
    setFilteredTasks(filtered)
  }, [allTasks, filters])

  // Handle window resize to recalculate dropdown position
  useEffect(() => {
    const handleResize = () => {
      if (showFilters && filterDropdownRef.current) {
        const filterButton = filterDropdownRef.current.querySelector('.toolbar-btn')
        if (filterButton) {
          const position = calculateDropdownPosition(filterButton)
          setFilterDropdownPosition(position)
        }
      }
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [showFilters])

  const loadData = () => {
    setProjects(dataService.getAllProjects())
    setAllTasks(dataService.getAllTasks())
    setPresets(presetService.getAllPresets())
  }

  const handleDragStart = (event) => {
    const { active } = event
    const task = allTasks.find(t => t.id === active.id)
    setActiveTask(task)
  }

  const handleDragEnd = (event) => {
    const { active, over } = event
    setActiveTask(null)

    if (!over) return

    const activeTask = allTasks.find(t => t.id === active.id)
    if (!activeTask) return

    const overId = over.id
    let updates = {}

    // Check if dropped on a project column
    const targetProject = projects.find(p => p.id === overId)
    if (targetProject && targetProject.id !== activeTask.project_id) {
      updates.project_id = targetProject.id
    }

    // Check if dropped on a status area
    if (overId.includes('status__')) {
      const parts = overId.split('__')
      if (parts.length === 3) {
        const [, projectId, status] = parts
        const newStatus = status.replace(/_/g, ' ')
        
        if (newStatus !== activeTask.status) {
          updates.status = newStatus
        }
        if (projectId !== activeTask.project_id) {
          updates.project_id = projectId
        }
      }
    }

    // Apply updates if any
    if (Object.keys(updates).length > 0) {
      try {
        dataService.updateTask(activeTask.id, updates)
        loadData()
      } catch (error) {
        console.error('Error updating task:', error)
      }
    }
  }

  const handleCreateTask = (projectId) => {
    setSelectedProjectId(projectId)
    setShowCreateTask(true)
  }

  const handleTaskCreated = () => {
    setShowCreateTask(false)
    setSelectedProjectId(null)
    loadData()
  }

  const handleProjectCreated = () => {
    setShowCreateProject(false)
    loadData()
  }

  // Calculate filter dropdown position
  const calculateDropdownPosition = (buttonElement) => {
    const rect = buttonElement.getBoundingClientRect()
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight
    const isMobile = viewportWidth <= 768
    
    if (isMobile) {
      // On mobile, position dropdown full width with small margins
      return {
        top: rect.bottom + 8,
        left: 8,
        right: 8,
        width: viewportWidth - 16
      }
    }
    
    // Desktop positioning
    let top = rect.bottom + 8
    let right = viewportWidth - rect.right
    
    // Adjust if dropdown would go off screen
    if (right < 0) {
      right = 16 // Minimum margin from right edge
    }
    
    // Adjust if dropdown would go below viewport
    if (top + 400 > viewportHeight) { // Assuming max dropdown height of 400px
      top = rect.top - 400 - 8 // Position above button
    }
    
    return { top, right }
  }

  const handleFiltersChange = (newFilters) => {
    setFilters(newFilters)
  }

  const clearAllFilters = () => {
    setFilters(createDefaultFilters())
    setShowFilters(false)
  }

  // Preset management functions
  const handlePresetSave = (name, filters) => {
    try {
      presetService.savePreset(name, filters)
      setPresets(presetService.getAllPresets())
    } catch (error) {
      alert(`Error saving preset: ${error.message}`)
    }
  }

  const handlePresetLoad = (preset) => {
    setFilters(preset.filters)
  }

  const handlePresetDelete = (name) => {
    if (window.confirm(`Are you sure you want to delete the preset "${name}"?`)) {
      try {
        presetService.deletePreset(name)
        setPresets(presetService.getAllPresets())
      } catch (error) {
        alert(`Error deleting preset: ${error.message}`)
      }
    }
  }

  const handlePresetRename = (oldName, newName) => {
    try {
      presetService.renamePreset(oldName, newName)
      setPresets(presetService.getAllPresets())
    } catch (error) {
      alert(`Error renaming preset: ${error.message}`)
    }
  }

  const handleTaskClick = (task) => {
    setSelectedTask(task)
  }

  // Handle keyboard navigation for hamburger menu
  const handleHamburgerKeyDown = (event) => {
    if (event.key === 'Escape') {
      setShowHamburgerMenu(false)
    }
  }

  // Get archived tasks count safely
  const getArchivedTasksCount = () => {
    try {
      if (archiveService && typeof archiveService.getArchivedTasksCount === 'function') {
        return archiveService.getArchivedTasksCount()
      }
      // Fallback: count archived tasks manually
      const allTasks = dataService.getAllTasks()
      return allTasks.filter(task => task.archived && !task.deleted).length
    } catch (error) {
      console.warn('Error getting archived tasks count:', error)
      return 0
    }
  }

  // Get recycle bin count safely
  const getRecycleBinCount = () => {
    try {
      const stats = recycleBinService.getRecycleBinStats()
      return stats.totalProjects
    } catch (error) {
      console.warn('Error getting recycle bin count:', error)
      return 0
    }
  }

  // Archive and Delete handlers
  const handleClearCompleted = (projectId) => {
    const result = archiveService.archiveCompletedTasks(projectId)
    if (result.success > 0) {
      loadData() // Refresh data to show updated state
    }
  }

  const handleDeleteTask = (taskId, reason = 'Task deleted') => {
    try {
      const task = dataService.getTask(taskId)
      if (!task) {
        throw new Error('Task not found')
      }

      // Create undo action before deleting
      undoService.createTaskDeleteUndo(task, reason)
      
      // Mark task as deleted (soft delete)
      dataService.deleteTask(taskId)
      loadData()
    } catch (error) {
      console.error('Error deleting task:', error)
      alert(`Error deleting task: ${error.message}`)
    }
  }

  const handleDeleteProject = (projectId) => {
    const project = dataService.getProject(projectId)
    const projectTasks = dataService.getTasksByProject(projectId)
    
    if (!project) {
      alert('Project not found')
      return
    }
    
    const taskCount = projectTasks.length
    const message = taskCount > 0 
      ? `Are you sure you want to delete "${project.name}"?\n\nThis project contains ${taskCount} task${taskCount === 1 ? '' : 's'}. The project and all its tasks will be moved to the recycle bin and can be restored later.`
      : `Are you sure you want to delete "${project.name}"?\n\nThis action will move the project to the recycle bin where it can be restored later.`

    if (window.confirm(message)) {
      try {
        // Use soft delete for all projects (with or without tasks)
        const result = recycleBinService.softDeleteProject(
          projectId, 
          taskCount > 0 ? 'User deleted project with tasks' : 'User deleted empty project'
        )
        
        // Show success message
        const successMessage = taskCount > 0 
          ? `Project "${result.projectName}" and ${result.taskCount} task${result.taskCount === 1 ? '' : 's'} moved to recycle bin.`
          : `Project "${result.projectName}" moved to recycle bin.`
        
        alert(successMessage)
        loadData()
      } catch (error) {
        console.error('Error deleting project:', error)
        alert(`Error deleting project: ${error.message}`)
      }
    }
  }

  const handleArchiveTask = (taskId, reason = 'Task archived') => {
    try {
      archiveService.archiveTask(taskId, reason)
      loadData()
    } catch (error) {
      console.error('Error archiving task:', error)
      alert(`Error archiving task: ${error.message}`)
    }
  }

  const handleRestoreTask = (tasks) => {
    // Tasks restored from archive view
    loadData() // Refresh to show restored tasks
  }

  // Get projects to display based on filter
  const getDisplayedProjects = () => {
    if (filters.project) {
      // If a specific project is selected, show only that project
      const selectedProject = projects.find(p => p.id === filters.project)
      return selectedProject ? [selectedProject] : []
    }
    // If no project filter, show all projects
    return projects
  }

  const displayedProjects = getDisplayedProjects()

  const getTasksByProject = (projectId) => {
    return filteredTasks.filter(task => task.project_id === projectId && !task.archived)
  }

  // This function is now replaced by the imported hasActiveFilters from filterUtils
  // const hasActiveFilters = () => {
  //   return hasActiveFilters(filters)
  // }

  // Get urgent tasks summary for header
  const getUrgentTasksSummary = () => {
    const overdueCount = timeManager.getOverdueTasksCount(currentTime)
    const approachingTasks = timeManager.getApproachingTasks(currentTime)
    
    return {
      overdueCount,
      approachingCount: approachingTasks.length
    }
  }

  // Get current tasks summary
  const getCurrentTasksInfo = () => {
    return getCurrentTasksSummary(projects, filteredTasks, currentTime)
  }

  const urgentSummary = getUrgentTasksSummary()
  const currentTasksInfo = getCurrentTasksInfo()

  return (
    <div className={`kanban-board ${mobileService.getMobileClasses().join(' ')}`} role="main" aria-label="Priority Tasks Kanban Board">
      {/* Skip to main content link */}
      <a href="#main-content" className="skip-link">Skip to main content</a>
      
      {/* Unified Header - Single Row */}
      <header className="unified-header" role="banner">
        <div className="header-left">
          <div className="app-title">
            <h1 id="app-title">Priority Tasks</h1>
          </div>
          
          <nav className="view-switcher" role="navigation" aria-label="View switcher">
            <button
              className={`view-button ${currentView === ViewType.KANBAN ? 'active' : ''}`}
              onClick={() => {
                onViewChange(ViewType.KANBAN)
                accessibilityService.announce('Switched to Kanban view')
              }}
              title="Kanban Board View"
              aria-pressed={currentView === ViewType.KANBAN}
              aria-describedby="kanban-view-desc"
            >
              📋 Kanban
            </button>
            <div id="kanban-view-desc" className="sr-only">
              Grid view showing tasks organized by project and status
            </div>
            
            <button
              className={`view-button ${currentView === ViewType.CALENDAR ? 'active' : ''}`}
              onClick={() => {
                onViewChange(ViewType.CALENDAR)
                accessibilityService.announce('Switched to Calendar view')
              }}
              title="Calendar View"
              aria-pressed={currentView === ViewType.CALENDAR}
              aria-describedby="calendar-view-desc"
            >
              📅 Calendar
            </button>
            <div id="calendar-view-desc" className="sr-only">
              Calendar view showing tasks organized by due date
            </div>
          </nav>
          
          <div className="quick-stats" role="status" aria-live="polite" aria-label="Task statistics">
            {hasActiveFilters(filters) && (
              <span className="filter-indicator" aria-label={`Showing ${filteredTasks.length} of ${allTasks.length} tasks with active filters`}>
                {filteredTasks.length} of {allTasks.length} tasks
                {filters.project && ` • ${displayedProjects.length} of ${projects.length} projects`}
              </span>
            )}
            {currentTasksInfo.totalCurrentTasks > 0 && (
              <span className="current-tasks-indicator" aria-label={`${currentTasksInfo.totalCurrentTasks} active tasks`}>
                ⭐ {currentTasksInfo.totalCurrentTasks} active
              </span>
            )}
            {(urgentSummary.overdueCount > 0 || urgentSummary.approachingCount > 0) && (
              <div className="urgent-indicators" role="alert" aria-label="Urgent tasks requiring attention">
                {urgentSummary.overdueCount > 0 && (
                  <span className="overdue-indicator" aria-label={`${urgentSummary.overdueCount} overdue tasks`}>
                    {urgentSummary.overdueCount} overdue
                  </span>
                )}
                {urgentSummary.approachingCount > 0 && (
                  <span className="approaching-indicator" aria-label={`${urgentSummary.approachingCount} tasks due soon`}>
                    {urgentSummary.approachingCount} due soon
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
        
        <div className="header-right" role="toolbar" aria-label="Main actions">
          <div className="filter-container" ref={filterDropdownRef}>
            <button 
              className={`toolbar-btn ${showFilters ? 'active' : ''}`}
              onClick={(e) => {
                if (!showFilters) {
                  // When opening, sync temp filters with current filters and calculate position
                  setTempFilters({...filters})
                  const position = calculateDropdownPosition(e.currentTarget)
                  setFilterDropdownPosition(position)
                }
                setShowFilters(!showFilters)
                accessibilityService.announce(showFilters ? 'Filters closed' : 'Filters opened')
                if (mobileService.isMobile()) {
                  mobileService.hapticFeedback('light')
                }
              }}
              title="Toggle filters (Ctrl+F)"
              aria-expanded={showFilters}
              aria-controls="filter-dropdown"
              data-action="toggle-filters"
            >
              <span className="btn-icon" aria-hidden="true">🔍</span>
              <span className="btn-text">Filters</span>
              {hasActiveFilters(filters) && <span className="filter-dot" aria-label="Active filters"></span>}
            </button>

            {showFilters && (
              <div 
                id="filter-dropdown"
                className="filter-dropdown"
                role="menu"
                aria-label="Filter options"
                style={{
                  position: 'fixed',
                  top: `${filterDropdownPosition.top}px`,
                  ...(filterDropdownPosition.left !== undefined ? {
                    left: `${filterDropdownPosition.left}px`,
                    right: `${filterDropdownPosition.right}px`,
                    width: `${filterDropdownPosition.width}px`
                  } : {
                    right: `${filterDropdownPosition.right}px`
                  }),
                  zIndex: 9999
                }}
              >
                <div className="filter-header">
                  <h3>Filter Tasks</h3>
                  <button 
                    className="close-filter-btn"
                    onClick={() => setShowFilters(false)}
                    aria-label="Close filters"
                  >
                    ×
                  </button>
                </div>

                <div className="filter-content">
                  <div className="filter-section">
                    <label className="filter-label">
                      <span>Search tasks:</span>
                      <input
                        type="text"
                        value={tempFilters.search}
                        onChange={(e) => setTempFilters({...tempFilters, search: e.target.value})}
                        placeholder="Search by title or description..."
                        className="filter-input"
                      />
                    </label>
                  </div>

                  <div className="filter-section">
                    <label className="filter-label">
                      <span>Priority:</span>
                      <select
                        value={tempFilters.priority}
                        onChange={(e) => setTempFilters({...tempFilters, priority: e.target.value})}
                        className="filter-select"
                      >
                        <option value="">All Priorities</option>
                        <option value="H">High</option>
                        <option value="M">Medium</option>
                        <option value="L">Low</option>
                      </select>
                    </label>
                  </div>

                  <div className="filter-section">
                    <label className="filter-label">
                      <span>Status:</span>
                      <select
                        value={tempFilters.status}
                        onChange={(e) => setTempFilters({...tempFilters, status: e.target.value})}
                        className="filter-select"
                      >
                        <option value="">All Statuses</option>
                        <option value="To Do">To Do</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Done">Done</option>
                      </select>
                    </label>
                  </div>

                  <div className="filter-section">
                    <label className="filter-label">
                      <span>Project:</span>
                      <select
                        value={tempFilters.project}
                        onChange={(e) => setTempFilters({...tempFilters, project: e.target.value})}
                        className="filter-select"
                      >
                        <option value="">All Projects</option>
                        {projects.map(project => (
                          <option key={project.id} value={project.id}>
                            {project.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="filter-section">
                    <label className="filter-label">
                      <span>Due Date:</span>
                      <select
                        value={tempFilters.dueDate}
                        onChange={(e) => setTempFilters({...tempFilters, dueDate: e.target.value})}
                        className="filter-select"
                      >
                        <option value="">All Tasks</option>
                        <option value="overdue">Overdue</option>
                        <option value="today">Due Today</option>
                        <option value="tomorrow">Due Tomorrow</option>
                        <option value="this_week">Due This Week</option>
                        <option value="next_week">Due Next Week</option>
                        <option value="no_due_date">No Due Date</option>
                      </select>
                    </label>
                  </div>

                  <div className="filter-section">
                    <label className="filter-label">
                      <span>Task Type:</span>
                      <select
                        value={tempFilters.type}
                        onChange={(e) => setTempFilters({...tempFilters, type: e.target.value})}
                        className="filter-select"
                      >
                        <option value="">All Types</option>
                        <option value="priority">Priority Tasks</option>
                        <option value="time_based">Time-Based Tasks</option>
                        <option value="recurring">Recurring Tasks</option>
                      </select>
                    </label>
                  </div>
                </div>

                <div className="filter-actions">
                  <button
                    className="clear-filters-btn"
                    onClick={() => {
                      setTempFilters(createDefaultFilters())
                      accessibilityService.announce('Filters cleared')
                    }}
                    disabled={!hasActiveFilters(tempFilters)}
                  >
                    Clear All
                  </button>
                  
                  <div className="filter-action-buttons">
                    <button
                      className="cancel-filters-btn"
                      onClick={() => {
                        setTempFilters({...filters}) // Reset to current filters
                        setShowFilters(false)
                        accessibilityService.announce('Filter changes cancelled')
                      }}
                    >
                      Cancel
                    </button>
                    
                    <button
                      className="apply-filters-btn"
                      onClick={() => {
                        setFilters({...tempFilters})
                        setShowFilters(false)
                        accessibilityService.announce('Filters applied')
                        if (mobileService.isMobile()) {
                          mobileService.hapticFeedback('medium')
                        }
                      }}
                    >
                      Apply Filters
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Hamburger Menu */}
          <div className="hamburger-menu-container" ref={hamburgerMenuRef}>
            <button 
              className={`toolbar-btn hamburger-btn ${showHamburgerMenu ? 'active' : ''}`}
              onClick={() => {
                setShowHamburgerMenu(!showHamburgerMenu)
                accessibilityService.announce(showHamburgerMenu ? 'Menu closed' : 'Menu opened')
                if (mobileService.isMobile()) {
                  mobileService.hapticFeedback('light')
                }
              }}
              onKeyDown={handleHamburgerKeyDown}
              title="Main menu"
              aria-expanded={showHamburgerMenu}
              aria-haspopup="true"
              aria-controls="hamburger-dropdown"
              aria-label="Main menu"
            >
              <span className="btn-icon" aria-hidden="true">☰</span>
              <span className="btn-text">Menu</span>
              {/* Show indicator if there are archived items or recycle bin items */}
              {(getArchivedTasksCount() > 0 || getRecycleBinCount() > 0) && (
                <span 
                  className="menu-indicator" 
                  aria-label={`${getArchivedTasksCount()} archived, ${getRecycleBinCount()} in recycle bin`}
                ></span>
              )}
            </button>

            {showHamburgerMenu && (
              <div 
                id="hamburger-dropdown"
                className="hamburger-dropdown"
                role="menu"
                aria-label="Main menu options"
                onKeyDown={handleHamburgerKeyDown}
              >
                <button 
                  className="dropdown-item"
                  onClick={() => {
                    setShowArchive(true)
                    setShowHamburgerMenu(false)
                    accessibilityService.announce('Archive opened')
                    if (mobileService.isMobile()) {
                      mobileService.hapticFeedback('light')
                    }
                  }}
                  title="View archived tasks (Ctrl+Shift+A)"
                  role="menuitem"
                  aria-describedby="archive-desc"
                >
                  <span className="dropdown-icon" aria-hidden="true">📦</span>
                  <span className="dropdown-text">Archive</span>
                  {getArchivedTasksCount() > 0 && (
                    <span className="dropdown-badge" aria-label={`${getArchivedTasksCount()} archived tasks`}>
                      {getArchivedTasksCount()}
                    </span>
                  )}
                </button>
                <div id="archive-desc" className="sr-only">
                  View and manage archived tasks
                </div>

                <button 
                  className="dropdown-item"
                  onClick={() => {
                    setShowRecycleBin(true)
                    setShowHamburgerMenu(false)
                    accessibilityService.announce('Recycle bin opened')
                    if (mobileService.isMobile()) {
                      mobileService.hapticFeedback('light')
                    }
                  }}
                  title="View recycle bin (Ctrl+Shift+R)"
                  role="menuitem"
                  aria-describedby="recycle-desc"
                >
                  <span className="dropdown-icon" aria-hidden="true">🗑️</span>
                  <span className="dropdown-text">Recycle Bin</span>
                  {getRecycleBinCount() > 0 && (
                    <span className="dropdown-badge" aria-label={`${getRecycleBinCount()} items in recycle bin`}>
                      {getRecycleBinCount()}
                    </span>
                  )}
                </button>
                <div id="recycle-desc" className="sr-only">
                  View and restore deleted projects and tasks
                </div>

                <button 
                  className="dropdown-item"
                  onClick={() => {
                    setShowSettings(true)
                    setShowHamburgerMenu(false)
                    accessibilityService.announce('Settings opened')
                    if (mobileService.isMobile()) {
                      mobileService.hapticFeedback('light')
                    }
                  }}
                  title="Application settings"
                  role="menuitem"
                  aria-describedby="settings-desc"
                >
                  <span className="dropdown-icon" aria-hidden="true">⚙️</span>
                  <span className="dropdown-text">Settings</span>
                </button>
                <div id="settings-desc" className="sr-only">
                  Configure application preferences and options
                </div>

                <div className="dropdown-divider" role="separator" aria-hidden="true"></div>

                <button 
                  className="dropdown-item primary"
                  onClick={() => {
                    setShowCreateProject(true)
                    setShowHamburgerMenu(false)
                    accessibilityService.announce('New project dialog opened')
                    if (mobileService.isMobile()) {
                      mobileService.hapticFeedback('medium')
                    }
                  }}
                  title="Create new project (Ctrl+N)"
                  role="menuitem"
                  aria-describedby="new-project-desc"
                >
                  <span className="dropdown-icon" aria-hidden="true">+</span>
                  <span className="dropdown-text">New Project</span>
                </button>
                <div id="new-project-desc" className="sr-only">
                  Create a new project to organize your tasks
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Active Filters Summary */}
      {hasActiveFilters(filters) && (
        <div className="active-filters-summary" role="status" aria-live="polite">
          <div className="summary-content">
            <span className="summary-label">Active filters:</span>
            {getActiveFiltersSummary(filters, projects).map((summary, index) => (
              <span key={index} className="filter-summary-item">
                {summary}
              </span>
            ))}
            <button 
              className="clear-all-filters-btn"
              onClick={() => setFilters(createDefaultFilters())}
              title="Clear all filters"
            >
              Clear All
            </button>
          </div>
        </div>
      )}

      <main id="main-content" role="main" aria-label="Kanban board with project columns">
        <DndContext
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div 
            className="kanban-columns" 
            role="region" 
            aria-label="Project columns"
            data-single-project={displayedProjects.length === 1 ? "true" : "false"}
          >
            <SortableContext 
              items={displayedProjects.map(p => p.id)}
              strategy={horizontalListSortingStrategy}
            >
              {displayedProjects.map(project => (
                <ProjectColumn
                  key={project.id}
                  project={project}
                  tasks={getTasksByProject(project.id)}
                  onCreateTask={() => handleCreateTask(project.id)}
                  onDeleteProject={() => handleDeleteProject(project.id)}
                  onClearCompleted={handleClearCompleted}
                  onTaskClick={handleTaskClick}
                  currentTime={currentTime}
                  searchTerm={filters.search}
                  aria-label={`${project.name} project column`}
                />
              ))}
            </SortableContext>
          </div>

          <DragOverlay>
            {activeTask ? (
              <TaskCard 
                task={activeTask} 
                isDragging 
                currentTime={currentTime} 
                searchTerm={filters.search}
                aria-label={`Dragging task: ${activeTask.title}`}
              />
            ) : null}
          </DragOverlay>
        </DndContext>

        {projects.length === 0 && (
          <div className="empty-state" role="status" aria-live="polite">
            <h2>No Projects Yet</h2>
            <p>Create your first project to start organizing your tasks.</p>
            <button 
              className="create-project-btn primary"
              onClick={() => {
                setShowCreateProject(true)
                accessibilityService.announce('New project dialog opened')
                if (mobileService.isMobile()) {
                  mobileService.hapticFeedback('medium')
                }
              }}
              aria-describedby="create-first-project-help"
            >
              <span aria-hidden="true">+</span> Create First Project
            </button>
            <div id="create-first-project-help" className="sr-only">
              Creates your first project to start organizing tasks
            </div>
          </div>
        )}

        {projects.length > 0 && displayedProjects.length === 0 && filters.project && (
          <div className="empty-state" role="status" aria-live="polite">
            <h2>Project Not Found</h2>
            <p>The selected project could not be found or may have been deleted.</p>
            <button 
              className="clear-filters-btn"
              onClick={() => {
                setFilters(createDefaultFilters())
                accessibilityService.announce('Project filter cleared')
              }}
            >
              Clear Project Filter
            </button>
          </div>
        )}
      </main>

      {displayedProjects.length > 0 && filteredTasks.length === 0 && hasActiveFilters(filters) && (
        <div className="empty-state">
          <h2>No Tasks Match Your Filters</h2>
          <p>Try adjusting your filters to see more tasks.</p>
          <button 
            className="clear-filters-btn"
            onClick={() => setFilters(createDefaultFilters())}
          >
            Clear Filters
          </button>
        </div>
      )}

      {showCreateTask && (
        <CreateTaskModal
          projectId={selectedProjectId}
          onClose={() => setShowCreateTask(false)}
          onTaskCreated={handleTaskCreated}
        />
      )}

      {showCreateProject && (
        <CreateProjectModal
          onClose={() => setShowCreateProject(false)}
          onProjectCreated={handleProjectCreated}
        />
      )}

      {selectedTask && (
        <TaskDetail
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onTaskUpdate={(updatedTask) => {
            loadData() // Reload data to get updated task with subtasks
            setSelectedTask(updatedTask) // Update the selected task
          }}
          onTaskDelete={(taskId) => {
            loadData() // Reload data after deletion
            setSelectedTask(null) // Close the modal
          }}
          currentTime={currentTime}
        />
      )}

      {showSettings && (
        <div className="modal-overlay" onClick={() => setShowSettings(false)}>
          <div className="modal-content settings-modal-content" onClick={(e) => e.stopPropagation()}>
            <Settings 
              onClose={() => setShowSettings(false)}
              onDataChanged={() => {
                loadData()
              }}
            />
          </div>
        </div>
      )}

      {showArchive && (
        <ArchiveView
          onClose={() => setShowArchive(false)}
          onTaskRestore={handleRestoreTask}
        />
      )}

      {/* Recycle Bin View */}
      {showRecycleBin && (
        <RecycleBinView
          isVisible={showRecycleBin}
          onClose={() => setShowRecycleBin(false)}
          onRestore={() => loadData()}
        />
      )}

      {/* Re-enable UndoSnackbar */}
      <UndoSnackbar />
    </div>
  )
}
