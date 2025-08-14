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
import ProjectColumn from './ProjectColumn.jsx'
import TaskCard from './TaskCard.jsx'
import TaskDetail from './TaskDetail.jsx'
import CreateTaskModal from './CreateTaskModal.jsx'
import CreateProjectModal from './CreateProjectModal.jsx'
import FilterPanel from './FilterPanel.jsx'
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
  const [presets, setPresets] = useState([])
  const [showFilters, setShowFilters] = useState(false)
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
    <div className="kanban-board">
      {/* Unified Header - Single Row */}
      <div className="unified-header">
        <div className="header-left">
          <div className="app-title">
            <h1>Priority Tasks</h1>
          </div>
          
          <nav className="view-switcher">
            <button
              className={`view-button ${currentView === ViewType.KANBAN ? 'active' : ''}`}
              onClick={() => onViewChange(ViewType.KANBAN)}
              title="Kanban Board View"
            >
              📋 Kanban
            </button>
            <button
              className={`view-button ${currentView === ViewType.CALENDAR ? 'active' : ''}`}
              onClick={() => onViewChange(ViewType.CALENDAR)}
              title="Calendar View"
            >
              📅 Calendar
            </button>
          </nav>
          
          <div className="quick-stats">
            {hasActiveFilters() && (
              <span className="filter-indicator">
                {filteredTasks.length} of {allTasks.length} tasks
              </span>
            )}
            {currentTasksInfo.totalCurrentTasks > 0 && (
              <span className="current-tasks-indicator">
                ⭐ {currentTasksInfo.totalCurrentTasks} active
              </span>
            )}
            {(urgentSummary.overdueCount > 0 || urgentSummary.approachingCount > 0) && (
              <div className="urgent-indicators">
                {urgentSummary.overdueCount > 0 && (
                  <span className="overdue-indicator">
                    {urgentSummary.overdueCount} overdue
                  </span>
                )}
                {urgentSummary.approachingCount > 0 && (
                  <span className="approaching-indicator">
                    {urgentSummary.approachingCount} due soon
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
        
        <div className="header-right">
          <button 
            className={`toolbar-btn ${showFilters ? 'active' : ''}`}
            onClick={() => setShowFilters(!showFilters)}
            title="Toggle filters"
          >
            <span className="btn-icon">🔍</span>
            <span className="btn-text">Filters</span>
            {hasActiveFilters(filters) && <span className="filter-dot"></span>}
          </button>

          {/* Hamburger Menu */}
          <div className="hamburger-menu-container" ref={hamburgerMenuRef}>
            <button 
              className={`toolbar-btn hamburger-btn ${showHamburgerMenu ? 'active' : ''}`}
              onClick={() => setShowHamburgerMenu(!showHamburgerMenu)}
              onKeyDown={handleHamburgerKeyDown}
              title="Menu"
              aria-expanded={showHamburgerMenu}
              aria-haspopup="true"
            >
              <span className="btn-icon">☰</span>
              <span className="btn-text">Menu</span>
              {/* Show indicator if there are archived items or recycle bin items */}
              {(getArchivedTasksCount() > 0 || getRecycleBinCount() > 0) && (
                <span className="menu-indicator" title={`${getArchivedTasksCount()} archived, ${getRecycleBinCount()} in recycle bin`}></span>
              )}
            </button>

            {showHamburgerMenu && (
              <div 
                className="hamburger-dropdown"
                role="menu"
                aria-label="Main menu"
                onKeyDown={handleHamburgerKeyDown}
              >
                <button 
                  className="dropdown-item"
                  onClick={() => {
                    setShowArchive(true)
                    setShowHamburgerMenu(false)
                  }}
                  title="View archived tasks"
                  role="menuitem"
                >
                  <span className="dropdown-icon">📦</span>
                  <span className="dropdown-text">Archive</span>
                  {getArchivedTasksCount() > 0 && (
                    <span className="dropdown-badge">{getArchivedTasksCount()}</span>
                  )}
                </button>

                <button 
                  className="dropdown-item"
                  onClick={() => {
                    setShowRecycleBin(true)
                    setShowHamburgerMenu(false)
                  }}
                  title="View recycle bin"
                  role="menuitem"
                >
                  <span className="dropdown-icon">🗑️</span>
                  <span className="dropdown-text">Recycle Bin</span>
                  {getRecycleBinCount() > 0 && (
                    <span className="dropdown-badge">{getRecycleBinCount()}</span>
                  )}
                </button>

                <button 
                  className="dropdown-item"
                  onClick={() => {
                    setShowSettings(true)
                    setShowHamburgerMenu(false)
                  }}
                  title="Settings"
                  role="menuitem"
                >
                  <span className="dropdown-icon">⚙️</span>
                  <span className="dropdown-text">Settings</span>
                </button>

                <div className="dropdown-divider" role="separator"></div>

                <button 
                  className="dropdown-item primary"
                  onClick={() => {
                    setShowCreateProject(true)
                    setShowHamburgerMenu(false)
                  }}
                  title="Create new project"
                  role="menuitem"
                >
                  <span className="dropdown-icon">+</span>
                  <span className="dropdown-text">New Project</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filter Panel */}
      <FilterPanel
        projects={projects}
        filters={filters}
        onFiltersChange={handleFiltersChange}
        presets={presets}
        onPresetSave={handlePresetSave}
        onPresetLoad={handlePresetLoad}
        onPresetDelete={handlePresetDelete}
        onPresetRename={handlePresetRename}
        isVisible={showFilters}
        onToggle={() => setShowFilters(!showFilters)}
      />

      {/* Active Filters Summary */}
      {hasActiveFilters(filters) && (
        <div className="active-filters-summary">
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

      <DndContext
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="kanban-columns">
          <SortableContext 
            items={projects.map(p => p.id)}
            strategy={horizontalListSortingStrategy}
          >
            {projects.map(project => (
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
              />
            ))}
          </SortableContext>
        </div>

        <DragOverlay>
          {activeTask ? (
            <TaskCard task={activeTask} isDragging currentTime={currentTime} searchTerm={filters.search} />
          ) : null}
        </DragOverlay>
      </DndContext>

      {projects.length === 0 && (
        <div className="empty-state">
          <h2>No Projects Yet</h2>
          <p>Create your first project to start organizing your tasks.</p>
          <button 
            className="create-project-btn primary"
            onClick={() => setShowCreateProject(true)}
          >
            Create First Project
          </button>
        </div>
      )}

      {projects.length > 0 && filteredTasks.length === 0 && hasActiveFilters() && (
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
