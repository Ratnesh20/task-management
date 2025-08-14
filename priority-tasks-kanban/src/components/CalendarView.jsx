import React, { useState, useEffect } from 'react'
import { dataService } from '../services/DataService.js'
import { CalendarViewType, filterTasksBySelectedDate, createDateFilter } from '../utils/calendarLogic.js'
import Calendar from './Calendar.jsx'
import KanbanBoard from './KanbanBoard.jsx'
import './CalendarView.css'

export default function CalendarView({ currentTime = new Date() }) {
  const [projects, setProjects] = useState([])
  const [allTasks, setAllTasks] = useState([])
  const [selectedDate, setSelectedDate] = useState(null)
  const [calendarViewType, setCalendarViewType] = useState(CalendarViewType.MONTH)
  const [showKanban, setShowKanban] = useState(false)
  const [dateFilter, setDateFilter] = useState(null)

  // Load data
  const loadData = () => {
    try {
      const loadedProjects = dataService.getAllProjects()
      const loadedTasks = dataService.getAllTasks()
      
      setProjects(loadedProjects)
      setAllTasks(loadedTasks)
    } catch (error) {
      console.error('Error loading data:', error)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Handle date selection
  const handleDateSelect = (date) => {
    setSelectedDate(date)
    setDateFilter(createDateFilter(date))
    setShowKanban(true)
  }

  // Handle clearing date selection
  const handleClearDateFilter = () => {
    setSelectedDate(null)
    setDateFilter(null)
    setShowKanban(false)
  }

  // Handle calendar view type change
  const handleCalendarViewTypeChange = (viewType) => {
    setCalendarViewType(viewType)
  }

  // Filter tasks based on selected date
  const filteredTasks = selectedDate 
    ? filterTasksBySelectedDate(allTasks, selectedDate)
    : allTasks

  // Get time-based tasks for calendar display
  const timeBasedTasks = allTasks.filter(task => task.type === 'TIME' && task.due_datetime)

  return (
    <div className="calendar-view">
      {/* Compact Toolbar */}
      <div className="calendar-toolbar">
        <div className="toolbar-left">
          {selectedDate && (
            <div className="date-filter-info">
              <span className="filter-label">{dateFilter?.label}</span>
              <button 
                className="clear-filter-btn"
                onClick={handleClearDateFilter}
                title="Clear date filter"
              >
                ×
              </button>
            </div>
          )}
        </div>
        
        <div className="toolbar-right">
          <button
            className={`toolbar-btn ${showKanban ? 'active' : ''}`}
            onClick={() => setShowKanban(!showKanban)}
            title={showKanban ? 'Hide Kanban' : 'Show Kanban'}
          >
            <span className="btn-icon">📋</span>
            <span className="btn-text">{showKanban ? 'Hide Kanban' : 'Show Kanban'}</span>
          </button>
        </div>
      </div>

      <div className={`calendar-view-content ${showKanban ? 'split-view' : 'calendar-only'}`}>
        <div className="calendar-section">
          <Calendar
            tasks={timeBasedTasks}
            onDateSelect={handleDateSelect}
            selectedDate={selectedDate}
            initialViewType={calendarViewType}
            currentTime={currentTime}
          />
        </div>

        {showKanban && (
          <div className="kanban-section">
            <div className="kanban-header">
              <h3>
                {selectedDate 
                  ? `Tasks for ${dateFilter?.label?.replace('Tasks for ', '')}`
                  : 'All Tasks'
                }
              </h3>
              {selectedDate && (
                <span className="task-count">
                  {filteredTasks.length} task{filteredTasks.length !== 1 ? 's' : ''}
                </span>
              )}
            </div>
            
            <div className="kanban-container">
              <KanbanBoard
                projects={projects}
                allTasks={filteredTasks}
                currentTime={currentTime}
                dateFilter={dateFilter}
                onDataChange={loadData}
              />
            </div>
          </div>
        )}
      </div>

      {!showKanban && selectedDate && (
        <div className="calendar-footer">
          <div className="selected-date-info">
            <h3>{dateFilter?.label}</h3>
            <p>
              {filteredTasks.length} task{filteredTasks.length !== 1 ? 's' : ''} scheduled
              {filteredTasks.length > 0 && (
                <button 
                  className="show-tasks-btn"
                  onClick={() => setShowKanban(true)}
                >
                  View Tasks
                </button>
              )}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
