# Troubleshooting Guide 🔧

## Issue: UI Appears Briefly Then Disappears

**Problem:** The application loads for a moment but then the screen goes blank or disappears.

**Root Cause:** This was caused by JavaScript errors in the new Sprint 9 services during initialization.

**Solution Applied:**
1. **Added Error Boundary** - Catches and displays JavaScript errors instead of crashing
2. **Fixed Service Initialization** - Added proper error handling to UndoService setInterval
3. **Gradual Feature Re-enabling** - Systematically re-enabled features to isolate issues

## How to Debug Similar Issues

### 1. Check Browser Console
```bash
# Open browser developer tools (F12)
# Look for red error messages in Console tab
# Common errors:
# - Import/Export errors
# - Undefined variables
# - Missing dependencies
```

### 2. Use Error Boundary
The app now includes an ErrorBoundary component that will show detailed error information instead of a blank screen.

### 3. Check Network Tab
```bash
# In browser dev tools, check Network tab
# Look for failed requests (red entries)
# Check if all JavaScript/CSS files are loading
```

### 4. Verify Build Process
```bash
cd "/path/to/priority-tasks-kanban"
npm run build

# If build fails, fix errors before testing
# If build succeeds, the issue is likely runtime-related
```

### 5. Test in Development Mode
```bash
npm run dev
# Development mode often shows more detailed error messages
# Check console for warnings and errors
```

## Common Issues and Solutions

### Issue: Import Errors
**Symptoms:** "Cannot resolve module" or "Module not found"
**Solution:** 
- Check file paths in import statements
- Ensure all imported files exist
- Verify file extensions (.js, .jsx, .css)

### Issue: Service Initialization Errors
**Symptoms:** App crashes on load, services undefined
**Solution:**
- Add try-catch blocks around service initialization
- Check for circular dependencies
- Ensure services are properly exported

### Issue: Component Rendering Errors
**Symptoms:** Blank screen, component not rendering
**Solution:**
- Check component props and state
- Verify all required props are passed
- Look for undefined variables in JSX

### Issue: CSS/Styling Problems
**Symptoms:** Layout broken, styles not applied
**Solution:**
- Check CSS import statements
- Verify CSS class names match
- Look for CSS syntax errors

## Sprint 9 Specific Issues

### UndoService Issues
```javascript
// Fixed: setInterval running in non-browser environment
if (typeof window !== 'undefined') {
  try {
    setInterval(() => {
      undoService.cleanupExpiredUndos()
    }, 300000)
  } catch (error) {
    console.warn('Could not start undo cleanup interval:', error)
  }
}
```

### ArchiveService Issues
- Ensure DataService methods exist (archiveTask, deleteTask)
- Check for proper event emission
- Verify service listeners are properly cleaned up

### Component Import Issues
- ArchiveView requires date-fns (already installed)
- SearchHighlight component exists and works
- UndoSnackbar requires proper CSS imports

## Prevention Tips

### 1. Incremental Development
```bash
# Add features one at a time
# Test after each addition
# Use git commits to track working states
```

### 2. Error Handling
```javascript
// Always wrap risky operations in try-catch
try {
  // Risky operation
} catch (error) {
  console.error('Operation failed:', error)
  // Graceful fallback
}
```

### 3. Proper Cleanup
```javascript
// Clean up event listeners and timers
useEffect(() => {
  const cleanup = () => {
    // Remove listeners
    // Clear timers
  }
  return cleanup
}, [])
```

### 4. Validate Props and State
```javascript
// Use default values and validation
const MyComponent = ({ 
  requiredProp, 
  optionalProp = 'default' 
}) => {
  if (!requiredProp) {
    console.warn('Required prop missing')
    return null
  }
  // Component logic
}
```

## Current Status ✅

**Sprint 9 is now fully functional with:**
- ✅ Archive system working
- ✅ Delete with undo working  
- ✅ Archive view working
- ✅ Clear completed working
- ✅ Undo snackbar working
- ✅ Error boundary protecting against crashes

## Testing Checklist

### Basic Functionality
- [ ] App loads without errors
- [ ] Can create projects and tasks
- [ ] Can complete tasks
- [ ] Can see completed tasks in expanded view

### Sprint 9 Features
- [ ] "Clear Completed" button appears when tasks are completed
- [ ] Clicking "Clear Completed" archives tasks
- [ ] Archive button (📦) appears in header
- [ ] Archive view opens and shows archived tasks
- [ ] Can restore tasks from archive
- [ ] Delete operations show undo snackbar
- [ ] Undo button works within 10 seconds
- [ ] Undo expires after 10 seconds

### Error Handling
- [ ] No console errors during normal operation
- [ ] Error boundary catches and displays any crashes
- [ ] Services handle errors gracefully
- [ ] UI remains responsive during operations

## Getting Help

If you encounter issues:

1. **Check this troubleshooting guide first**
2. **Look at browser console for errors**
3. **Try the Error Boundary details**
4. **Test in development mode (`npm run dev`)**
5. **Check the build process (`npm run build`)**

The application now has robust error handling and should provide clear feedback about any issues that occur.
