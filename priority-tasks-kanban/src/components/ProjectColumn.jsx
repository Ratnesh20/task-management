import React, { useState } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { TaskStatus } from '../models/types.js'
import { sortTasksInStatus } from '../utils/taskSorting.js'
import { getCurrentTask, sortTasksWithCurrentFirst } from '../utils/currentTaskLogic.js'
import TaskCard from './TaskCard.jsx'
import CurrentTaskBubble from './CurrentTaskBubble.jsx'
import './ProjectColumn.css'

export default function ProjectColumn({ 
  project, 
  tasks, 
  onCreateTask, 
  onDeleteProject, 
  onTaskClick,
  onClearCompleted,
  currentTime = new Date(),
  searchTerm = ''
}) {
  const [completedExpanded, setCompletedExpanded] = useState(false)

  const { setNodeRef: setColumnRef } = useDroppable({
    id: project.id
  })

  // Get current task for this project
  const currentTask = getCurrentTask(tasks, currentTime)

  // Group tasks by status and sort them
  const tasksByStatus = {
    [TaskStatus.TODO]: sortTasksInStatus(tasks.filter(task => task.status === TaskStatus.TODO), currentTime),
    [TaskStatus.IN_PROGRESS]: sortTasksInStatus(tasks.filter(task => task.status === TaskStatus.IN_PROGRESS), currentTime),
    [TaskStatus.COMPLETED]: sortTasksInStatus(tasks.filter(task => task.status === TaskStatus.COMPLETED), currentTime)
  }

  // Sort tasks with current task first for better visibility
  Object.keys(tasksByStatus).forEach(status => {
    tasksByStatus[status] = sortTasksWithCurrentFirst(tasksByStatus[status], currentTime)
  })

  const completedCount = tasksByStatus[TaskStatus.COMPLETED].length

  const handleTaskClick = (task) => {
    if (onTaskClick) {
      onTaskClick(task)
    }
  }

  return (
    <div className="project-column" ref={setColumnRef}>
      <div className="project-header">
        <div className="project-title">
          <h2>{project.title}</h2>
          {project.description && (
            <p className="project-description">{project.description}</p>
          )}
        </div>
        <div className="project-actions">
          <button 
            className="create-task-btn"
            onClick={onCreateTask}
            title="Create new task"
          >
            +
          </button>
          <button 
            className="delete-project-btn"
            onClick={onDeleteProject}
            title="Delete project"
          >
            ×
          </button>
        </div>
      </div>

      <div className="project-content">
        {/* Current Task Bubble */}
        {currentTask && (
          <div className="current-task-section">
            <CurrentTaskBubble
              task={currentTask}
              allProjectTasks={tasks}
              currentTime={currentTime}
              onClick={() => handleTaskClick(currentTask)}
            />
          </div>
        )}

        <div className="status-swimlanes">
          {/* To Do Swimlane */}
          <StatusSwimlane
            projectId={project.id}
            status={TaskStatus.TODO}
            tasks={tasksByStatus[TaskStatus.TODO]}
            title="To Do"
            currentTime={currentTime}
            currentTaskId={currentTask?.id}
            onTaskClick={handleTaskClick}
            searchTerm={searchTerm}
          />

          {/* In Progress Swimlane */}
          <StatusSwimlane
            projectId={project.id}
            status={TaskStatus.IN_PROGRESS}
            tasks={tasksByStatus[TaskStatus.IN_PROGRESS]}
            title="In Progress"
            currentTime={currentTime}
            currentTaskId={currentTask?.id}
            onTaskClick={handleTaskClick}
            searchTerm={searchTerm}
          />

          {/* Completed Swimlane */}
          <CompletedSwimlane
            projectId={project.id}
            tasks={tasksByStatus[TaskStatus.COMPLETED]}
            completedCount={completedCount}
            completedExpanded={completedExpanded}
            onToggleExpanded={() => setCompletedExpanded(!completedExpanded)}
            onClearCompleted={onClearCompleted}
            currentTime={currentTime}
            currentTaskId={currentTask?.id}
            onTaskClick={handleTaskClick}
            searchTerm={searchTerm}
          />
        </div>
      </div>
    </div>
  )
}

function StatusSwimlane({ 
  projectId, 
  status, 
  tasks, 
  title, 
  expanded = false, 
  currentTime = new Date(),
  currentTaskId,
  onTaskClick,
  searchTerm = ''
}) {
  const statusId = `status__${projectId}__${status.replace(/ /g, '_')}`
  
  const { setNodeRef, isOver } = useDroppable({
    id: statusId
  })

  return (
    <div className={`status-swimlane ${status.toLowerCase().replace(/ /g, '-')} ${expanded ? 'expanded' : ''}`}>
      {title && (
        <div className="status-header">
          <h3>{title}</h3>
          <span className="task-count">{tasks.length}</span>
        </div>
      )}
      
      <div 
        className={`task-list ${isOver ? 'drag-over' : ''}`}
        ref={setNodeRef}
      >
        <SortableContext 
          items={tasks.map(t => t.id)}
          strategy={verticalListSortingStrategy}
        >
          {tasks.map(task => (
            <TaskCard 
              key={task.id} 
              task={task} 
              currentTime={currentTime}
              isCurrentTask={task.id === currentTaskId}
              onClick={() => onTaskClick && onTaskClick(task)}
              searchTerm={searchTerm}
            />
          ))}
        </SortableContext>
        
        {tasks.length === 0 && (
          <div className="empty-status">
            <p>No tasks</p>
          </div>
        )}
      </div>
    </div>
  )
}

function CompletedSwimlane({ 
  projectId, 
  tasks, 
  completedCount, 
  completedExpanded, 
  onToggleExpanded,
  onClearCompleted,
  currentTime,
  currentTaskId,
  onTaskClick,
  searchTerm = ''
}) {
  const statusId = `status__${projectId}__${TaskStatus.COMPLETED.replace(/ /g, '_')}`
  
  const { setNodeRef, isOver } = useDroppable({
    id: statusId
  })

  return (
    <div className={`status-swimlane completed ${completedExpanded ? 'expanded' : ''}`}>
      <div className="status-header-container">
        <div 
          className="status-header clickable"
          onClick={onToggleExpanded}
        >
          <h3>Completed ({completedCount})</h3>
          <span className={`expand-icon ${completedExpanded ? 'expanded' : ''}`}>
            ▼
          </span>
        </div>
        
        {completedCount > 0 && completedExpanded && onClearCompleted && (
          <button
            className="clear-completed-btn"
            onClick={(e) => {
              e.stopPropagation()
              if (window.confirm(`Archive all ${completedCount} completed tasks? They can be restored from the Archive.`)) {
                onClearCompleted(projectId)
              }
            }}
            title="Archive all completed tasks"
          >
            Clear Completed
          </button>
        )}
      </div>
      
      {/* Always present droppable area */}
      <div 
        className={`task-list ${isOver ? 'drag-over' : ''} ${!completedExpanded ? 'collapsed' : ''}`}
        ref={setNodeRef}
      >
        {completedExpanded && (
          <SortableContext 
            items={tasks.map(t => t.id)}
            strategy={verticalListSortingStrategy}
          >
            {tasks.map(task => (
              <TaskCard 
                key={task.id} 
                task={task} 
                currentTime={currentTime}
                isCurrentTask={task.id === currentTaskId}
                onClick={() => onTaskClick && onTaskClick(task)}
                searchTerm={searchTerm}
              />
            ))}
          </SortableContext>
        )}
        
        {!completedExpanded && tasks.length === 0 && (
          <div className="empty-status collapsed">
            <p>Drop tasks here to complete</p>
          </div>
        )}
        
        {completedExpanded && tasks.length === 0 && (
          <div className="empty-status">
            <p>No completed tasks</p>
          </div>
        )}
      </div>
    </div>
  )
}
