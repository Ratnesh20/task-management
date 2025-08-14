import React, { useState, useEffect } from 'react'
import recycleBinService from '../services/RecycleBinService.js'
import './RecycleBinView.css'

const RecycleBinView = ({ isVisible, onClose, onRestore }) => {
  const [recycleBinData, setRecycleBinData] = useState({ projects: [], tasks: [] })
  const [loading, setLoading] = useState(false)
  const [selectedItems, setSelectedItems] = useState(new Set())

  useEffect(() => {
    if (isVisible) {
      loadRecycleBinData()
    }
  }, [isVisible])

  const loadRecycleBinData = () => {
    try {
      const data = recycleBinService.getRecycleBinData()
      setRecycleBinData(data)
    } catch (error) {
      console.error('Error loading recycle bin data:', error)
    }
  }

  const handleRestore = async (deletionId) => {
    setLoading(true)
    try {
      const result = await recycleBinService.restoreProject(deletionId)
      alert(`Restored project "${result.projectName}" with ${result.taskCount} tasks`)
      loadRecycleBinData()
      if (onRestore) {
        onRestore()
      }
    } catch (error) {
      console.error('Error restoring project:', error)
      alert(`Error restoring project: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handlePermanentDelete = async (deletionId) => {
    const item = recycleBinData.projects.find(p => p.id === deletionId)
    if (!item) return

    const message = `Are you sure you want to permanently delete "${item.project.name}"?\n\nThis will permanently delete the project and ${item.task_count} task${item.task_count === 1 ? '' : 's'}. This action cannot be undone.`
    
    if (window.confirm(message)) {
      setLoading(true)
      try {
        await recycleBinService.permanentlyDelete(deletionId)
        alert(`Permanently deleted project "${item.project.name}"`)
        loadRecycleBinData()
      } catch (error) {
        console.error('Error permanently deleting project:', error)
        alert(`Error permanently deleting project: ${error.message}`)
      } finally {
        setLoading(false)
      }
    }
  }

  const handleClearAll = async () => {
    const stats = recycleBinService.getRecycleBinStats()
    if (stats.isEmpty) {
      alert('Recycle bin is already empty')
      return
    }

    const message = `Are you sure you want to permanently delete all items in the recycle bin?\n\nThis will permanently delete ${stats.totalProjects} project${stats.totalProjects === 1 ? '' : 's'} and ${stats.totalTasks} task${stats.totalTasks === 1 ? '' : 's'}. This action cannot be undone.`
    
    if (window.confirm(message)) {
      setLoading(true)
      try {
        await recycleBinService.clearRecycleBin()
        alert('Recycle bin cleared successfully')
        loadRecycleBinData()
      } catch (error) {
        console.error('Error clearing recycle bin:', error)
        alert(`Error clearing recycle bin: ${error.message}`)
      } finally {
        setLoading(false)
      }
    }
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString()
  }

  const formatTimeAgo = (dateString) => {
    const now = new Date()
    const deleted = new Date(dateString)
    const diffMs = now - deleted
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffMinutes = Math.floor(diffMs / (1000 * 60))

    if (diffDays > 0) {
      return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`
    } else if (diffHours > 0) {
      return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`
    } else if (diffMinutes > 0) {
      return `${diffMinutes} minute${diffMinutes === 1 ? '' : 's'} ago`
    } else {
      return 'Just now'
    }
  }

  if (!isVisible) return null

  const stats = recycleBinService.getRecycleBinStats()

  return (
    <div className="modal-overlay">
      <div className="modal-content recycle-bin-modal">
        <div className="recycle-bin-header">
          <h2>🗑️ Recycle Bin</h2>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        <div className="recycle-bin-stats">
          <div className="stat-item">
            <span className="stat-number">{stats.totalProjects}</span>
            <span className="stat-label">Project{stats.totalProjects === 1 ? '' : 's'}</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{stats.totalTasks}</span>
            <span className="stat-label">Task{stats.totalTasks === 1 ? '' : 's'}</span>
          </div>
        </div>

        {stats.isEmpty ? (
          <div className="empty-state">
            <div className="empty-icon">🗑️</div>
            <h3>Recycle bin is empty</h3>
            <p>Deleted projects and tasks will appear here</p>
          </div>
        ) : (
          <>
            <div className="recycle-bin-actions">
              <button 
                className="clear-all-btn"
                onClick={handleClearAll}
                disabled={loading}
              >
                🗑️ Clear All
              </button>
            </div>

            <div className="recycle-bin-content">
              {recycleBinData.projects.map((item) => (
                <div key={item.id} className="recycle-bin-item">
                  <div className="item-header">
                    <div className="item-info">
                      <h3 className="project-name">{item.project.name}</h3>
                      <div className="item-meta">
                        <span className="task-count">
                          {item.task_count} task{item.task_count === 1 ? '' : 's'}
                        </span>
                        <span className="deleted-time">
                          Deleted {formatTimeAgo(item.deleted_at)}
                        </span>
                      </div>
                    </div>
                    <div className="item-actions">
                      <button 
                        className="restore-btn"
                        onClick={() => handleRestore(item.id)}
                        disabled={loading}
                        title="Restore project and all tasks"
                      >
                        ↩️ Restore
                      </button>
                      <button 
                        className="delete-btn"
                        onClick={() => handlePermanentDelete(item.id)}
                        disabled={loading}
                        title="Permanently delete"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                  
                  <div className="item-details">
                    <p className="deletion-reason">{item.reason}</p>
                    <p className="deletion-date">
                      Deleted on {formatDate(item.deleted_at)}
                    </p>
                    
                    {item.tasks.length > 0 && (
                      <div className="task-preview">
                        <h4>Tasks in this project:</h4>
                        <ul className="task-list">
                          {item.tasks.slice(0, 3).map((task) => (
                            <li key={task.original_id} className="task-item">
                              <span className="task-title">{task.title}</span>
                              <span className="task-status">{task.status}</span>
                            </li>
                          ))}
                          {item.tasks.length > 3 && (
                            <li className="task-item more-tasks">
                              +{item.tasks.length - 3} more task{item.tasks.length - 3 === 1 ? '' : 's'}
                            </li>
                          )}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {loading && (
          <div className="loading-overlay">
            <div className="loading-spinner">Processing...</div>
          </div>
        )}
      </div>
    </div>
  )
}

export default RecycleBinView
