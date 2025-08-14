import React, { useState, useEffect } from 'react'
import undoService from '../services/UndoService.js'
import './UndoSnackbar.css'

export default function UndoSnackbar() {
  const [notifications, setNotifications] = useState([])

  useEffect(() => {
    const handleUndoEvent = (event) => {
      switch (event.type) {
        case 'undo_available':
          addNotification({
            id: event.data.undoId,
            type: 'undo_available',
            message: event.data.message,
            undoId: event.data.undoId,
            actionType: event.data.type,
            timestamp: Date.now(),
            countdown: 10
          })
          break

        case 'undo_executed':
          addNotification({
            id: `executed_${Date.now()}`,
            type: 'undo_executed',
            message: event.data.message,
            timestamp: Date.now(),
            autoHide: true
          })
          // Remove the original undo notification
          removeNotification(event.data.undoId)
          break

        case 'undo_expired':
          addNotification({
            id: `expired_${Date.now()}`,
            type: 'undo_expired',
            message: event.data.message,
            timestamp: Date.now(),
            autoHide: true
          })
          // Remove the original undo notification
          removeNotification(event.data.undoId)
          break

        case 'undo_error':
          addNotification({
            id: `error_${Date.now()}`,
            type: 'undo_error',
            message: event.data.message,
            timestamp: Date.now(),
            autoHide: true
          })
          break

        default:
          break
      }
    }

    undoService.addListener(handleUndoEvent)

    return () => {
      undoService.removeListener(handleUndoEvent)
    }
  }, [])

  const addNotification = (notification) => {
    setNotifications(prev => {
      // Remove any existing notification with the same ID
      const filtered = prev.filter(n => n.id !== notification.id)
      return [...filtered, notification]
    })

    // Auto-hide certain types of notifications
    if (notification.autoHide) {
      setTimeout(() => {
        removeNotification(notification.id)
      }, 3000)
    }
  }

  const removeNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id))
  }

  const handleUndo = (undoId) => {
    const success = undoService.executeUndo(undoId)
    if (!success) {
      addNotification({
        id: `undo_failed_${Date.now()}`,
        type: 'undo_error',
        message: 'Failed to undo action',
        timestamp: Date.now(),
        autoHide: true
      })
    }
  }

  const handleDismiss = (id) => {
    removeNotification(id)
  }

  // Update countdown for undo notifications
  useEffect(() => {
    const interval = setInterval(() => {
      setNotifications(prev => 
        prev.map(notification => {
          if (notification.type === 'undo_available' && notification.countdown > 0) {
            const newCountdown = notification.countdown - 1
            if (newCountdown <= 0) {
              // Notification will expire, remove it
              setTimeout(() => removeNotification(notification.id), 100)
            }
            return { ...notification, countdown: newCountdown }
          }
          return notification
        }).filter(n => n.type !== 'undo_available' || n.countdown > 0)
      )
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  if (notifications.length === 0) {
    return null
  }

  return (
    <div className="undo-snackbar-container">
      {notifications.map(notification => (
        <UndoNotification
          key={notification.id}
          notification={notification}
          onUndo={handleUndo}
          onDismiss={handleDismiss}
        />
      ))}
    </div>
  )
}

function UndoNotification({ notification, onUndo, onDismiss }) {
  const getNotificationClass = () => {
    const baseClass = 'undo-notification'
    switch (notification.type) {
      case 'undo_available':
        return `${baseClass} undo-available`
      case 'undo_executed':
        return `${baseClass} undo-success`
      case 'undo_expired':
        return `${baseClass} undo-expired`
      case 'undo_error':
        return `${baseClass} undo-error`
      default:
        return baseClass
    }
  }

  const getIcon = () => {
    switch (notification.type) {
      case 'undo_available':
        return '↶'
      case 'undo_executed':
        return '✓'
      case 'undo_expired':
        return '⏰'
      case 'undo_error':
        return '⚠️'
      default:
        return 'ℹ️'
    }
  }

  return (
    <div className={getNotificationClass()}>
      <div className="notification-content">
        <span className="notification-icon">{getIcon()}</span>
        <span className="notification-message">{notification.message}</span>
        
        {notification.type === 'undo_available' && (
          <div className="notification-countdown">
            {notification.countdown}s
          </div>
        )}
      </div>

      <div className="notification-actions">
        {notification.type === 'undo_available' && (
          <button
            className="undo-btn"
            onClick={() => onUndo(notification.undoId)}
            disabled={notification.countdown <= 0}
          >
            Undo
          </button>
        )}
        
        <button
          className="dismiss-btn"
          onClick={() => onDismiss(notification.id)}
          title="Dismiss"
        >
          ✕
        </button>
      </div>

      {notification.type === 'undo_available' && (
        <div 
          className="countdown-progress"
          style={{ 
            width: `${(notification.countdown / 10) * 100}%`,
            transition: 'width 1s linear'
          }}
        />
      )}
    </div>
  )
}
