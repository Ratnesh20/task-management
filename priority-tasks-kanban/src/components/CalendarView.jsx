import React, { useState, useEffect } from 'react'
import { dataService } from '../services/DataService.js'
import { CalendarViewType, filterTasksBySelectedDate, createDateFilter } from '../utils/calendarLogic.js'
import Calendar from './Calendar.jsx'
import KanbanBoard from './KanbanBoard.jsx'
import DayTaskList from './DayTaskList.jsx'
import './CalendarView.css'

export default function CalendarView({ currentTime = new Date(), currentView, onViewChange, ViewType }) {
  const [projects, setProjects] = useState([])
  const [allTasks, setAllTasks] = useState([])
  const [selectedDate, setSelectedDate] = useState(null)
  const [calendarViewType, setCalendarViewType] = useState(CalendarViewType.MONTH)
  const [showKanban, setShowKanban] = useState(false)
  const [showDayList, setShowDayList] = useState(false)
  const [dateFilter, setDateFilter] = useState(null)
  const [selectedTask, setSelectedTask] = useState(null)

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
    setShowDayList(false)
  }

  // Handle showing day list view
  const handleShowDayList = (date) => {
    setSelectedDate(date)
    setShowDayList(true)
    setShowKanban(false)
  }

  // Handle clearing date selection
  const handleClearDateFilter = () => {
    setSelectedDate(null)
    setDateFilter(null)
    setShowKanban(false)
    setShowDayList(false)
  }

  // Handle calendar view type change
  const handleCalendarViewTypeChange = (viewType) => {
    setCalendarViewType(viewType)
  }

  // Handle task click
  const handleTaskClick = (task) => {
    setSelectedTask(task)
  }

  // Handle date change from day list
  const handleDayListDateChange = (date) => {
    setSelectedDate(date)
    setDateFilter(createDateFilter(date))
  }

  // Filter tasks based on selected date
  const filteredTasks = selectedDate 
    ? filterTasksBySelectedDate(allTasks, selectedDate)
    : allTasks

  // Get time-based tasks for calendar display
  const timeBasedTasks = allTasks.filter(task => task.type === 'TIME' && task.due_datetime)

  return (
    <div className="calendar-view">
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
        </div>
        
        <div className="header-right">
          <div className="calendar-view-controls">
            <button
              className={`toolbar-btn ${showDayList ? 'active' : ''}`}
              onClick={() => {
                if (selectedDate) {
                  handleShowDayList(selectedDate)
                } else {
                  handleShowDayList(new Date())
                }
              }}
              title="Day List View"
            >
              <span className="btn-icon">📋</span>
              <span className="btn-text">Day List</span>
            </button>
            
            <button
              className={`toolbar-btn ${showKanban ? 'active' : ''}`}
              onClick={() => {
                if (selectedDate) {
                  handleDateSelect(selectedDate)
                } else {
                  setShowKanban(!showKanban)
                }
              }}
              title={showKanban ? 'Hide Kanban' : 'Show Kanban'}
            >
              <span className="btn-icon">📊</span>
              <span className="btn-text">{showKanban ? 'Hide Kanban' : 'Show Kanban'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className={`calendar-view-content ${showKanban ? 'split-view' : showDayList ? 'day-list-view' : 'calendar-only'}`}>
        <div className="calendar-section">
          <Calendar
            tasks={timeBasedTasks}
            onDateSelect={handleDateSelect}
            onDateDoubleClick={handleShowDayList}
            selectedDate={selectedDate}
            initialViewType={calendarViewType}
            currentTime={currentTime}
          />
        </div>

        {showDayList && (
          <div className="day-list-section">
            <DayTaskList
              selectedDate={selectedDate}
              allTasks={allTasks}
              onTaskClick={handleTaskClick}
              onDateChange={handleDayListDateChange}
              currentTime={currentTime}
            />
          </div>
        )}

        {showKanban && !showDayList && (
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
