/**
 * RecurrenceManager - Sprint 7 Implementation
 * 
 * Handles recurring task generation, exception management, and series visualization
 */

import { format, addDays, parseISO, isSameDay, isAfter, isBefore } from 'date-fns'
import { Task } from '../models/Task.js'
import { TaskStatus } from '../models/types.js'
import { dataService } from './DataService.js'

export class RecurrenceManager {
  constructor() {
    this.generatedInstances = new Map() // Track generated instances
    this.seriesExceptions = new Map()   // Track per-occurrence exceptions
  }

  /**
   * Generate recurring task instances for a given time period
   */
  generateRecurringInstances(task, startDate, endDate, limit = 50) {
    if (!task.recurrence || !task.due_datetime) {
      return []
    }

    const instances = []
    const baseDate = new Date(task.due_datetime)
    const occurrences = task.recurrence.getOccurrencesBetween(baseDate, endDate, limit)

    for (const occurrenceDate of occurrences) {
      // Skip if this occurrence has been explicitly skipped
      if (this.isOccurrenceSkipped(task.id, occurrenceDate)) {
        continue
      }

      // Check if we already have a generated instance for this date
      const existingInstance = this.findExistingInstance(task.id, occurrenceDate)
      if (existingInstance) {
        instances.push(existingInstance)
        continue
      }

      // Generate new instance
      const instance = this.createTaskInstance(task, occurrenceDate)
      instances.push(instance)
    }

    return instances
  }

  /**
   * Create a new task instance for a specific occurrence date
   */
  createTaskInstance(originalTask, occurrenceDate) {
    const instanceId = `${originalTask.id}_${format(occurrenceDate, 'yyyy-MM-dd')}`
    
    // Check for per-occurrence customizations
    const customizations = this.getOccurrenceCustomizations(originalTask.id, occurrenceDate)
    
    const instance = new Task({
      id: instanceId,
      project_id: originalTask.project_id,
      type: originalTask.type,
      title: customizations.title || originalTask.title,
      description: customizations.description || originalTask.description,
      tags: customizations.tags || [...originalTask.tags],
      priority: customizations.priority || originalTask.priority,
      status: customizations.status || TaskStatus.TODO,
      due_datetime: occurrenceDate,
      recurrence: null, // Instances don't have recurrence
      subtasks: [], // Instances start with empty subtasks
      archived: false,
      deleted: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      // Metadata to track the series
      series_id: originalTask.id,
      occurrence_date: format(occurrenceDate, 'yyyy-MM-dd'),
      is_series_instance: true
    })

    // Track this instance
    this.generatedInstances.set(instanceId, instance)
    
    return instance
  }

  /**
   * Skip a specific occurrence without affecting the series
   */
  skipOccurrence(seriesId, occurrenceDate) {
    const dateString = format(occurrenceDate, 'yyyy-MM-dd')
    const skipKey = `${seriesId}_${dateString}`
    
    if (!this.seriesExceptions.has(seriesId)) {
      this.seriesExceptions.set(seriesId, new Set())
    }
    
    this.seriesExceptions.get(seriesId).add(dateString)
    
    // Remove existing instance if it exists
    const instanceId = `${seriesId}_${dateString}`
    if (this.generatedInstances.has(instanceId)) {
      this.generatedInstances.delete(instanceId)
    }
    
    return true
  }

  /**
   * Unskip a specific occurrence
   */
  unskipOccurrence(seriesId, occurrenceDate) {
    const dateString = format(occurrenceDate, 'yyyy-MM-dd')
    
    if (this.seriesExceptions.has(seriesId)) {
      this.seriesExceptions.get(seriesId).delete(dateString)
    }
    
    return true
  }

  /**
   * Check if an occurrence is skipped
   */
  isOccurrenceSkipped(seriesId, occurrenceDate) {
    const dateString = format(occurrenceDate, 'yyyy-MM-dd')
    
    if (!this.seriesExceptions.has(seriesId)) {
      return false
    }
    
    return this.seriesExceptions.get(seriesId).has(dateString)
  }

  /**
   * Customize a specific occurrence without affecting the series
   */
  customizeOccurrence(seriesId, occurrenceDate, customizations) {
    const dateString = format(occurrenceDate, 'yyyy-MM-dd')
    const customKey = `${seriesId}_${dateString}`
    
    // Store customizations
    if (!this.occurrenceCustomizations) {
      this.occurrenceCustomizations = new Map()
    }
    
    this.occurrenceCustomizations.set(customKey, customizations)
    
    // Update existing instance if it exists
    const instanceId = `${seriesId}_${dateString}`
    if (this.generatedInstances.has(instanceId)) {
      const instance = this.generatedInstances.get(instanceId)
      Object.assign(instance, customizations)
      instance.updated_at = new Date().toISOString()
    }
    
    return true
  }

  /**
   * Get customizations for a specific occurrence
   */
  getOccurrenceCustomizations(seriesId, occurrenceDate) {
    if (!this.occurrenceCustomizations) {
      return {}
    }
    
    const dateString = format(occurrenceDate, 'yyyy-MM-dd')
    const customKey = `${seriesId}_${dateString}`
    
    return this.occurrenceCustomizations.get(customKey) || {}
  }

  /**
   * Find existing instance for a specific date
   */
  findExistingInstance(seriesId, occurrenceDate) {
    const dateString = format(occurrenceDate, 'yyyy-MM-dd')
    const instanceId = `${seriesId}_${dateString}`
    
    return this.generatedInstances.get(instanceId) || null
  }

  /**
   * Get all instances for a series
   */
  getSeriesInstances(seriesId) {
    const instances = []
    
    for (const [instanceId, instance] of this.generatedInstances) {
      if (instance.series_id === seriesId) {
        instances.push(instance)
      }
    }
    
    return instances.sort((a, b) => new Date(a.due_datetime) - new Date(b.due_datetime))
  }

  /**
   * Get series visualization data
   */
  getSeriesVisualization(task, startDate, endDate) {
    if (!task.recurrence) {
      return null
    }

    const baseDate = new Date(task.due_datetime)
    const occurrences = task.recurrence.getOccurrencesBetween(baseDate, endDate, 100)
    
    const visualization = {
      seriesId: task.id,
      title: task.title,
      recurrenceDescription: task.recurrence.getDetailedDescription(),
      totalOccurrences: occurrences.length,
      occurrences: occurrences.map(date => {
        const dateString = format(date, 'yyyy-MM-dd')
        const isSkipped = this.isOccurrenceSkipped(task.id, date)
        const isCustomized = this.hasOccurrenceCustomizations(task.id, date)
        const instance = this.findExistingInstance(task.id, date)
        
        return {
          date: dateString,
          displayDate: format(date, 'MMM d, yyyy'),
          isSkipped,
          isCustomized,
          status: instance ? instance.status : TaskStatus.TODO,
          hasInstance: !!instance
        }
      })
    }
    
    return visualization
  }

  /**
   * Check if an occurrence has customizations
   */
  hasOccurrenceCustomizations(seriesId, occurrenceDate) {
    if (!this.occurrenceCustomizations) {
      return false
    }
    
    const dateString = format(occurrenceDate, 'yyyy-MM-dd')
    const customKey = `${seriesId}_${dateString}`
    
    return this.occurrenceCustomizations.has(customKey)
  }

  /**
   * Process recurring tasks and generate instances for the current time period
   */
  processRecurringTasks(currentDate = new Date()) {
    const allTasks = dataService.getAllTasks()
    const recurringTasks = allTasks.filter(task => task.recurrence && !task.is_series_instance)
    
    const startDate = addDays(currentDate, -30) // Look back 30 days
    const endDate = addDays(currentDate, 90)   // Look ahead 90 days
    
    const generatedInstances = []
    
    for (const task of recurringTasks) {
      const instances = this.generateRecurringInstances(task, startDate, endDate)
      generatedInstances.push(...instances)
    }
    
    return generatedInstances
  }

  /**
   * Clean up old instances
   */
  cleanupOldInstances(cutoffDate) {
    const cutoff = typeof cutoffDate === 'string' ? parseISO(cutoffDate) : cutoffDate
    
    for (const [instanceId, instance] of this.generatedInstances) {
      if (isBefore(new Date(instance.due_datetime), cutoff)) {
        this.generatedInstances.delete(instanceId)
      }
    }
  }

  /**
   * Export recurrence data for persistence
   */
  exportData() {
    return {
      seriesExceptions: Object.fromEntries(
        Array.from(this.seriesExceptions.entries()).map(([key, set]) => [key, Array.from(set)])
      ),
      occurrenceCustomizations: Object.fromEntries(this.occurrenceCustomizations || new Map()),
      generatedInstances: Object.fromEntries(
        Array.from(this.generatedInstances.entries()).map(([key, instance]) => [key, instance.toJSON()])
      )
    }
  }

  /**
   * Import recurrence data from persistence
   */
  importData(data) {
    if (data.seriesExceptions) {
      this.seriesExceptions = new Map(
        Object.entries(data.seriesExceptions).map(([key, array]) => [key, new Set(array)])
      )
    }
    
    if (data.occurrenceCustomizations) {
      this.occurrenceCustomizations = new Map(Object.entries(data.occurrenceCustomizations))
    }
    
    if (data.generatedInstances) {
      this.generatedInstances = new Map(
        Object.entries(data.generatedInstances).map(([key, instanceData]) => [key, Task.fromJSON(instanceData)])
      )
    }
  }
}

// Create singleton instance
export const recurrenceManager = new RecurrenceManager()
