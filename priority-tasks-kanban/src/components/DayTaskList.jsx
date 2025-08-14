import React, { useState, useEffect, useRef, useCallback } from 'react'
import { format, addDays, subDays, isSameDay } from 'date-fns'
import { TaskType } from '../models/types.js'
import { sortTasksByTime } from '../utils/calendarLogic.js'
import TaskCard from './TaskCard.jsx'
import './DayTaskList.css'

export default function DayTaskList({
  selectedDate,
  allTasks,
  onTaskClick,
  onDateChange,
  currentTime = new Date()
}) {
  const [loadedDays, setLoadedDays] = useState([])
  const [isLoadingPrevious, setIsLoadingPrevious] = useState(false)
  const [isLoadingNext, setIsLoadingNext] = useState(false)
  const scrollContainerRef = useRef(null)
  const selectedDayRef = useRef(null)

  // Initialize with selected date and surrounding days
  useEffect(() => {
    if (selectedDate) {
      const initialDays = []
      for (let i = -7; i <= 7; i++) {
        const date = addDays(selectedDate, i)
        const dayTasks = allTasks.filter(task => 
          task.type === TaskType.TIME && 
          task.due_datetime && 
          isSameDay(new Date(task.due_datetime), date)
        )
        initialDays.push({
          date,
          dateString: format(date, 'yyyy-MM-dd'),
          tasks: sortTasksByTime(dayTasks),
          isSelected: isSameDay(date, selectedDate)
        })
      }
      setLoadedDays(initialDays)
    }
  }, [selectedDate, allTasks])

  // Scroll to selected day when it changes
  useEffect(() => {
    if (selectedDayRef.current) {
      selectedDayRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      })
    }
  }, [selectedDate])

  // Load more days when scrolling near the edges
  const handleScroll = useCallback(() => {
    const container = scrollContainerRef.current
    if (!container) return

    const { scrollTop, scrollHeight, clientHeight } = container
    const scrollPercentage = scrollTop / (scrollHeight - clientHeight)

    // Load previous days when scrolling near the top
    if (scrollPercentage < 0.1 && !isLoadingPrevious && loadedDays.length > 0) {
      setIsLoadingPrevious(true)
      
      setTimeout(() => {
        const firstDay = loadedDays[0]
        const newDays = []
        
        for (let i = 7; i >= 1; i--) {
          const date = subDays(firstDay.date, i)
          const dayTasks = allTasks.filter(task => 
            task.type === TaskType.TIME && 
            task.due_datetime && 
            isSameDay(new Date(task.due_datetime), date)
          )
          newDays.push({
            date,
            dateString: format(date, 'yyyy-MM-dd'),
            tasks: sortTasksByTime(dayTasks),
            isSelected: selectedDate && isSameDay(date, selectedDate)
          })
        }
        
        setLoadedDays(prev => [...newDays, ...prev])
        setIsLoadingPrevious(false)
      }, 300)
    }

    // Load next days when scrolling near the bottom
    if (scrollPercentage > 0.9 && !isLoadingNext && loadedDays.length > 0) {
      setIsLoadingNext(true)
      
      setTimeout(() => {
        const lastDay = loadedDays[loadedDays.length - 1]
        const newDays = []
        
        for (let i = 1; i <= 7; i++) {
          const date = addDays(lastDay.date, i)
          const dayTasks = allTasks.filter(task => 
            task.type === TaskType.TIME && 
            task.due_datetime && 
            isSameDay(new Date(task.due_datetime), date)
          )
          newDays.push({
            date,
            dateString: format(date, 'yyyy-MM-dd'),
            tasks: sortTasksByTime(dayTasks),
            isSelected: selectedDate && isSameDay(date, selectedDate)
          })
        }
        
        setLoadedDays(prev => [...prev, ...newDays])
        setIsLoadingNext(false)
      }, 300)
    }
  }, [loadedDays, isLoadingPrevious, isLoadingNext, allTasks, selectedDate])

  // Attach scroll listener
  useEffect(() => {
    const container = scrollContainerRef.current
    if (container) {
      container.addEventListener('scroll', handleScroll)
      return () => container.removeEventListener('scroll', handleScroll)
    }
  }, [handleScroll])

  const handleDayClick = (date) => {
    if (onDateChange) {
      onDateChange(date)
    }
  }

  const renderDaySection = (dayData) => {
    const { date, dateString, tasks, isSelected } = dayData
    const isToday = isSameDay(date, currentTime)
    
    return (
      <div 
        key={dateString}
        ref={isSelected ? selectedDayRef : null}
        className={`day-section ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''}`}
        onClick={() => handleDayClick(date)}
      >
        <div className="day-header">
          <div className="day-info">
            <h3 className="day-title">
              {format(date, 'EEEE, MMMM d')}
              {isToday && <span className="today-badge">Today</span>}
            </h3>
            <div className="task-count">
              {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
            </div>
          </div>
        </div>
        
        <div className="day-tasks">
          {tasks.length === 0 ? (
            <div className="no-tasks">
              <p>No time-based tasks for this day</p>
            </div>
          ) : (
            <div className="task-grid">
              {tasks.map(task => (
                <div key={task.id} className="task-wrapper">
                  <div className="task-time">
                    {format(new Date(task.due_datetime), 'h:mm a')}
                  </div>
                  <TaskCard
                    task={task}
                    onClick={() => onTaskClick && onTaskClick(task)}
                    currentTime={currentTime}
                    compact={true}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  if (!selectedDate || loadedDays.length === 0) {
    return (
      <div className="day-task-list">
        <div className="no-selection">
          <h3>Select a date to view tasks</h3>
          <p>Click on a date in the calendar to see time-based tasks for that day</p>
        </div>
      </div>
    )
  }

  return (
    <div className="day-task-list">
      <div className="day-list-header">
        <h2>📅 Daily Task View</h2>
        <p>Scroll to see tasks for other days</p>
      </div>
      
      <div 
        ref={scrollContainerRef}
        className="day-list-container"
      >
        {isLoadingPrevious && (
          <div className="loading-indicator">
            <div className="loading-spinner"></div>
            <span>Loading previous days...</span>
          </div>
        )}
        
        {loadedDays.map(renderDaySection)}
        
        {isLoadingNext && (
          <div className="loading-indicator">
            <div className="loading-spinner"></div>
            <span>Loading next days...</span>
          </div>
        )}
      </div>
    </div>
  )
}
