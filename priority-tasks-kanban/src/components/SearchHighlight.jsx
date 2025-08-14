import React from 'react'
import { highlightSearchTerm } from '../utils/filterUtils.js'
import './SearchHighlight.css'

/**
 * Component to highlight search terms in text
 */
export default function SearchHighlight({ text, searchTerm, className = '' }) {
  if (!text) return null
  
  if (!searchTerm || !searchTerm.trim()) {
    return <span className={className}>{text}</span>
  }

  const highlightedText = highlightSearchTerm(text, searchTerm.trim())
  
  return (
    <span 
      className={className}
      dangerouslySetInnerHTML={{ __html: highlightedText }}
    />
  )
}
