import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import SubtaskItem from '../../components/SubtaskItem.jsx'
import { Subtask } from '../../models/Subtask.js'
import { TaskStatus } from '../../models/types.js'

describe('SubtaskItem', () => {
  let mockSubtask
  let mockHandlers

  beforeEach(() => {
    mockSubtask = new Subtask({
      id: 'subtask-1',
      task_id: 'task-1',
      title: 'Test subtask',
      status: TaskStatus.TODO,
      due_datetime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // Tomorrow
    })

    mockHandlers = {
      onToggleStatus: vi.fn(),
      onEdit: vi.fn(),
      onUpdate: vi.fn(),
      onDelete: vi.fn(),
      onCancelEdit: vi.fn()
    }
  })

  it('renders subtask item', () => {
    render(
      <SubtaskItem
        subtask={mockSubtask}
        isEditing={false}
        {...mockHandlers}
      />
    )

    expect(screen.getByText('Test subtask')).toBeInTheDocument()
    expect(screen.getByText('To Do')).toBeInTheDocument()
  })

  it('shows checkbox for status toggle', () => {
    render(
      <SubtaskItem
        subtask={mockSubtask}
        isEditing={false}
        {...mockHandlers}
      />
    )

    const checkbox = screen.getByTitle('Mark as complete')
    expect(checkbox).toBeInTheDocument()
  })

  it('calls onToggleStatus when checkbox clicked', () => {
    render(
      <SubtaskItem
        subtask={mockSubtask}
        isEditing={false}
        {...mockHandlers}
      />
    )

    const checkbox = screen.getByTitle('Mark as complete')
    fireEvent.click(checkbox)

    expect(mockHandlers.onToggleStatus).toHaveBeenCalled()
  })

  it('shows completed state for completed subtask', () => {
    const completedSubtask = new Subtask({
      ...mockSubtask,
      status: TaskStatus.COMPLETED
    })

    render(
      <SubtaskItem
        subtask={completedSubtask}
        isEditing={false}
        {...mockHandlers}
      />
    )

    expect(screen.getByText('Completed')).toBeInTheDocument()
    const checkbox = screen.getByTitle('Mark as incomplete')
    expect(checkbox).toHaveClass('checked')
  })

  it('displays due date when present', () => {
    render(
      <SubtaskItem
        subtask={mockSubtask}
        isEditing={false}
        {...mockHandlers}
      />
    )

    expect(screen.getByText(/Tomorrow/)).toBeInTheDocument()
  })

  it('shows overdue indicator for overdue subtasks', () => {
    const overdueSubtask = new Subtask({
      ...mockSubtask,
      due_datetime: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() // Yesterday
    })

    render(
      <SubtaskItem
        subtask={overdueSubtask}
        isEditing={false}
        {...mockHandlers}
      />
    )

    expect(screen.getByText(/Overdue/)).toBeInTheDocument()
  })

  it('shows edit and delete buttons on hover', () => {
    render(
      <SubtaskItem
        subtask={mockSubtask}
        isEditing={false}
        {...mockHandlers}
      />
    )

    expect(screen.getByTitle('Edit subtask')).toBeInTheDocument()
    expect(screen.getByTitle('Delete subtask')).toBeInTheDocument()
  })

  it('calls onEdit when edit button clicked', () => {
    render(
      <SubtaskItem
        subtask={mockSubtask}
        isEditing={false}
        {...mockHandlers}
      />
    )

    fireEvent.click(screen.getByTitle('Edit subtask'))
    expect(mockHandlers.onEdit).toHaveBeenCalled()
  })

  it('shows delete confirmation on delete button click', () => {
    render(
      <SubtaskItem
        subtask={mockSubtask}
        isEditing={false}
        {...mockHandlers}
      />
    )

    fireEvent.click(screen.getByTitle('Delete subtask'))
    expect(screen.getByText('Delete this subtask?')).toBeInTheDocument()
  })

  it('calls onDelete when delete confirmed', () => {
    render(
      <SubtaskItem
        subtask={mockSubtask}
        isEditing={false}
        {...mockHandlers}
      />
    )

    fireEvent.click(screen.getByTitle('Delete subtask'))
    fireEvent.click(screen.getByText('Yes, Delete'))

    expect(mockHandlers.onDelete).toHaveBeenCalled()
  })

  it('shows edit form when editing', () => {
    render(
      <SubtaskItem
        subtask={mockSubtask}
        isEditing={true}
        {...mockHandlers}
      />
    )

    expect(screen.getByDisplayValue('Test subtask')).toBeInTheDocument()
    expect(screen.getByText('Update Subtask')).toBeInTheDocument()
  })

  it('hides actions in read-only mode', () => {
    render(
      <SubtaskItem
        subtask={mockSubtask}
        isEditing={false}
        readOnly={true}
        {...mockHandlers}
      />
    )

    expect(screen.queryByTitle('Edit subtask')).not.toBeInTheDocument()
    expect(screen.queryByTitle('Delete subtask')).not.toBeInTheDocument()
  })

  it('disables checkbox in read-only mode', () => {
    render(
      <SubtaskItem
        subtask={mockSubtask}
        isEditing={false}
        readOnly={true}
        {...mockHandlers}
      />
    )

    const checkbox = screen.getByRole('button')
    expect(checkbox).toBeDisabled()
  })

  it('applies completed styling to completed subtasks', () => {
    const completedSubtask = new Subtask({
      ...mockSubtask,
      status: TaskStatus.COMPLETED
    })

    render(
      <SubtaskItem
        subtask={completedSubtask}
        isEditing={false}
        {...mockHandlers}
      />
    )

    const subtaskItem = screen.getByText('Test subtask').closest('.subtask-item')
    expect(subtaskItem).toHaveClass('completed')
  })

  it('applies overdue styling to overdue subtasks', () => {
    const overdueSubtask = new Subtask({
      ...mockSubtask,
      due_datetime: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    })

    render(
      <SubtaskItem
        subtask={overdueSubtask}
        isEditing={false}
        {...mockHandlers}
      />
    )

    const subtaskItem = screen.getByText('Test subtask').closest('.subtask-item')
    expect(subtaskItem).toHaveClass('overdue')
  })
})
