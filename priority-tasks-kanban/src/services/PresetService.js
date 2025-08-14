import { createBuiltInPresets } from '../utils/filterUtils.js'

const PRESETS_STORAGE_KEY = 'priority-tasks-filter-presets'

class PresetService {
  constructor() {
    this.presets = this.loadPresets()
  }

  /**
   * Load presets from localStorage
   * @returns {Array} Array of preset objects
   */
  loadPresets() {
    try {
      const stored = localStorage.getItem(PRESETS_STORAGE_KEY)
      const userPresets = stored ? JSON.parse(stored) : []
      const builtInPresets = createBuiltInPresets()
      
      // Combine built-in presets with user presets
      return [...builtInPresets, ...userPresets]
    } catch (error) {
      console.error('Error loading presets:', error)
      return createBuiltInPresets()
    }
  }

  /**
   * Save presets to localStorage (only user presets)
   */
  savePresets() {
    try {
      const userPresets = this.presets.filter(preset => !preset.isBuiltIn)
      localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(userPresets))
    } catch (error) {
      console.error('Error saving presets:', error)
    }
  }

  /**
   * Get all presets
   * @returns {Array} Array of preset objects
   */
  getAllPresets() {
    return [...this.presets]
  }

  /**
   * Get preset by name
   * @param {string} name - Preset name
   * @returns {Object|null} Preset object or null if not found
   */
  getPreset(name) {
    return this.presets.find(preset => preset.name === name) || null
  }

  /**
   * Save a new preset
   * @param {string} name - Preset name
   * @param {Object} filters - Filter object
   * @returns {boolean} True if saved successfully
   */
  savePreset(name, filters) {
    if (!name || !name.trim()) {
      throw new Error('Preset name is required')
    }

    const trimmedName = name.trim()
    
    // Check if preset already exists
    const existingIndex = this.presets.findIndex(preset => preset.name === trimmedName)
    
    const newPreset = {
      name: trimmedName,
      filters: { ...filters },
      isBuiltIn: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    if (existingIndex >= 0) {
      // Update existing preset
      if (this.presets[existingIndex].isBuiltIn) {
        throw new Error('Cannot overwrite built-in preset')
      }
      this.presets[existingIndex] = {
        ...this.presets[existingIndex],
        filters: { ...filters },
        updatedAt: new Date().toISOString()
      }
    } else {
      // Add new preset
      this.presets.push(newPreset)
    }

    this.savePresets()
    return true
  }

  /**
   * Delete a preset
   * @param {string} name - Preset name
   * @returns {boolean} True if deleted successfully
   */
  deletePreset(name) {
    const index = this.presets.findIndex(preset => preset.name === name)
    
    if (index === -1) {
      throw new Error('Preset not found')
    }

    if (this.presets[index].isBuiltIn) {
      throw new Error('Cannot delete built-in preset')
    }

    this.presets.splice(index, 1)
    this.savePresets()
    return true
  }

  /**
   * Rename a preset
   * @param {string} oldName - Current preset name
   * @param {string} newName - New preset name
   * @returns {boolean} True if renamed successfully
   */
  renamePreset(oldName, newName) {
    if (!newName || !newName.trim()) {
      throw new Error('New preset name is required')
    }

    const trimmedNewName = newName.trim()
    
    if (oldName === trimmedNewName) {
      return true // No change needed
    }

    const index = this.presets.findIndex(preset => preset.name === oldName)
    
    if (index === -1) {
      throw new Error('Preset not found')
    }

    if (this.presets[index].isBuiltIn) {
      throw new Error('Cannot rename built-in preset')
    }

    // Check if new name already exists
    const existingPreset = this.presets.find(preset => preset.name === trimmedNewName)
    if (existingPreset) {
      throw new Error('A preset with this name already exists')
    }

    this.presets[index].name = trimmedNewName
    this.presets[index].updatedAt = new Date().toISOString()
    
    this.savePresets()
    return true
  }

  /**
   * Get user-created presets only
   * @returns {Array} Array of user preset objects
   */
  getUserPresets() {
    return this.presets.filter(preset => !preset.isBuiltIn)
  }

  /**
   * Get built-in presets only
   * @returns {Array} Array of built-in preset objects
   */
  getBuiltInPresets() {
    return this.presets.filter(preset => preset.isBuiltIn)
  }

  /**
   * Clear all user presets (keep built-in presets)
   * @returns {boolean} True if cleared successfully
   */
  clearUserPresets() {
    this.presets = this.presets.filter(preset => preset.isBuiltIn)
    this.savePresets()
    return true
  }

  /**
   * Export presets to JSON
   * @returns {string} JSON string of user presets
   */
  exportPresets() {
    const userPresets = this.getUserPresets()
    return JSON.stringify(userPresets, null, 2)
  }

  /**
   * Import presets from JSON
   * @param {string} jsonString - JSON string of presets
   * @returns {number} Number of presets imported
   */
  importPresets(jsonString) {
    try {
      const importedPresets = JSON.parse(jsonString)
      
      if (!Array.isArray(importedPresets)) {
        throw new Error('Invalid preset format')
      }

      let importedCount = 0
      
      importedPresets.forEach(preset => {
        if (preset.name && preset.filters) {
          try {
            // Avoid overwriting existing presets by adding a suffix if needed
            let name = preset.name
            let counter = 1
            
            while (this.getPreset(name)) {
              name = `${preset.name} (${counter})`
              counter++
            }

            this.savePreset(name, preset.filters)
            importedCount++
          } catch (error) {
            console.warn(`Failed to import preset "${preset.name}":`, error.message)
          }
        }
      })

      return importedCount
    } catch (error) {
      throw new Error('Invalid JSON format')
    }
  }

  /**
   * Validate preset filters
   * @param {Object} filters - Filter object to validate
   * @returns {boolean} True if valid
   */
  validateFilters(filters) {
    if (!filters || typeof filters !== 'object') {
      return false
    }

    // Check required structure
    const requiredKeys = ['search', 'dateRange', 'priority', 'status', 'type', 'projects', 'tags']
    
    return requiredKeys.every(key => filters.hasOwnProperty(key))
  }

  /**
   * Get preset statistics
   * @returns {Object} Statistics object
   */
  getStatistics() {
    const userPresets = this.getUserPresets()
    const builtInPresets = this.getBuiltInPresets()
    
    return {
      total: this.presets.length,
      userCreated: userPresets.length,
      builtIn: builtInPresets.length,
      mostRecentlyCreated: userPresets.length > 0 
        ? userPresets.reduce((latest, preset) => 
            new Date(preset.createdAt) > new Date(latest.createdAt) ? preset : latest
          ).name
        : null,
      mostRecentlyUpdated: userPresets.length > 0
        ? userPresets.reduce((latest, preset) => 
            new Date(preset.updatedAt) > new Date(latest.updatedAt) ? preset : latest
          ).name
        : null
    }
  }
}

// Create singleton instance
const presetService = new PresetService()

export default presetService
