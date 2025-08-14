import React, { useState } from 'react'
import { importSampleDataFromFile, clearAllData, getSampleDataStats } from '../utils/sampleDataImporter.js'
import './Settings.css'

export default function Settings({ onClose, onDataChanged }) {
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [stats, setStats] = useState(null)
  const [activeTab, setActiveTab] = useState('data')

  const handleImportFromFile = async (event) => {
    const file = event.target.files[0]
    if (!file) return

    setIsLoading(true)
    setMessage('')
    
    try {
      console.log('Starting file import...')
      const result = await importSampleDataFromFile(file)
      console.log('Import result:', result)
      
      setMessage(result.message)
      
      // Get updated stats
      const currentStats = getSampleDataStats()
      console.log('Updated stats:', currentStats)
      setStats(currentStats)
      
      // Notify parent component to refresh data
      if (onDataChanged) {
        console.log('Calling onDataChanged callback...')
        onDataChanged()
      }
      
      // Auto-hide message after 5 seconds
      setTimeout(() => setMessage(''), 5000)
    } catch (error) {
      console.error('Import error:', error)
      setMessage('Error: ' + error.message)
    } finally {
      setIsLoading(false)
      // Reset file input
      event.target.value = ''
    }
  }

  const handleClearData = () => {
    if (window.confirm('Are you sure you want to clear all data? This cannot be undone.')) {
      try {
        const result = clearAllData()
        setMessage(result.message)
        setStats(null)
        
        // Notify parent component to refresh data
        if (onDataChanged) {
          onDataChanged()
        }
        
        // Auto-hide message after 3 seconds
        setTimeout(() => setMessage(''), 3000)
      } catch (error) {
        setMessage('Error: ' + error.message)
      }
    }
  }

  const handleShowStats = () => {
    const currentStats = getSampleDataStats()
    setStats(currentStats)
  }

  const handleExportData = () => {
    try {
      const projects = JSON.parse(localStorage.getItem('priority_tasks_projects') || '[]')
      const tasks = JSON.parse(localStorage.getItem('priority_tasks_tasks') || '[]')
      
      const exportData = {
        projects,
        tasks,
        metadata: {
          export_version: "1.0",
          export_timestamp: new Date().toISOString(),
          total_projects: projects.length,
          total_tasks: tasks.length
        }
      }
      
      const dataStr = JSON.stringify(exportData, null, 2)
      const dataBlob = new Blob([dataStr], { type: 'application/json' })
      const url = URL.createObjectURL(dataBlob)
      
      const link = document.createElement('a')
      link.href = url
      link.download = `priority-tasks-export-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      
      setMessage('Data exported successfully!')
      setTimeout(() => setMessage(''), 3000)
    } catch (error) {
      setMessage('Error exporting data: ' + error.message)
    }
  }

  return (
    <div className="settings-modal">
      <div className="settings-header">
        <h2>⚙️ Settings</h2>
        <button 
          className="settings-close-btn"
          onClick={onClose}
          title="Close Settings"
        >
          ×
        </button>
      </div>

      <div className="settings-tabs">
        <button 
          className={`tab-btn ${activeTab === 'data' ? 'active' : ''}`}
          onClick={() => setActiveTab('data')}
        >
          📊 Data Management
        </button>
        <button 
          className={`tab-btn ${activeTab === 'preferences' ? 'active' : ''}`}
          onClick={() => setActiveTab('preferences')}
        >
          🎨 Preferences
        </button>
        <button 
          className={`tab-btn ${activeTab === 'about' ? 'active' : ''}`}
          onClick={() => setActiveTab('about')}
        >
          ℹ️ About
        </button>
      </div>

      <div className="settings-content">
        {activeTab === 'data' && (
          <div className="data-management-tab">
            <div className="settings-section">
              <h3>📥 Import Data</h3>
              <p>Load tasks and projects from a JSON file</p>
              <div className="file-input-wrapper">
                <input
                  type="file"
                  id="import-file"
                  accept=".json"
                  onChange={handleImportFromFile}
                  disabled={isLoading}
                  className="file-input"
                />
                <label htmlFor="import-file" className={`file-input-label ${isLoading ? 'disabled' : ''}`}>
                  {isLoading ? '⏳ Importing...' : '📁 Choose JSON File'}
                </label>
              </div>
            </div>

            <div className="settings-section">
              <h3>📤 Export Data</h3>
              <p>Download your current tasks and projects as JSON</p>
              <button 
                className="settings-btn secondary"
                onClick={handleExportData}
              >
                💾 Export Data
              </button>
            </div>

            <div className="settings-section">
              <h3>📊 Data Statistics</h3>
              <p>View information about your current data</p>
              <button 
                className="settings-btn secondary"
                onClick={handleShowStats}
              >
                📈 Show Statistics
              </button>
            </div>

            <div className="settings-section danger-zone">
              <h3>🗑️ Danger Zone</h3>
              <p>Permanently delete all your data</p>
              <button 
                className="settings-btn danger"
                onClick={handleClearData}
              >
                🗑️ Clear All Data
              </button>
            </div>

            {message && (
              <div className={`settings-message ${message.includes('Error') ? 'error' : 'success'}`}>
                {message}
              </div>
            )}

            {stats && (
              <div className="stats-display">
                <h4>📈 Current Data Statistics</h4>
                <div className="stats-grid">
                  <div className="stat-item">
                    <span className="stat-label">Projects:</span>
                    <span className="stat-value">{stats.totalProjects}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Tasks:</span>
                    <span className="stat-value">{stats.totalTasks}</span>
                  </div>
                </div>
                
                {stats.totalTasks > 0 && (
                  <>
                    <div className="stats-section">
                      <h5>By Type:</h5>
                      <div className="stats-breakdown">
                        {Object.entries(stats.tasksByType).map(([type, count]) => (
                          <span key={type} className="stat-badge">
                            {type}: {count}
                          </span>
                        ))}
                      </div>
                    </div>
                    
                    <div className="stats-section">
                      <h5>By Status:</h5>
                      <div className="stats-breakdown">
                        {Object.entries(stats.tasksByStatus).map(([status, count]) => (
                          <span key={status} className="stat-badge">
                            {status}: {count}
                          </span>
                        ))}
                      </div>
                    </div>
                    
                    <div className="stats-section">
                      <h5>By Priority:</h5>
                      <div className="stats-breakdown">
                        {Object.entries(stats.tasksByPriority).map(([priority, count]) => (
                          <span key={priority} className="stat-badge">
                            {priority}: {count}
                          </span>
                        ))}
                      </div>
                    </div>
                    
                    <div className="stats-section">
                      <h5>Projects:</h5>
                      <div className="project-list">
                        {stats.projectTitles.map((title, index) => (
                          <span key={index} className="project-badge">
                            {title}
                          </span>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'preferences' && (
          <div className="preferences-tab">
            <div className="settings-section">
              <h3>🎨 Appearance</h3>
              <p>Customize the look and feel of the application</p>
              <div className="preference-item">
                <label>Theme:</label>
                <select>
                  <option value="auto">Auto (System)</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </div>
            </div>

            <div className="settings-section">
              <h3>⏰ Time & Date</h3>
              <p>Configure time and date preferences</p>
              <div className="preference-item">
                <label>Timezone:</label>
                <select>
                  <option value="auto">Auto-detect</option>
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">Eastern Time</option>
                  <option value="America/Los_Angeles">Pacific Time</option>
                </select>
              </div>
            </div>

            <div className="settings-section">
              <h3>🔔 Notifications</h3>
              <p>Manage notification preferences</p>
              <div className="preference-item">
                <label>
                  <input type="checkbox" defaultChecked />
                  Show overdue task notifications
                </label>
              </div>
              <div className="preference-item">
                <label>
                  <input type="checkbox" defaultChecked />
                  Show upcoming deadline alerts
                </label>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'about' && (
          <div className="about-tab">
            <div className="settings-section">
              <h3>🎯 Priority Tasks</h3>
              <p>A comprehensive task management application built with React</p>
              <div className="about-info">
                <div className="info-item">
                  <strong>Version:</strong> 1.0.0
                </div>
                <div className="info-item">
                  <strong>Built with:</strong> React, CSS3, Local Storage
                </div>
                <div className="info-item">
                  <strong>Features:</strong> Kanban Board, Calendar View, Time-based Tasks, Priority Management
                </div>
              </div>
            </div>

            <div className="settings-section">
              <h3>📋 Sample Data</h3>
              <p>To get started quickly, you can import sample data that demonstrates all features:</p>
              <ol>
                <li>Download the sample data file: <code>sample-data.json</code></li>
                <li>Go to Data Management tab</li>
                <li>Click "Choose JSON File" and select the sample data file</li>
                <li>Explore the application with realistic task examples</li>
              </ol>
            </div>

            <div className="settings-section">
              <h3>🚀 Features Demonstrated</h3>
              <ul>
                <li><strong>Time-based Tasks:</strong> Due dates, overdue handling, color coding</li>
                <li><strong>Priority Tasks:</strong> High/Medium/Low priority management</li>
                <li><strong>Current Task Surfacing:</strong> Active task identification</li>
                <li><strong>Project Organization:</strong> Multiple project types</li>
                <li><strong>Realistic Scenarios:</strong> Work, personal, learning tasks</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
