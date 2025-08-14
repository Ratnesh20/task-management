/**
 * Sample Data Importer
 * Imports comprehensive sample data to demonstrate all features
 */

import { TaskType, TaskStatus, Priority } from '../models/types.js'
import { dataService } from '../services/DataService.js'

/**
 * Import sample data from JSON file
 */
export async function importSampleDataFromFile(file) {
  try {
    console.log('importSampleDataFromFile: Starting file import...', file.name)
    
    // Read file content
    const fileContent = await readFileAsText(file)
    console.log('importSampleDataFromFile: File read successfully')
    
    // Parse JSON
    let sampleData
    try {
      sampleData = JSON.parse(fileContent)
    } catch (parseError) {
      throw new Error('Invalid JSON file format')
    }
    
    // Validate data structure
    if (!sampleData.projects || !Array.isArray(sampleData.projects)) {
      throw new Error('Invalid data format: missing or invalid projects array')
    }
    
    if (!sampleData.tasks || !Array.isArray(sampleData.tasks)) {
      throw new Error('Invalid data format: missing or invalid tasks array')
    }
    
    console.log('importSampleDataFromFile: Data validated, creating via DataService...')
    console.log('Projects to import:', sampleData.projects.length)
    console.log('Tasks to import:', sampleData.tasks.length)

    // Create projects using DataService
    const createdProjects = []
    for (const projectData of sampleData.projects) {
      try {
        const project = dataService.createProject({
          title: projectData.title,
          description: projectData.description || ''
        })
        createdProjects.push(project)
        console.log('Created project:', project.title)
      } catch (error) {
        console.error('Error creating project:', projectData.title, error)
      }
    }

    console.log('importSampleDataFromFile: Created projects:', createdProjects.length)

    // Create tasks using DataService
    const createdTasks = []
    for (let i = 0; i < sampleData.tasks.length; i++) {
      const taskData = sampleData.tasks[i]
      try {
        // Map the original project_id to the new project
        const originalProjectIndex = sampleData.projects.findIndex(p => p.id === taskData.project_id)
        const newProject = createdProjects[originalProjectIndex]
        
        if (!newProject) {
          console.error('Could not find project for task:', taskData.title)
          continue
        }
        
        const task = dataService.createTask({
          project_id: newProject.id,
          type: taskData.type === 'Time' ? TaskType.TIME : TaskType.PRIORITY,
          title: taskData.title,
          description: taskData.description || '',
          tags: taskData.tags || [],
          priority: mapPriority(taskData.priority),
          status: mapStatus(taskData.status),
          due_datetime: taskData.due_datetime ? new Date(taskData.due_datetime) : null,
          archived: taskData.archived || false,
          deleted: taskData.deleted || false
        })
        createdTasks.push(task)
        console.log('Created task:', task.title)
      } catch (error) {
        console.error('Error creating task:', taskData.title, error)
      }
    }

    console.log('importSampleDataFromFile: Created tasks:', createdTasks.length)

    return {
      projects: createdProjects,
      tasks: createdTasks,
      message: `Successfully imported ${createdProjects.length} projects and ${createdTasks.length} tasks from ${file.name}!`
    }

  } catch (error) {
    console.error('Error importing sample data:', error)
    throw new Error('Failed to import data: ' + error.message)
  }
}

/**
 * Helper function to read file as text
 */
function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (event) => resolve(event.target.result)
    reader.onerror = (error) => reject(error)
    reader.readAsText(file)
  })
}

/**
 * Map priority string to Priority enum
 */
function mapPriority(priority) {
  switch (priority) {
    case 'High': return Priority.HIGH
    case 'Medium': return Priority.MEDIUM
    case 'Low': return Priority.LOW
    default: return Priority.MEDIUM
  }
}

/**
 * Map status string to TaskStatus enum
 */
function mapStatus(status) {
  switch (status) {
    case 'To Do': return TaskStatus.TODO
    case 'In Progress': return TaskStatus.IN_PROGRESS
    case 'Completed': return TaskStatus.COMPLETED
    default: return TaskStatus.TODO
  }
}

/**
 * Clear all existing data
 */
export function clearAllData() {
  try {
    // Get all existing projects and tasks
    const projects = dataService.getAllProjects()
    const tasks = dataService.getAllTasks()
    
    console.log('Clearing data:', projects.length, 'projects,', tasks.length, 'tasks')
    
    // Delete all tasks first
    for (const task of tasks) {
      try {
        dataService.deleteTask(task.id)
      } catch (error) {
        console.error('Error deleting task:', task.title, error)
      }
    }
    
    // Delete all projects
    for (const project of projects) {
      try {
        dataService.deleteProject(project.id)
      } catch (error) {
        console.error('Error deleting project:', project.title, error)
      }
    }
    
    return {
      message: 'All data cleared successfully!'
    }
  } catch (error) {
    console.error('Error clearing data:', error)
    // Fallback to direct localStorage clearing
    localStorage.removeItem('priority_tasks_projects')
    localStorage.removeItem('priority_tasks_tasks')
    localStorage.removeItem('priority_tasks_settings')
    
    return {
      message: 'All data cleared successfully!'
    }
  }
}

/**
 * Get sample data statistics
 */
export function getSampleDataStats() {
  try {
    const projects = dataService.getAllProjects()
    const tasks = dataService.getAllTasks()
    
    const tasksByType = tasks.reduce((acc, task) => {
      acc[task.type] = (acc[task.type] || 0) + 1
      return acc
    }, {})
    
    const tasksByStatus = tasks.reduce((acc, task) => {
      acc[task.status] = (acc[task.status] || 0) + 1
      return acc
    }, {})
    
    const tasksByPriority = tasks.reduce((acc, task) => {
      acc[task.priority] = (acc[task.priority] || 0) + 1
      return acc
    }, {})

    return {
      totalProjects: projects.length,
      totalTasks: tasks.length,
      tasksByType,
      tasksByStatus,
      tasksByPriority,
      projectTitles: projects.map(p => p.title)
    }
  } catch (error) {
    console.error('Error getting stats:', error)
    return {
      totalProjects: 0,
      totalTasks: 0,
      tasksByType: {},
      tasksByStatus: {},
      tasksByPriority: {},
      projectTitles: []
    }
  }
}
