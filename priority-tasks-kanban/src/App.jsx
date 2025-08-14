import React, { useState } from 'react'
import { dataService } from './services/DataService.js'
import { TaskType } from './models/types.js'
import KanbanBoard from './components/KanbanBoard.jsx'
import CalendarView from './components/CalendarView.jsx'
import './App.css'

const ViewType = {
  KANBAN: 'kanban',
  CALENDAR: 'calendar'
}

function App() {
  const [showDemo, setShowDemo] = useState(false)
  const [currentView, setCurrentView] = useState(ViewType.KANBAN)
  const stats = dataService.getStatistics()

  // Show demo view if no projects exist
  const hasProjects = stats.projects > 0

  if (!hasProjects && !showDemo) {
    return (
      <div className="app">
        <header className="app-header">
          <h1>Priority Tasks - Kanban Manager</h1>
          <p>Sprint 5: Calendar View - Ready!</p>
        </header>
        
        <main className="app-main">
          <div className="stats-card">
            <h2>Current Statistics</h2>
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-label">Projects:</span>
                <span className="stat-value">{stats.projects}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Total Tasks:</span>
                <span className="stat-value">{stats.tasks.total}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">To Do:</span>
                <span className="stat-value">{stats.tasks.todo}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">In Progress:</span>
                <span className="stat-value">{stats.tasks.inProgress}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Completed:</span>
                <span className="stat-value">{stats.tasks.completed}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Time-based:</span>
                <span className="stat-value">{stats.taskTypes.time}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Priority-based:</span>
                <span className="stat-value">{stats.taskTypes.priority}</span>
              </div>
            </div>
          </div>

          <div className="demo-section">
            <h2>Get Started</h2>
            <p>Create some demo data to see the Kanban board in action, or start fresh with your own projects.</p>
            <button onClick={createDemoData} className="demo-button">
              Create Demo Data
            </button>
            <button onClick={() => setShowDemo(true)} className="demo-button">
              Start Fresh
            </button>
            <button onClick={clearAllData} className="demo-button danger">
              Clear All Data
            </button>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <div className="app-title">
            <h1>Priority Tasks</h1>
          </div>
          
          <nav className="view-switcher">
            <button
              className={`view-button ${currentView === ViewType.KANBAN ? 'active' : ''}`}
              onClick={() => setCurrentView(ViewType.KANBAN)}
              title="Kanban Board View"
            >
              📋 Kanban
            </button>
            <button
              className={`view-button ${currentView === ViewType.CALENDAR ? 'active' : ''}`}
              onClick={() => setCurrentView(ViewType.CALENDAR)}
              title="Calendar View"
            >
              📅 Calendar
            </button>
          </nav>
        </div>
      </header>

      <main className="app-main">
        {currentView === ViewType.KANBAN && <KanbanBoard />}
        {currentView === ViewType.CALENDAR && <CalendarView />}
      </main>
    </div>
  )
}

function createDemoData() {
  try {
    // Create demo projects
    const project1 = dataService.createProject({
      title: 'Work Projects',
      description: 'Professional tasks and deadlines',
      order: 1
    })

    const project2 = dataService.createProject({
      title: 'Personal',
      description: 'Personal tasks and goals',
      order: 2
    })

    const project3 = dataService.createProject({
      title: 'Calendar Demo',
      description: 'Time-based tasks for calendar showcase',
      order: 3
    })

    const now = new Date()
    
    // Create time-based tasks for calendar demo
    dataService.createTask({
      project_id: project3.id,
      title: 'Morning Standup',
      description: 'Daily team standup meeting',
      type: TaskType.TIME,
      due_datetime: new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000 + 9 * 60 * 60 * 1000).toISOString(), // Tomorrow 9 AM
      tags: ['meeting', 'daily']
    })

    dataService.createTask({
      project_id: project3.id,
      title: 'Client Presentation',
      description: 'Present Q4 results to client',
      type: TaskType.TIME,
      due_datetime: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000 + 14 * 60 * 60 * 1000).toISOString(), // Day after tomorrow 2 PM
      tags: ['presentation', 'client']
    })

    dataService.createTask({
      project_id: project3.id,
      title: 'Team Lunch',
      description: 'Monthly team building lunch',
      type: TaskType.TIME,
      due_datetime: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000 + 12 * 60 * 60 * 1000).toISOString(), // 3 days from now 12 PM
      tags: ['team', 'social']
    })

    dataService.createTask({
      project_id: project3.id,
      title: 'Code Review Session',
      description: 'Review Sprint 5 implementation',
      type: TaskType.TIME,
      due_datetime: new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000 + 10 * 60 * 60 * 1000).toISOString(), // 4 days from now 10 AM
      tags: ['review', 'development']
    })

    dataService.createTask({
      project_id: project3.id,
      title: 'Sprint Planning',
      description: 'Plan next sprint tasks',
      type: TaskType.TIME,
      due_datetime: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000 + 15 * 60 * 60 * 1000).toISOString(), // 1 week from now 3 PM
      tags: ['planning', 'sprint']
    })

    // Create mixed priority and time tasks
    const sprintTask = dataService.createTask({
      project_id: project1.id,
      title: 'Complete Sprint 5',
      description: 'Implement calendar view functionality',
      type: TaskType.TIME,
      due_datetime: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days from now
      tags: ['urgent', 'development']
    })

    // Add subtasks to the sprint task
    dataService.addSubtask(sprintTask.id, {
      title: 'Design calendar components',
      status: TaskStatus.COMPLETED,
      due_datetime: new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000).toISOString()
    })

    dataService.addSubtask(sprintTask.id, {
      title: 'Implement calendar logic',
      status: TaskStatus.COMPLETED,
      due_datetime: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString()
    })

    dataService.addSubtask(sprintTask.id, {
      title: 'Create calendar components',
      status: TaskStatus.COMPLETED,
      due_datetime: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString()
    })

    dataService.addSubtask(sprintTask.id, {
      title: 'Add subtask functionality',
      status: TaskStatus.IN_PROGRESS,
      due_datetime: new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000).toISOString()
    })

    dataService.addSubtask(sprintTask.id, {
      title: 'Write comprehensive tests',
      status: TaskStatus.TODO,
      due_datetime: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString()
    })

    const reviewTask = dataService.createTask({
      project_id: project1.id,
      title: 'Review code changes',
      description: 'Review pull requests from team',
      type: TaskType.PRIORITY,
      priority: 'H',
      tags: ['review', 'team']
    })

    // Add subtasks to review task
    dataService.addSubtask(reviewTask.id, {
      title: 'Review frontend changes',
      status: TaskStatus.COMPLETED
    })

    dataService.addSubtask(reviewTask.id, {
      title: 'Review backend API updates',
      status: TaskStatus.TODO
    })

    dataService.addSubtask(reviewTask.id, {
      title: 'Test integration points',
      status: TaskStatus.TODO
    })

    const groceryTask = dataService.createTask({
      project_id: project2.id,
      title: 'Buy groceries',
      description: 'Weekly grocery shopping',
      type: TaskType.PRIORITY,
      priority: 'M',
      tags: ['shopping', 'weekly']
    })

    // Add grocery subtasks
    dataService.addSubtask(groceryTask.id, {
      title: 'Buy vegetables and fruits',
      status: TaskStatus.TODO
    })

    dataService.addSubtask(groceryTask.id, {
      title: 'Get dairy products',
      status: TaskStatus.TODO
    })

    dataService.addSubtask(groceryTask.id, {
      title: 'Pick up bread and cereals',
      status: TaskStatus.TODO
    })

    dataService.addSubtask(groceryTask.id, {
      title: 'Buy cleaning supplies',
      status: TaskStatus.TODO
    })

    const doctorTask = dataService.createTask({
      project_id: project2.id,
      title: 'Doctor appointment',
      description: 'Annual checkup',
      type: TaskType.TIME,
      due_datetime: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000 + 11 * 60 * 60 * 1000).toISOString(), // 10 days from now 11 AM
      tags: ['health', 'appointment']
    })

    // Add appointment preparation subtasks
    dataService.addSubtask(doctorTask.id, {
      title: 'Gather medical records',
      status: TaskStatus.TODO,
      due_datetime: new Date(now.getTime() + 8 * 24 * 60 * 60 * 1000).toISOString()
    })

    dataService.addSubtask(doctorTask.id, {
      title: 'Prepare list of questions',
      status: TaskStatus.TODO,
      due_datetime: new Date(now.getTime() + 9 * 24 * 60 * 60 * 1000).toISOString()
    })

    dataService.addSubtask(doctorTask.id, {
      title: 'Confirm appointment time',
      status: TaskStatus.COMPLETED
    })

    dataService.createTask({
      project_id: project2.id,
      title: 'Weekend Hiking',
      description: 'Hike at local trail',
      type: TaskType.TIME,
      due_datetime: new Date(now.getTime() + 6 * 24 * 60 * 60 * 1000 + 8 * 60 * 60 * 1000).toISOString(), // 6 days from now 8 AM
      tags: ['outdoor', 'exercise']
    })

    alert('Demo data created successfully! Check out the Calendar view to see time-based tasks.')
    window.location.reload()
  } catch (error) {
    alert(`Error creating demo data: ${error.message}`)
  }
}

function clearAllData() {
  if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
    dataService.clearAllData()
    alert('All data cleared!')
    window.location.reload()
  }
}

export default App
