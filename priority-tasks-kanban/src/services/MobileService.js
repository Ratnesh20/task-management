/**
 * MobileService - Handles mobile-specific optimizations and interactions
 * Provides touch gestures, responsive behavior, and mobile UX enhancements
 */
class MobileService {
  constructor() {
    this.touchStartX = 0
    this.touchStartY = 0
    this.touchEndX = 0
    this.touchEndY = 0
    this.isTouch = false
    this.viewport = {
      width: window.innerWidth,
      height: window.innerHeight,
      orientation: this.getOrientation()
    }
    this.init()
  }

  /**
   * Initialize mobile service
   */
  init() {
    this.detectTouchDevice()
    this.setupViewportHandling()
    this.setupTouchGestures()
    this.setupMobileOptimizations()
    this.handleOrientationChange()
  }

  /**
   * Detect if device supports touch
   */
  detectTouchDevice() {
    this.isTouch = 'ontouchstart' in window || 
                   navigator.maxTouchPoints > 0 || 
                   navigator.msMaxTouchPoints > 0

    if (this.isTouch) {
      document.body.classList.add('touch-device')
    } else {
      document.body.classList.add('no-touch')
    }
  }

  /**
   * Setup viewport handling
   */
  setupViewportHandling() {
    // Prevent zoom on double tap
    let lastTouchEnd = 0
    document.addEventListener('touchend', (event) => {
      const now = (new Date()).getTime()
      if (now - lastTouchEnd <= 300) {
        event.preventDefault()
      }
      lastTouchEnd = now
    }, false)

    // Handle viewport changes
    window.addEventListener('resize', () => {
      this.updateViewport()
    })

    // Handle orientation change
    window.addEventListener('orientationchange', () => {
      setTimeout(() => {
        this.updateViewport()
        this.handleOrientationChange()
      }, 100)
    })
  }

  /**
   * Update viewport information
   */
  updateViewport() {
    this.viewport = {
      width: window.innerWidth,
      height: window.innerHeight,
      orientation: this.getOrientation()
    }

    // Dispatch custom event
    window.dispatchEvent(new CustomEvent('viewportchange', {
      detail: this.viewport
    }))
  }

  /**
   * Get current orientation
   */
  getOrientation() {
    if (screen.orientation) {
      return screen.orientation.angle === 0 || screen.orientation.angle === 180 
        ? 'portrait' : 'landscape'
    }
    return window.innerHeight > window.innerWidth ? 'portrait' : 'landscape'
  }

  /**
   * Handle orientation changes
   */
  handleOrientationChange() {
    const orientation = this.getOrientation()
    document.body.classList.remove('portrait', 'landscape')
    document.body.classList.add(orientation)

    // Adjust layout for orientation
    if (orientation === 'landscape' && this.isMobile()) {
      this.optimizeForLandscape()
    } else {
      this.optimizeForPortrait()
    }
  }

  /**
   * Setup touch gestures
   */
  setupTouchGestures() {
    document.addEventListener('touchstart', (e) => {
      this.touchStartX = e.changedTouches[0].screenX
      this.touchStartY = e.changedTouches[0].screenY
    }, { passive: true })

    document.addEventListener('touchend', (e) => {
      this.touchEndX = e.changedTouches[0].screenX
      this.touchEndY = e.changedTouches[0].screenY
      this.handleGesture(e)
    }, { passive: true })
  }

  /**
   * Handle touch gestures
   */
  handleGesture(event) {
    const deltaX = this.touchEndX - this.touchStartX
    const deltaY = this.touchEndY - this.touchStartY
    const minSwipeDistance = 50

    // Determine swipe direction
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      // Horizontal swipe
      if (Math.abs(deltaX) > minSwipeDistance) {
        if (deltaX > 0) {
          this.handleSwipeRight(event)
        } else {
          this.handleSwipeLeft(event)
        }
      }
    } else {
      // Vertical swipe
      if (Math.abs(deltaY) > minSwipeDistance) {
        if (deltaY > 0) {
          this.handleSwipeDown(event)
        } else {
          this.handleSwipeUp(event)
        }
      }
    }
  }

  /**
   * Handle swipe right gesture
   */
  handleSwipeRight(event) {
    // Check if we're in a modal or sidebar context
    const modal = event.target.closest('.modal-overlay')
    const sidebar = event.target.closest('.sidebar, .filter-panel')
    
    if (modal) {
      // Swipe right in modal - close modal
      const closeButton = modal.querySelector('.close-button')
      if (closeButton) {
        closeButton.click()
      }
    } else if (sidebar) {
      // Swipe right in sidebar - close sidebar
      const toggleButton = document.querySelector('[data-toggle="sidebar"]')
      if (toggleButton) {
        toggleButton.click()
      }
    }

    // Dispatch custom event
    window.dispatchEvent(new CustomEvent('swiperight', {
      detail: { target: event.target, originalEvent: event }
    }))
  }

  /**
   * Handle swipe left gesture
   */
  handleSwipeLeft(event) {
    // Check if we can open a sidebar or menu
    const kanbanBoard = event.target.closest('.kanban-board')
    
    if (kanbanBoard) {
      // Swipe left on kanban board - open filters
      const filterButton = document.querySelector('[data-action="toggle-filters"]')
      if (filterButton) {
        filterButton.click()
      }
    }

    // Dispatch custom event
    window.dispatchEvent(new CustomEvent('swipeleft', {
      detail: { target: event.target, originalEvent: event }
    }))
  }

  /**
   * Handle swipe up gesture
   */
  handleSwipeUp(event) {
    // Swipe up - could be used for quick actions or bottom sheet
    window.dispatchEvent(new CustomEvent('swipeup', {
      detail: { target: event.target, originalEvent: event }
    }))
  }

  /**
   * Handle swipe down gesture
   */
  handleSwipeDown(event) {
    // Swipe down - could be used for refresh or close actions
    const modal = event.target.closest('.modal-overlay')
    
    if (modal && event.target.closest('.modal-header')) {
      // Swipe down on modal header - close modal
      const closeButton = modal.querySelector('.close-button')
      if (closeButton) {
        closeButton.click()
      }
    }

    window.dispatchEvent(new CustomEvent('swipedown', {
      detail: { target: event.target, originalEvent: event }
    }))
  }

  /**
   * Setup mobile-specific optimizations
   */
  setupMobileOptimizations() {
    if (this.isMobile()) {
      // Add mobile-specific classes
      document.body.classList.add('mobile-device')
      
      // Optimize touch targets
      this.optimizeTouchTargets()
      
      // Setup pull-to-refresh (if needed)
      this.setupPullToRefresh()
      
      // Optimize scrolling
      this.optimizeScrolling()
    }
  }

  /**
   * Optimize touch targets for mobile
   */
  optimizeTouchTargets() {
    const minTouchSize = 44 // 44px minimum touch target size

    // Find small interactive elements
    const interactiveElements = document.querySelectorAll(
      'button, a, input[type="checkbox"], input[type="radio"], .clickable'
    )

    interactiveElements.forEach(element => {
      const rect = element.getBoundingClientRect()
      if (rect.width < minTouchSize || rect.height < minTouchSize) {
        element.style.minWidth = `${minTouchSize}px`
        element.style.minHeight = `${minTouchSize}px`
        element.classList.add('touch-optimized')
      }
    })
  }

  /**
   * Setup pull-to-refresh functionality
   */
  setupPullToRefresh() {
    let startY = 0
    let currentY = 0
    let pullDistance = 0
    const threshold = 100

    document.addEventListener('touchstart', (e) => {
      if (window.scrollY === 0) {
        startY = e.touches[0].clientY
      }
    }, { passive: true })

    document.addEventListener('touchmove', (e) => {
      if (window.scrollY === 0 && startY) {
        currentY = e.touches[0].clientY
        pullDistance = currentY - startY

        if (pullDistance > 0) {
          // Show pull indicator
          this.showPullIndicator(pullDistance, threshold)
        }
      }
    }, { passive: true })

    document.addEventListener('touchend', () => {
      if (pullDistance > threshold) {
        this.triggerRefresh()
      }
      this.hidePullIndicator()
      startY = 0
      pullDistance = 0
    }, { passive: true })
  }

  /**
   * Show pull-to-refresh indicator
   */
  showPullIndicator(distance, threshold) {
    let indicator = document.querySelector('.pull-indicator')
    if (!indicator) {
      indicator = document.createElement('div')
      indicator.className = 'pull-indicator'
      indicator.innerHTML = '↓ Pull to refresh'
      document.body.insertBefore(indicator, document.body.firstChild)
    }

    const opacity = Math.min(distance / threshold, 1)
    indicator.style.opacity = opacity
    indicator.style.transform = `translateY(${Math.min(distance * 0.5, 50)}px)`

    if (distance > threshold) {
      indicator.innerHTML = '↑ Release to refresh'
      indicator.classList.add('ready')
    } else {
      indicator.innerHTML = '↓ Pull to refresh'
      indicator.classList.remove('ready')
    }
  }

  /**
   * Hide pull-to-refresh indicator
   */
  hidePullIndicator() {
    const indicator = document.querySelector('.pull-indicator')
    if (indicator) {
      indicator.style.opacity = '0'
      indicator.style.transform = 'translateY(-50px)'
      setTimeout(() => {
        if (indicator.parentNode) {
          indicator.parentNode.removeChild(indicator)
        }
      }, 300)
    }
  }

  /**
   * Trigger refresh action
   */
  triggerRefresh() {
    window.dispatchEvent(new CustomEvent('pullrefresh'))
    
    // Show loading indicator
    const indicator = document.querySelector('.pull-indicator')
    if (indicator) {
      indicator.innerHTML = '⟳ Refreshing...'
      indicator.classList.add('loading')
    }
  }

  /**
   * Optimize scrolling for mobile
   */
  optimizeScrolling() {
    // Enable momentum scrolling on iOS
    document.body.style.webkitOverflowScrolling = 'touch'
    
    // Prevent overscroll bounce on body
    document.body.addEventListener('touchmove', (e) => {
      if (e.target === document.body) {
        e.preventDefault()
      }
    }, { passive: false })
  }

  /**
   * Optimize for landscape orientation
   */
  optimizeForLandscape() {
    // Adjust header height
    const header = document.querySelector('.unified-header')
    if (header) {
      header.style.minHeight = '50px'
    }

    // Adjust modal sizes
    const modals = document.querySelectorAll('.modal-content')
    modals.forEach(modal => {
      modal.style.maxHeight = '80vh'
    })
  }

  /**
   * Optimize for portrait orientation
   */
  optimizeForPortrait() {
    // Reset header height
    const header = document.querySelector('.unified-header')
    if (header) {
      header.style.minHeight = ''
    }

    // Reset modal sizes
    const modals = document.querySelectorAll('.modal-content')
    modals.forEach(modal => {
      modal.style.maxHeight = '90vh'
    })
  }

  /**
   * Check if device is mobile
   */
  isMobile() {
    return this.viewport.width <= 768
  }

  /**
   * Check if device is tablet
   */
  isTablet() {
    return this.viewport.width > 768 && this.viewport.width <= 1024
  }

  /**
   * Check if device is desktop
   */
  isDesktop() {
    return this.viewport.width > 1024
  }

  /**
   * Get device type
   */
  getDeviceType() {
    if (this.isMobile()) return 'mobile'
    if (this.isTablet()) return 'tablet'
    return 'desktop'
  }

  /**
   * Add haptic feedback (if supported)
   */
  hapticFeedback(type = 'light') {
    if (navigator.vibrate) {
      const patterns = {
        light: [10],
        medium: [20],
        heavy: [30],
        success: [10, 50, 10],
        error: [50, 50, 50]
      }
      navigator.vibrate(patterns[type] || patterns.light)
    }
  }

  /**
   * Show mobile-optimized toast message
   */
  showMobileToast(message, duration = 3000) {
    const toast = document.createElement('div')
    toast.className = 'mobile-toast'
    toast.textContent = message
    toast.style.cssText = `
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0, 0, 0, 0.8);
      color: white;
      padding: 12px 24px;
      border-radius: 24px;
      font-size: 14px;
      z-index: 10000;
      opacity: 0;
      transition: opacity 0.3s ease;
    `

    document.body.appendChild(toast)

    // Animate in
    setTimeout(() => {
      toast.style.opacity = '1'
    }, 10)

    // Remove after duration
    setTimeout(() => {
      toast.style.opacity = '0'
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast)
        }
      }, 300)
    }, duration)
  }

  /**
   * Create mobile-optimized bottom sheet
   */
  createBottomSheet(options = {}) {
    const {
      title,
      content,
      onClose,
      height = '50vh'
    } = options

    const overlay = document.createElement('div')
    overlay.className = 'bottom-sheet-overlay'
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      z-index: 9999;
      opacity: 0;
      transition: opacity 0.3s ease;
    `

    const sheet = document.createElement('div')
    sheet.className = 'bottom-sheet'
    sheet.style.cssText = `
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      height: ${height};
      background: white;
      border-radius: 16px 16px 0 0;
      transform: translateY(100%);
      transition: transform 0.3s ease;
      z-index: 10000;
    `

    const handle = document.createElement('div')
    handle.className = 'bottom-sheet-handle'
    handle.style.cssText = `
      width: 40px;
      height: 4px;
      background: #ccc;
      border-radius: 2px;
      margin: 12px auto;
      cursor: pointer;
    `

    const header = document.createElement('div')
    header.className = 'bottom-sheet-header'
    header.style.cssText = `
      padding: 0 20px 16px;
      border-bottom: 1px solid #eee;
      font-weight: 600;
      font-size: 18px;
    `
    header.textContent = title

    const body = document.createElement('div')
    body.className = 'bottom-sheet-body'
    body.style.cssText = `
      padding: 20px;
      overflow-y: auto;
      height: calc(100% - 80px);
    `
    
    if (typeof content === 'string') {
      body.innerHTML = content
    } else {
      body.appendChild(content)
    }

    sheet.appendChild(handle)
    sheet.appendChild(header)
    sheet.appendChild(body)
    overlay.appendChild(sheet)

    // Close handlers
    const close = () => {
      sheet.style.transform = 'translateY(100%)'
      overlay.style.opacity = '0'
      setTimeout(() => {
        if (overlay.parentNode) {
          overlay.parentNode.removeChild(overlay)
        }
      }, 300)
      if (onClose) onClose()
    }

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close()
    })

    handle.addEventListener('click', close)

    // Swipe to close
    let startY = 0
    sheet.addEventListener('touchstart', (e) => {
      startY = e.touches[0].clientY
    }, { passive: true })

    sheet.addEventListener('touchmove', (e) => {
      const currentY = e.touches[0].clientY
      const deltaY = currentY - startY
      if (deltaY > 0) {
        sheet.style.transform = `translateY(${deltaY}px)`
      }
    }, { passive: true })

    sheet.addEventListener('touchend', (e) => {
      const currentY = e.changedTouches[0].clientY
      const deltaY = currentY - startY
      if (deltaY > 100) {
        close()
      } else {
        sheet.style.transform = 'translateY(0)'
      }
    }, { passive: true })

    document.body.appendChild(overlay)

    // Animate in
    setTimeout(() => {
      overlay.style.opacity = '1'
      sheet.style.transform = 'translateY(0)'
    }, 10)

    return { overlay, sheet, close }
  }

  /**
   * Get mobile-specific CSS classes
   */
  getMobileClasses() {
    const classes = []
    
    if (this.isTouch) classes.push('touch-device')
    classes.push(`device-${this.getDeviceType()}`)
    classes.push(`orientation-${this.viewport.orientation}`)
    
    return classes
  }

  /**
   * Cleanup mobile service
   */
  cleanup() {
    // Remove event listeners and clean up
    const pullIndicator = document.querySelector('.pull-indicator')
    if (pullIndicator && pullIndicator.parentNode) {
      pullIndicator.parentNode.removeChild(pullIndicator)
    }
  }
}

// Create singleton instance
const mobileService = new MobileService()

export default mobileService
