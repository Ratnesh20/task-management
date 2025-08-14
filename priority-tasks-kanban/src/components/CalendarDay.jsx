import React from 'react'
import { CalendarViewType, sortTasksByTime } from '../utils/calendarLogic.js'
import { format } from 'date-fns'
import './CalendarDay.css'

export default function CalendarDay({
  day,
  tasks,
  taskSummary,
  isSelected,
  viewType,
  onClick,
  currentTime
}) {
  const isWeekView = viewType === CalendarViewType.WEEK
  const sortedTasks = sortTasksByTime(tasks)

  const dayClasses = [
    'calendar-day',
    viewType === CalendarViewType.WEEK ? 'week-day' : 'month-day',
    day.isToday ? 'today' : '',
    isSelected ? 'selected' : '',
    !day.isCurrentMonth ? 'other-month' : '',
    tasks.length > 0 ? 'has-tasks' : ''
  ].filter(Boolean).join(' ')

  const renderTaskIndicators = () => {
    if (isWeekView) {
      // Week view shows task list
      return (
        <div className="task-list">
          {sortedTasks.slice(0, 5).map(task => (
            <div 
              key={task.id} 
              className={`task-item ${task.status.toLowerCase().replace(/ /g, '-')}`}
              title={`${task.title} - ${format(new Date(task.due_datetime), 'h:mm a')}`}
            >
              <span className="task-time">
                {format(new Date(task.due_datetime), 'h:mm a')}
              </span>
              <span className="task-title">{task.title}</span>
            </div>
          ))}
          {sortedTasks.length > 5 && (
            <div className="task-item more-tasks">
              +{sortedTasks.length - 5} more
            </div>
          )}
        </div>
      )
    } else {
      // Month view shows task dots and count
      return (
        <div className="task-indicators">
          <div className="task-dots">
            {sortedTasks.slice(0, 3).map(task => (
              <div 
                key={task.id}
                className={`task-dot ${task.status.toLowerCase().replace(/ /g, '-')}`}
                title={`${task.title} - ${format(new Date(task.due_datetime), 'h:mm a')}`}
              />
            ))}
            {sortedTasks.length > 3 && (
              <div className="task-dot more" title={`${sortedTasks.length - 3} more tasks`}>
                +{sortedTasks.length - 3}
              </div>
            )}
          </div>
          {taskSummary.total > 0 && (
            <div className="task-count" title={`${taskSummary.total} tasks`}>
              {taskSummary.total}
            </div>
          )}
        </div>
      )
    }
  }

  const renderDayHeader = () => {
    if (isWeekView) {
      return (
        <div className="day-header week-header">
          <div className="day-info">
            <span className="day-name">{day.fullDayName}</span>
            <span className="day-date">{format(day.date, 'MMM d')}</span>
          </div>
          {taskSummary.total > 0 && (
            <div className="task-summary">
              <span className="total-tasks">{taskSummary.total} tasks</span>
              {taskSummary.overdue > 0 && (
                <span className="overdue-count">{taskSummary.overdue} overdue</span>
              )}
            </div>
          )}
        </div>
      )
    } else {
      return (
        <div className="day-header month-header">
          <span className="day-number">{day.dayNumber}</span>
          {day.isToday && <span className="today-indicator">Today</span>}
        </div>
      )
    }
  }

  return (
    <div 
      className={dayClasses}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick()
        }
      }}
    >
      {renderDayHeader()}
      {renderTaskIndicators()}
    </div>
  )
}
