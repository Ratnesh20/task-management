import { v4 as uuidv4 } from 'uuid'

export class Project {
  constructor({
    id = null,
    title = '',
    description = '',
    order = 0,
    created_at = null,
    updated_at = null
  } = {}) {
    this.id = id || uuidv4()
    this.title = title
    this.description = description
    this.order = order
    this.created_at = created_at || new Date().toISOString()
    this.updated_at = updated_at || new Date().toISOString()
  }

  // Getter for name (alias for title for backward compatibility)
  get name() {
    return this.title
  }

  // Setter for name (alias for title for backward compatibility)
  set name(value) {
    this.title = value
  }

  // Update project and set updated_at timestamp
  update(updates) {
    Object.assign(this, updates)
    this.updated_at = new Date().toISOString()
    return this
  }

  // Convert to plain object for JSON serialization
  toJSON() {
    return {
      id: this.id,
      title: this.title,
      name: this.title, // Include name for backward compatibility
      description: this.description,
      order: this.order,
      created_at: this.created_at,
      updated_at: this.updated_at
    }
  }

  // Create from plain object (for JSON import)
  static fromJSON(data) {
    return new Project(data)
  }

  // Validation
  static validate(data) {
    const errors = []
    
    if (!data.title || typeof data.title !== 'string' || data.title.trim().length === 0) {
      errors.push('Title is required and must be a non-empty string')
    }
    
    if (data.order !== undefined && (typeof data.order !== 'number' || data.order < 0)) {
      errors.push('Order must be a non-negative number')
    }
    
    return {
      isValid: errors.length === 0,
      errors
    }
  }
}
