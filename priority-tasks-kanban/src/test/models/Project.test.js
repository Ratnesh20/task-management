import { describe, it, expect, beforeEach } from 'vitest'
import { Project } from '../../models/Project.js'

describe('Project', () => {
  let project

  beforeEach(() => {
    project = new Project({
      title: 'Test Project',
      description: 'A test project',
      order: 1
    })
  })

  describe('constructor', () => {
    it('should create a project with default values', () => {
      const defaultProject = new Project()
      
      expect(defaultProject.id).toBeDefined()
      expect(defaultProject.title).toBe('')
      expect(defaultProject.description).toBe('')
      expect(defaultProject.order).toBe(0)
      expect(defaultProject.created_at).toBeDefined()
      expect(defaultProject.updated_at).toBeDefined()
    })

    it('should create a project with provided values', () => {
      expect(project.title).toBe('Test Project')
      expect(project.description).toBe('A test project')
      expect(project.order).toBe(1)
    })

    it('should generate unique IDs', () => {
      const project1 = new Project({ title: 'Project 1' })
      const project2 = new Project({ title: 'Project 2' })
      
      expect(project1.id).not.toBe(project2.id)
    })
  })

  describe('update', () => {
    it('should update project properties', () => {
      const originalUpdatedAt = project.updated_at
      
      // Wait a bit to ensure timestamp difference
      setTimeout(() => {
        project.update({
          title: 'Updated Project',
          description: 'Updated description'
        })
        
        expect(project.title).toBe('Updated Project')
        expect(project.description).toBe('Updated description')
        expect(project.updated_at).not.toBe(originalUpdatedAt)
      }, 1)
    })

    it('should return the project instance', () => {
      const result = project.update({ title: 'New Title' })
      expect(result).toBe(project)
    })
  })

  describe('toJSON', () => {
    it('should convert project to plain object', () => {
      const json = project.toJSON()
      
      expect(json).toEqual({
        id: project.id,
        title: 'Test Project',
        description: 'A test project',
        order: 1,
        created_at: project.created_at,
        updated_at: project.updated_at
      })
    })
  })

  describe('fromJSON', () => {
    it('should create project from plain object', () => {
      const data = {
        id: 'test-id',
        title: 'JSON Project',
        description: 'From JSON',
        order: 2,
        created_at: '2023-01-01T00:00:00.000Z',
        updated_at: '2023-01-01T00:00:00.000Z'
      }
      
      const projectFromJSON = Project.fromJSON(data)
      
      expect(projectFromJSON.id).toBe('test-id')
      expect(projectFromJSON.title).toBe('JSON Project')
      expect(projectFromJSON.description).toBe('From JSON')
      expect(projectFromJSON.order).toBe(2)
    })
  })

  describe('validate', () => {
    it('should validate valid project data', () => {
      const validation = Project.validate({
        title: 'Valid Project',
        description: 'Valid description',
        order: 1
      })
      
      expect(validation.isValid).toBe(true)
      expect(validation.errors).toHaveLength(0)
    })

    it('should reject empty title', () => {
      const validation = Project.validate({
        title: '',
        description: 'Valid description'
      })
      
      expect(validation.isValid).toBe(false)
      expect(validation.errors).toContain('Title is required and must be a non-empty string')
    })

    it('should reject non-string title', () => {
      const validation = Project.validate({
        title: 123,
        description: 'Valid description'
      })
      
      expect(validation.isValid).toBe(false)
      expect(validation.errors).toContain('Title is required and must be a non-empty string')
    })

    it('should reject negative order', () => {
      const validation = Project.validate({
        title: 'Valid Project',
        order: -1
      })
      
      expect(validation.isValid).toBe(false)
      expect(validation.errors).toContain('Order must be a non-negative number')
    })

    it('should reject non-number order', () => {
      const validation = Project.validate({
        title: 'Valid Project',
        order: 'invalid'
      })
      
      expect(validation.isValid).toBe(false)
      expect(validation.errors).toContain('Order must be a non-negative number')
    })
  })
})
