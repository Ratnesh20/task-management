import React, { useState, useEffect } from 'react'
import { 
  CalendarViewType, 
  getCalendarViewState, 
  getPreviousPeriod, 
  getNextPeriod,
  getTasksByDate,
  isDateSelected
} from '../utils/calendarLogic.js'
import CalendarGrid from './CalendarGrid.jsx'
import CalendarHeader from './CalendarHeader.jsx'
import './Calendar.css'

export default function Calendar({ 
  tasks = [], 
  onDateSelect, 
  selectedDate = null,
  initialViewType = CalendarViewType.MONTH,
  currentTime = new Date()
}) {
  const [currentDate, setCurrentDate] = useState(currentTime)
  const [viewType, setViewType] = useState(initialViewType)

  // Get calendar state
  const calendarState = getCalendarViewState(currentDate, viewType, selectedDate)
  const tasksByDate = getTasksByDate(tasks, calendarState.days)

  // Navigation handlers
  const handlePrevious = () => {
    setCurrentDate(getPreviousPeriod(currentDate, viewType))
  }

  const handleNext = () => {
    setCurrentDate(getNextPeriod(currentDate, viewType))
  }

  const handleToday = () => {
    setCurrentDate(new Date())
  }

  const handleViewTypeChange = (newViewType) => {
    setViewType(newViewType)
  }

  const handleDateClick = (date) => {
    if (onDateSelect) {
      onDateSelect(date)
    }
  }

  // Update current date when currentTime changes (for real-time updates)
  useEffect(() => {
    const interval = setInterval(() => {
      // Only update if we're showing today and it's a new day
      const now = new Date()
      if (now.getDate() !== currentTime.getDate()) {
        setCurrentDate(now)
      }
    }, 60000) // Check every minute

    return () => clearInterval(interval)
  }, [currentTime])

  return (
    <div className="calendar">
      <CalendarHeader
        title={calendarState.title}
        viewType={viewType}
        onPrevious={handlePrevious}
        onNext={handleNext}
        onToday={handleToday}
        onViewTypeChange={handleViewTypeChange}
      />
      
      <CalendarGrid
        days={calendarState.days}
        viewType={viewType}
        tasksByDate={tasksByDate}
        selectedDate={selectedDate}
        onDateClick={handleDateClick}
        currentTime={currentTime}
      />
    </div>
  )
}
