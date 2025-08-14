import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import SubtaskList from '../../components/SubtaskList.jsx'
import { Task } from '../../models/Task.js'
import { Subtask } from '../../models/Subtask.js'
import { TaskType, TaskStatus, Priority } from '../../models/types.js'

describe('SubtaskList', () => {
  let mockTask
  let mockSubtasks
  let mockHandlers

  beforeEach(() => {
    mockTask = new Task({
      id: 'task-1',
      title: 'Test Task',
      type: TaskType.PRIORITY,
      priority: Priority.HIGH
    })

    mockSubtasks = [
      new Subtask({
        id: 'subtask-1',
        task_id: 'task-1',
        title: 'First subtask',
        status: TaskStatus.TODO
      }),
      new Subtask({
        id: 'subtask-2',
        task_id: 'task-1',
        title: 'Second subtask',
        status: TaskStatus.COMPLETED
      })
    ]

    mockHandlers = {
      onSubtaskCreate: vi.fn(),
      onSubtaskUpdate: vi.fn(),
      onSubtaskDelete: vi.fn()
    }
  })

  it('renders subtask list with progress', () => {
    render(
      <SubtaskList
        task={mockTask}
        subtasks={mockSubtasks}
        {...mockHandlers}
      />
    )

    expect(screen.getByText('Subtasks')).toBeInTheDocument()
    expect(screen.getByText('1/2 completed')).toBeInTheDocument()
    expect(screen.getByText('50%')).toBeInTheDocument()
  })

  it('shows add subtask button', () => {
    render(
      <SubtaskList
        task={mockTask}
        subtasks={mockSubtasks}
        {...mockHandlers}
      />
    )

    expect(screen.getByText('+ Add Subtask')).toBeInTheDocument()
  })

  it('displays subtask items', () => {
    render(
      <SubtaskList
        task={mockTask}
        subtasks={mockSubtasks}
        {...mockHandlers}
      />
    )

    expect(screen.getByText('First subtask')).toBeInTheDocument()
    expect(screen.getByText('Second subtask')).toBeInTheDocument()
  })

  it('shows add form when add button clicked', async () => {
    render(
      <SubtaskList
        task={mockTask}
        subtasks={mockSubtasks}
        {...mockHandlers}
      />
    )

    fireEvent.click(screen.getByText('+ Add Subtask'))
    
    await waitFor(() => {
      expect(screen.getByPlaceholderText('Enter subtask title...')).toBeInTheDocument()
    })
  })

  it('calls onSubtaskCreate when form submitted', async () => {
    render(
      <SubtaskList
        task={mockTask}
        subtasks={mockSubtasks}
        {...mockHandlers}
      />
    )

    fireEvent.click(screen.getByText('+ Add Subtask'))
    
    const titleInput = await screen.findByPlaceholderText('Enter subtask title...')
    fireEvent.change(titleInput, { target: { value: 'New subtask' } })
    
    fireEvent.click(screen.getByText('Add Subtask'))

    await waitFor(() => {
      expect(mockHandlers.onSubtaskCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'New subtask',
          status: TaskStatus.TODO
        })
      )
    })
  })

  it('shows empty state when no subtasks', () => {
    render(
      <SubtaskList
        task={mockTask}
        subtasks={[]}
        {...mockHandlers}
      />
    )

    expect(screen.getByText('No subtasks yet. Break down this task into smaller steps.')).toBeInTheDocument()
    expect(screen.getByText('Add First Subtask')).toBeInTheDocument()
  })

  it('hides add button in read-only mode', () => {
    render(
      <SubtaskList
        task={mockTask}
        subtasks={mockSubtasks}
        {...mockHandlers}
        readOnly={true}
      />
    )

    expect(screen.queryByText('+ Add Subtask')).not.toBeInTheDocument()
  })

  it('sorts subtasks with incomplete first', () => {
    const unsortedSubtasks = [
      new Subtask({
        id: 'subtask-completed',
        task_id: 'task-1',
        title: 'Completed subtask',
        status: TaskStatus.COMPLETED
      }),
      new Subtask({
        id: 'subtask-todo',
        task_id: 'task-1',
        title: 'Todo subtask',
        status: TaskStatus.TODO
      })
    ]

    render(
      <SubtaskList
        task={mockTask}
        subtasks={unsortedSubtasks}
        {...mockHandlers}
      />
    )

    const subtaskItems = screen.getAllByText(/subtask/)
    expect(subtaskItems[0]).toHaveTextContent('Todo subtask')
    expect(subtaskItems[1]).toHaveTextContent('Completed subtask')
  })

  it('calculates progress correctly', () => {
    const allCompletedSubtasks = [
      new Subtask({
        id: 'subtask-1',
        task_id: 'task-1',
        title: 'Completed 1',
        status: TaskStatus.COMPLETED
      }),
      new Subtask({
        id: 'subtask-2',
        task_id: 'task-1',
        title: 'Completed 2',
        status: TaskStatus.COMPLETED
      })
    ]

    render(
      <SubtaskList
        task={mockTask}
        subtasks={allCompletedSubtasks}
        {...mockHandlers}
      />
    )

    expect(screen.getByText('2/2 completed')).toBeInTheDocument()
    expect(screen.getByText('100%')).toBeInTheDocument()
  })
})
