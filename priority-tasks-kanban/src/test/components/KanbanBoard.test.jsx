import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import KanbanBoard from '../../components/KanbanBoard.jsx'
import { dataService } from '../../services/DataService.js'

// Mock the dataService
vi.mock('../../services/DataService.js', () => ({
  dataService: {
    getAllProjects: vi.fn(),
    getAllTasks: vi.fn(),
    createProject: vi.fn(),
    createTask: vi.fn(),
    updateTask: vi.fn(),
    deleteProject: vi.fn()
  }
}))

describe('KanbanBoard', () => {
  const mockProject = {
    id: 'project-1',
    title: 'Test Project',
    description: 'A test project',
    order: 1
  }

  const mockTask = {
    id: 'task-1',
    project_id: 'project-1',
    title: 'Test Task',
    description: 'A test task',
    status: 'To Do',
    type: 'priority',
    priority: 'H',
    tags: ['test'],
    archived: false,
    created_at: new Date().toISOString(),
    getColorState: () => 'default',
    isOverdue: () => false,
    isApproachingDue: () => false,
    getTotalSubtasksCount: () => 0,
    getCompletedSubtasksCount: () => 0
  }

  beforeEach(() => {
    vi.clearAllMocks()
    dataService.getAllProjects.mockReturnValue([mockProject])
    dataService.getAllTasks.mockReturnValue([mockTask])
  })

  it('renders kanban board with projects and tasks', () => {
    render(<KanbanBoard />)
    
    expect(screen.getByText('Priority Tasks - Kanban Board')).toBeInTheDocument()
    expect(screen.getByText('Test Project')).toBeInTheDocument()
    expect(screen.getByText('Test Task')).toBeInTheDocument()
  })

  it('shows new project button', () => {
    render(<KanbanBoard />)
    
    expect(screen.getByText('+ New Project')).toBeInTheDocument()
  })

  it('displays task in correct status swimlane', () => {
    render(<KanbanBoard />)
    
    // Task should be in To Do swimlane
    const todoSection = screen.getByText('To Do').closest('.status-swimlane')
    expect(todoSection).toContainElement(screen.getByText('Test Task'))
  })

  it('shows completed tasks count when collapsed', () => {
    const completedTask = {
      ...mockTask,
      id: 'task-2',
      status: 'Completed'
    }
    
    dataService.getAllTasks.mockReturnValue([mockTask, completedTask])
    
    render(<KanbanBoard />)
    
    expect(screen.getByText('Completed (1)')).toBeInTheDocument()
  })

  it('expands completed section when clicked', async () => {
    const completedTask = {
      ...mockTask,
      id: 'task-2',
      title: 'Completed Task',
      status: 'Completed'
    }
    
    dataService.getAllTasks.mockReturnValue([mockTask, completedTask])
    
    render(<KanbanBoard />)
    
    // Initially, completed task should not be visible
    expect(screen.queryByText('Completed Task')).not.toBeInTheDocument()
    
    // Click to expand
    fireEvent.click(screen.getByText('Completed (1)'))
    
    // Now completed task should be visible
    await waitFor(() => {
      expect(screen.getByText('Completed Task')).toBeInTheDocument()
    })
  })

  it('opens create task modal when + button is clicked', async () => {
    render(<KanbanBoard />)
    
    const createTaskButton = screen.getByTitle('Create new task')
    fireEvent.click(createTaskButton)
    
    await waitFor(() => {
      expect(screen.getByText('Create New Task')).toBeInTheDocument()
    })
  })

  it('opens create project modal when new project button is clicked', async () => {
    render(<KanbanBoard />)
    
    const createProjectButton = screen.getByText('+ New Project')
    fireEvent.click(createProjectButton)
    
    await waitFor(() => {
      expect(screen.getByText('Create New Project')).toBeInTheDocument()
    })
  })
})
