import React from 'react'
import { CalendarViewType } from '../utils/calendarLogic.js'
import './CalendarHeader.css'

export default function CalendarHeader({
  title,
  viewType,
  onPrevious,
  onNext,
  onToday,
  onViewTypeChange
}) {
  return (
    <div className="calendar-header">
      <div className="calendar-navigation">
        <button 
          className="nav-button prev"
          onClick={onPrevious}
          title="Previous"
        >
          ‹
        </button>
        
        <button 
          className="nav-button today"
          onClick={onToday}
          title="Go to today"
        >
          Today
        </button>
        
        <button 
          className="nav-button next"
          onClick={onNext}
          title="Next"
        >
          ›
        </button>
      </div>

      <div className="calendar-title">
        <h2>{title}</h2>
      </div>

      <div className="calendar-view-toggle">
        <button
          className={`view-button ${viewType === CalendarViewType.WEEK ? 'active' : ''}`}
          onClick={() => onViewTypeChange(CalendarViewType.WEEK)}
        >
          Week
        </button>
        <button
          className={`view-button ${viewType === CalendarViewType.MONTH ? 'active' : ''}`}
          onClick={() => onViewTypeChange(CalendarViewType.MONTH)}
        >
          Month
        </button>
      </div>
    </div>
  )
}
