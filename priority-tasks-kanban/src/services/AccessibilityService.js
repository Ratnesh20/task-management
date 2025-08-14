/**
 * AccessibilityService - Manages accessibility features and announcements
 * Provides screen reader support, keyboard navigation, and accessibility utilities
 */
class AccessibilityService {
  constructor() {
    this.announcer = null
    this.focusHistory = []
    this.keyboardListeners = new Map()
    this.init()
  }

  /**
   * Initialize accessibility service
   */
  init() {
    this.createScreenReaderAnnouncer()
    this.setupGlobalKeyboardHandlers()
    this.setupFocusManagement()
  }

  /**
   * Create hidden element for screen reader announcements
   */
  createScreenReaderAnnouncer() {
    if (this.announcer) return

    this.announcer = document.createElement('div')
    this.announcer.setAttribute('aria-live', 'polite')
    this.announcer.setAttribute('aria-atomic', 'true')
    this.announcer.setAttribute('class', 'sr-only')
    this.announcer.style.cssText = `
      position: absolute !important;
      width: 1px !important;
      height: 1px !important;
      padding: 0 !important;
      margin: -1px !important;
      overflow: hidden !important;
      clip: rect(0, 0, 0, 0) !important;
      white-space: nowrap !important;
      border: 0 !important;
    `
    document.body.appendChild(this.announcer)
  }

  /**
   * Announce message to screen readers
   * @param {string} message - Message to announce
   * @param {string} priority - 'polite' or 'assertive'
   */
  announce(message, priority = 'polite') {
    if (!this.announcer || !message) return

    this.announcer.setAttribute('aria-live', priority)
    this.announcer.textContent = ''
    
    // Small delay to ensure screen readers pick up the change
    setTimeout(() => {
      this.announcer.textContent = message
    }, 100)

    // Clear after announcement
    setTimeout(() => {
      this.announcer.textContent = ''
    }, 1000)
  }

  /**
   * Announce urgent message (interrupts current speech)
   * @param {string} message - Urgent message to announce
   */
  announceUrgent(message) {
    this.announce(message, 'assertive')
  }

  /**
   * Setup global keyboard handlers for accessibility
   */
  setupGlobalKeyboardHandlers() {
    document.addEventListener('keydown', (event) => {
      // Skip navigation (Alt + S)
      if (event.altKey && event.key === 's') {
        event.preventDefault()
        this.skipToMainContent()
      }

      // Help dialog (F1 or Ctrl + ?)
      if (event.key === 'F1' || (event.ctrlKey && event.key === '?')) {
        event.preventDefault()
        this.showKeyboardShortcuts()
      }

      // Focus management (Escape)
      if (event.key === 'Escape') {
        this.handleEscapeKey(event)
      }
    })
  }

  /**
   * Setup focus management
   */
  setupFocusManagement() {
    // Track focus changes
    document.addEventListener('focusin', (event) => {
      this.focusHistory.push(event.target)
      // Keep only last 10 focus elements
      if (this.focusHistory.length > 10) {
        this.focusHistory.shift()
      }
    })

    // Handle focus trapping in modals
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Tab') {
        this.handleTabNavigation(event)
      }
    })
  }

  /**
   * Skip to main content
   */
  skipToMainContent() {
    const mainContent = document.querySelector('main, [role="main"], .kanban-board')
    if (mainContent) {
      mainContent.focus()
      this.announce('Skipped to main content')
    }
  }

  /**
   * Show keyboard shortcuts help
   */
  showKeyboardShortcuts() {
    const shortcuts = [
      'Alt + S: Skip to main content',
      'F1 or Ctrl + ?: Show keyboard shortcuts',
      'Escape: Close dialogs or cancel actions',
      'Tab: Navigate forward',
      'Shift + Tab: Navigate backward',
      'Enter or Space: Activate buttons',
      'Arrow keys: Navigate within components'
    ]

    this.announce(`Keyboard shortcuts available: ${shortcuts.join('. ')}`)
  }

  /**
   * Handle escape key for modal/dialog management
   */
  handleEscapeKey(event) {
    // Find the topmost modal or dialog
    const modals = document.querySelectorAll('[role="dialog"], .modal-overlay')
    if (modals.length > 0) {
      const topModal = modals[modals.length - 1]
      const closeButton = topModal.querySelector('.close-button, [aria-label*="close"], [aria-label*="Close"]')
      if (closeButton) {
        closeButton.click()
        this.announce('Dialog closed')
      }
    }
  }

  /**
   * Handle tab navigation and focus trapping
   */
  handleTabNavigation(event) {
    const modal = event.target.closest('[role="dialog"], .modal-overlay')
    if (!modal) return

    const focusableElements = modal.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    
    if (focusableElements.length === 0) return

    const firstElement = focusableElements[0]
    const lastElement = focusableElements[focusableElements.length - 1]

    if (event.shiftKey) {
      // Shift + Tab
      if (document.activeElement === firstElement) {
        event.preventDefault()
        lastElement.focus()
      }
    } else {
      // Tab
      if (document.activeElement === lastElement) {
        event.preventDefault()
        firstElement.focus()
      }
    }
  }

  /**
   * Register keyboard shortcut
   * @param {string} key - Key combination (e.g., 'ctrl+n', 'alt+d')
   * @param {Function} handler - Handler function
   * @param {string} description - Description for help
   */
  registerKeyboardShortcut(key, handler, description) {
    this.keyboardListeners.set(key, { handler, description })
    
    document.addEventListener('keydown', (event) => {
      const combo = this.getKeyCombo(event)
      if (combo === key) {
        event.preventDefault()
        handler(event)
      }
    })
  }

  /**
   * Get key combination string from event
   */
  getKeyCombo(event) {
    const parts = []
    if (event.ctrlKey) parts.push('ctrl')
    if (event.altKey) parts.push('alt')
    if (event.shiftKey) parts.push('shift')
    if (event.metaKey) parts.push('meta')
    parts.push(event.key.toLowerCase())
    return parts.join('+')
  }

  /**
   * Make element focusable and add to tab order
   * @param {HTMLElement} element - Element to make focusable
   * @param {number} tabIndex - Tab index (default: 0)
   */
  makeFocusable(element, tabIndex = 0) {
    if (!element) return

    element.setAttribute('tabindex', tabIndex)
    
    // Add visual focus indicator if not present
    if (!element.style.outline && !element.classList.contains('focus-visible')) {
      element.addEventListener('focus', () => {
        element.style.outline = '2px solid #2196f3'
        element.style.outlineOffset = '2px'
      })
      
      element.addEventListener('blur', () => {
        element.style.outline = ''
        element.style.outlineOffset = ''
      })
    }
  }

  /**
   * Add ARIA label to element
   * @param {HTMLElement} element - Element to label
   * @param {string} label - ARIA label text
   */
  addAriaLabel(element, label) {
    if (!element || !label) return
    element.setAttribute('aria-label', label)
  }

  /**
   * Add ARIA description to element
   * @param {HTMLElement} element - Element to describe
   * @param {string} description - ARIA description text
   */
  addAriaDescription(element, description) {
    if (!element || !description) return
    
    // Create description element if it doesn't exist
    let descId = element.getAttribute('aria-describedby')
    if (!descId) {
      descId = `desc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      const descElement = document.createElement('div')
      descElement.id = descId
      descElement.className = 'sr-only'
      descElement.textContent = description
      document.body.appendChild(descElement)
      element.setAttribute('aria-describedby', descId)
    }
  }

  /**
   * Create accessible button with proper ARIA attributes
   * @param {Object} options - Button options
   */
  createAccessibleButton(options = {}) {
    const {
      text,
      ariaLabel,
      ariaDescription,
      onClick,
      className = '',
      disabled = false
    } = options

    const button = document.createElement('button')
    button.textContent = text
    button.className = className
    button.disabled = disabled
    
    if (ariaLabel) button.setAttribute('aria-label', ariaLabel)
    if (ariaDescription) this.addAriaDescription(button, ariaDescription)
    if (onClick) button.addEventListener('click', onClick)

    return button
  }

  /**
   * Enhance form accessibility
   * @param {HTMLFormElement} form - Form to enhance
   */
  enhanceFormAccessibility(form) {
    if (!form) return

    // Add form role if not present
    if (!form.getAttribute('role')) {
      form.setAttribute('role', 'form')
    }

    // Enhance form fields
    const fields = form.querySelectorAll('input, select, textarea')
    fields.forEach(field => {
      // Associate labels
      const label = form.querySelector(`label[for="${field.id}"]`) || 
                   field.closest('label') ||
                   form.querySelector(`label:has(${field.tagName.toLowerCase()}[name="${field.name}"])`)
      
      if (label && !field.getAttribute('aria-labelledby')) {
        if (!label.id) {
          label.id = `label-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        }
        field.setAttribute('aria-labelledby', label.id)
      }

      // Add required indicator
      if (field.required && !field.getAttribute('aria-required')) {
        field.setAttribute('aria-required', 'true')
      }

      // Add invalid state handling
      field.addEventListener('invalid', () => {
        field.setAttribute('aria-invalid', 'true')
        this.announce(`${field.name || 'Field'} is invalid: ${field.validationMessage}`)
      })

      field.addEventListener('input', () => {
        if (field.validity.valid) {
          field.removeAttribute('aria-invalid')
        }
      })
    })
  }

  /**
   * Create accessible modal dialog
   * @param {Object} options - Modal options
   */
  createAccessibleModal(options = {}) {
    const {
      title,
      content,
      onClose,
      className = ''
    } = options

    const modal = document.createElement('div')
    modal.className = `modal-overlay ${className}`
    modal.setAttribute('role', 'dialog')
    modal.setAttribute('aria-modal', 'true')
    modal.setAttribute('aria-labelledby', 'modal-title')

    const modalContent = document.createElement('div')
    modalContent.className = 'modal-content'

    const modalHeader = document.createElement('div')
    modalHeader.className = 'modal-header'

    const modalTitle = document.createElement('h2')
    modalTitle.id = 'modal-title'
    modalTitle.textContent = title

    const closeButton = this.createAccessibleButton({
      text: '×',
      ariaLabel: 'Close dialog',
      className: 'close-button',
      onClick: onClose
    })

    modalHeader.appendChild(modalTitle)
    modalHeader.appendChild(closeButton)

    const modalBody = document.createElement('div')
    modalBody.className = 'modal-body'
    if (typeof content === 'string') {
      modalBody.innerHTML = content
    } else {
      modalBody.appendChild(content)
    }

    modalContent.appendChild(modalHeader)
    modalContent.appendChild(modalBody)
    modal.appendChild(modalContent)

    // Focus management
    modal.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    })

    return modal
  }

  /**
   * Get accessibility report for current page
   */
  getAccessibilityReport() {
    const report = {
      missingAltText: [],
      missingLabels: [],
      lowContrast: [],
      focusableElements: 0,
      headingStructure: [],
      recommendations: []
    }

    // Check images for alt text
    document.querySelectorAll('img').forEach(img => {
      if (!img.alt && !img.getAttribute('aria-label')) {
        report.missingAltText.push(img)
      }
    })

    // Check form fields for labels
    document.querySelectorAll('input, select, textarea').forEach(field => {
      if (!field.getAttribute('aria-label') && 
          !field.getAttribute('aria-labelledby') && 
          !document.querySelector(`label[for="${field.id}"]`)) {
        report.missingLabels.push(field)
      }
    })

    // Count focusable elements
    report.focusableElements = document.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    ).length

    // Check heading structure
    document.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach(heading => {
      report.headingStructure.push({
        level: parseInt(heading.tagName.charAt(1)),
        text: heading.textContent.trim()
      })
    })

    // Generate recommendations
    if (report.missingAltText.length > 0) {
      report.recommendations.push(`Add alt text to ${report.missingAltText.length} images`)
    }
    if (report.missingLabels.length > 0) {
      report.recommendations.push(`Add labels to ${report.missingLabels.length} form fields`)
    }
    if (report.focusableElements === 0) {
      report.recommendations.push('Add focusable elements for keyboard navigation')
    }

    return report
  }

  /**
   * Cleanup accessibility service
   */
  cleanup() {
    if (this.announcer) {
      document.body.removeChild(this.announcer)
      this.announcer = null
    }
    this.keyboardListeners.clear()
    this.focusHistory = []
  }
}

// Create singleton instance
const accessibilityService = new AccessibilityService()

export default accessibilityService
