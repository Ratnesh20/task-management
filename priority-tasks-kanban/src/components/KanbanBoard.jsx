import React, { useState, useEffect, useRef } from 'react'
import { DndContext, DragOverlay, closestCenter } from '@dnd-kit/core'
import { SortableContext, horizontalListSortingStrategy } from '@dnd-kit/sortable'
import { dataService } from '../services/DataService.js'
import { timeManager } from '../services/TimeManager.js'
import { filterTasks, createDefaultFilters } from '../utils/taskFilters.js'
import { getCurrentTasksSummary } from '../utils/currentTaskLogic.js'
import ProjectColumn from './ProjectColumn.jsx'
import TaskCard from './TaskCard.jsx'
import TaskDetail from './TaskDetail.jsx'
import CreateTaskModal from './CreateTaskModal.jsx'
import CreateProjectModal from './CreateProjectModal.jsx'
import FilterPanel from './FilterPanel.jsx'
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
  const [selectedProjectId, setSelectedProjectId] = useState(null)
  const [filters, setFilters] = useState(createDefaultFilters())
  const [showFilters, setShowFilters] = useState(false)
  const [currentTime, setCurrentTime] = useState(new Date())
  const filterDropdownRef = useRef(null)

  // Handle click outside filter dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filterDropdownRef.current && !filterDropdownRef.current.contains(event.target)) {
        setShowFilters(false)
      }
    }

    if (showFilters) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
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

  const loadData = () => {
    setProjects(dataService.getAllProjects())
    setAllTasks(dataService.getAllTasks())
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

  const handleDeleteProject = (projectId) => {
    if (window.confirm('Are you sure you want to delete this project? This action cannot be undone.')) {
      try {
        dataService.deleteProject(projectId)
        loadData()
      } catch (error) {
        alert(`Cannot delete project: ${error.message}`)
      }
    }
  }

  const handleFiltersChange = (newFilters) => {
    setFilters(newFilters)
  }

  const clearAllFilters = () => {
    setFilters(createDefaultFilters())
    setShowFilters(false)
  }

  const handleTaskClick = (task) => {
    setSelectedTask(task)
  }

  const getTasksByProject = (projectId) => {
    return filteredTasks.filter(task => task.project_id === projectId && !task.archived)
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
          {/* Compact Filter Dropdown */}
          <div className="filter-dropdown" ref={filterDropdownRef}>
            <button 
              className={`toolbar-btn ${showFilters ? 'active' : ''}`}
              onClick={() => setShowFilters(!showFilters)}
              title="Toggle filters"
            >
              <span className="btn-icon">⚙️</span>
              <span className="btn-text">Filters</span>
              {hasActiveFilters() && <span className="filter-dot"></span>}
            </button>
            
            {showFilters && (
              <div className="filter-dropdown-menu">
                <div className="filter-section">
                  <label>Status:</label>
                  <select 
                    value={filters.status}
                    onChange={(e) => handleFiltersChange({
                      ...filters,
                      status: e.target.value
                    })}
                  >
                    <option value="all">All Status</option>
                    <option value="To Do">To Do</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
                
                <div className="filter-section">
                  <label>Type:</label>
                  <select 
                    value={filters.taskType}
                    onChange={(e) => handleFiltersChange({
                      ...filters,
                      taskType: e.target.value
                    })}
                  >
                    <option value="all">All Types</option>
                    <option value="Time">Time-based</option>
                    <option value="Priority">Priority-based</option>
                  </select>
                </div>
                
                <div className="filter-section">
                  <label>Priority:</label>
                  <select 
                    value={filters.priority}
                    onChange={(e) => handleFiltersChange({
                      ...filters,
                      priority: e.target.value
                    })}
                  >
                    <option value="all">All Priorities</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div className="filter-section">
                  <label>Project:</label>
                  <select 
                    value={filters.projectId}
                    onChange={(e) => handleFiltersChange({
                      ...filters,
                      projectId: e.target.value
                    })}
                  >
                    <option value="all">All Projects</option>
                    {projects.map(project => (
                      <option key={project.id} value={project.id}>
                        {project.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="filter-section">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={filters.showOverdueOnly}
                      onChange={(e) => handleFiltersChange({
                        ...filters,
                        showOverdueOnly: e.target.checked
                      })}
                    />
                    Show overdue only
                  </label>
                </div>
                
                {hasActiveFilters() && (
                  <div className="filter-actions">
                    <button 
                      className="clear-filters-btn"
                      onClick={clearAllFilters}
                    >
                      Clear All
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
          
          <button 
            className="toolbar-btn"
            onClick={() => setShowSettings(true)}
            title="Settings"
          >
            <span className="btn-icon">⚙️</span>
            <span className="btn-text">Settings</span>
          </button>
          
          <button 
            className="toolbar-btn primary"
            onClick={() => setShowCreateProject(true)}
            title="Create new project"
          >
            <span className="btn-icon">+</span>
            <span className="btn-text">New Project</span>
          </button>
        </div>
      </div>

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
                onTaskClick={handleTaskClick}
                currentTime={currentTime}
              />
            ))}
          </SortableContext>
        </div>

        <DragOverlay>
          {activeTask ? (
            <TaskCard task={activeTask} isDragging currentTime={currentTime} />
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
    </div>
  )
}
