import React, { useState } from 'react'
import { TaskStatus } from '../models/types.js'
import { Subtask } from '../models/Subtask.js'
import SubtaskItem from './SubtaskItem.jsx'
import SubtaskForm from './SubtaskForm.jsx'
import './SubtaskList.css'

export default function SubtaskList({ 
  task, 
  subtasks = [], 
  onSubtaskCreate, 
  onSubtaskUpdate, 
  onSubtaskDelete,
  currentTime = new Date(),
  readOnly = false
}) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingSubtask, setEditingSubtask] = useState(null)

  // Calculate subtask progress
  const totalSubtasks = subtasks.length
  const completedSubtasks = subtasks.filter(subtask => subtask.status === TaskStatus.COMPLETED).length
  const progressPercentage = totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : 0

  // Handle creating a new subtask
  const handleCreateSubtask = (subtaskData) => {
    try {
      const newSubtask = new Subtask({
        ...subtaskData,
        task_id: task.id
      })
      
      if (onSubtaskCreate) {
        onSubtaskCreate(newSubtask)
      }
      
      setShowAddForm(false)
    } catch (error) {
      console.error('Error creating subtask:', error)
    }
  }

  // Handle updating a subtask
  const handleUpdateSubtask = (subtaskId, updates) => {
    try {
      if (onSubtaskUpdate) {
        onSubtaskUpdate(subtaskId, updates)
      }
      
      setEditingSubtask(null)
    } catch (error) {
      console.error('Error updating subtask:', error)
    }
  }

  // Handle deleting a subtask
  const handleDeleteSubtask = (subtaskId) => {
    try {
      if (onSubtaskDelete) {
        onSubtaskDelete(subtaskId)
      }
    } catch (error) {
      console.error('Error deleting subtask:', error)
    }
  }

  // Handle quick status toggle
  const handleToggleStatus = (subtask) => {
    const newStatus = subtask.status === TaskStatus.COMPLETED 
      ? TaskStatus.TODO 
      : TaskStatus.COMPLETED
    
    handleUpdateSubtask(subtask.id, { status: newStatus })
  }

  // Sort subtasks: incomplete first, then completed
  const sortedSubtasks = [...subtasks].sort((a, b) => {
    if (a.status === TaskStatus.COMPLETED && b.status !== TaskStatus.COMPLETED) return 1
    if (a.status !== TaskStatus.COMPLETED && b.status === TaskStatus.COMPLETED) return -1
    
    // Within same completion status, sort by due date (if any)
    if (a.due_datetime && b.due_datetime) {
      return new Date(a.due_datetime) - new Date(b.due_datetime)
    }
    if (a.due_datetime && !b.due_datetime) return -1
    if (!a.due_datetime && b.due_datetime) return 1
    
    // Finally, sort by creation date
    return new Date(a.created_at) - new Date(b.created_at)
  })

  if (readOnly && subtasks.length === 0) {
    return null
  }

  return (
    <div className="subtask-list">
      {/* Subtask Header with Progress */}
      <div className="subtask-header">
        <div className="subtask-title">
          <h4>Subtasks</h4>
          {totalSubtasks > 0 && (
            <span className="subtask-count">
              {completedSubtasks}/{totalSubtasks} completed
            </span>
          )}
        </div>
        
        {totalSubtasks > 0 && (
          <div className="subtask-progress">
            <div className="progress-bar">
              <div 
                className="progress-fill"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
            <span className="progress-percentage">{progressPercentage}%</span>
          </div>
        )}
        
        {!readOnly && (
          <button
            className="add-subtask-btn"
            onClick={() => setShowAddForm(true)}
            title="Add subtask"
          >
            + Add Subtask
          </button>
        )}
      </div>

      {/* Add Subtask Form */}
      {showAddForm && !readOnly && (
        <div className="subtask-form-container">
          <SubtaskForm
            onSubmit={handleCreateSubtask}
            onCancel={() => setShowAddForm(false)}
            submitLabel="Add Subtask"
          />
        </div>
      )}

      {/* Subtask List */}
      {sortedSubtasks.length > 0 && (
        <div className="subtask-items">
          {sortedSubtasks.map(subtask => (
            <SubtaskItem
              key={subtask.id}
              subtask={subtask}
              isEditing={editingSubtask === subtask.id}
              onToggleStatus={() => handleToggleStatus(subtask)}
              onEdit={() => setEditingSubtask(subtask.id)}
              onUpdate={(updates) => handleUpdateSubtask(subtask.id, updates)}
              onDelete={() => handleDeleteSubtask(subtask.id)}
              onCancelEdit={() => setEditingSubtask(null)}
              currentTime={currentTime}
              readOnly={readOnly}
            />
          ))}
        </div>
      )}

      {/* Empty State */}
      {subtasks.length === 0 && !showAddForm && !readOnly && (
        <div className="subtask-empty-state">
          <p>No subtasks yet. Break down this task into smaller steps.</p>
          <button
            className="add-first-subtask-btn"
            onClick={() => setShowAddForm(true)}
          >
            Add First Subtask
          </button>
        </div>
      )}
    </div>
  )
}
