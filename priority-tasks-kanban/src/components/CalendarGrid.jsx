import React from 'react'
import { CalendarViewType, isDateSelected, getTaskSummaryForDate } from '../utils/calendarLogic.js'
import CalendarDay from './CalendarDay.jsx'
import './CalendarGrid.css'

export default function CalendarGrid({
  days,
  viewType,
  tasksByDate,
  selectedDate,
  onDateClick,
  currentTime
}) {
  const isWeekView = viewType === CalendarViewType.WEEK
  const gridClass = isWeekView ? 'calendar-grid week-view' : 'calendar-grid month-view'

  // Week view header (day names)
  const renderWeekHeader = () => {
    if (!isWeekView) return null
    
    return (
      <div className="calendar-week-header">
        {days.map(day => (
          <div key={day.dateString} className="week-header-day">
            <div className="day-name">{day.dayName}</div>
            <div className="day-number">{day.dayNumber}</div>
          </div>
        ))}
      </div>
    )
  }

  // Month view header (day names)
  const renderMonthHeader = () => {
    if (isWeekView) return null
    
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    
    return (
      <div className="calendar-month-header">
        {dayNames.map(dayName => (
          <div key={dayName} className="month-header-day">
            {dayName}
          </div>
        ))}
      </div>
    )
  }

  // Group days into weeks for month view
  const getWeeksForMonth = () => {
    const weeks = []
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7))
    }
    return weeks
  }

  const renderMonthGrid = () => {
    const weeks = getWeeksForMonth()
    
    return (
      <div className="month-grid">
        {weeks.map((week, weekIndex) => (
          <div key={weekIndex} className="calendar-week">
            {week.map(day => {
              const dayTasks = tasksByDate.get(day.dateString) || []
              const taskSummary = getTaskSummaryForDate(dayTasks, day.date)
              const isSelected = isDateSelected(day.date, selectedDate)
              
              return (
                <CalendarDay
                  key={day.dateString}
                  day={day}
                  tasks={dayTasks}
                  taskSummary={taskSummary}
                  isSelected={isSelected}
                  viewType={viewType}
                  onClick={() => onDateClick(day.date)}
                  currentTime={currentTime}
                />
              )
            })}
          </div>
        ))}
      </div>
    )
  }

  const renderWeekGrid = () => {
    return (
      <div className="week-grid">
        {days.map(day => {
          const dayTasks = tasksByDate.get(day.dateString) || []
          const taskSummary = getTaskSummaryForDate(dayTasks, day.date)
          const isSelected = isDateSelected(day.date, selectedDate)
          
          return (
            <CalendarDay
              key={day.dateString}
              day={day}
              tasks={dayTasks}
              taskSummary={taskSummary}
              isSelected={isSelected}
              viewType={viewType}
              onClick={() => onDateClick(day.date)}
              currentTime={currentTime}
            />
          )
        })}
      </div>
    )
  }

  return (
    <div className={gridClass}>
      {renderWeekHeader()}
      {renderMonthHeader()}
      
      {isWeekView ? renderWeekGrid() : renderMonthGrid()}
    </div>
  )
}
