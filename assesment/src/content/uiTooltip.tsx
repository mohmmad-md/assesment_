import React from 'react'
import { createRoot } from 'react-dom/client'
import { findRangeByLocator } from './anchoring'
import { showInlineEditor } from './uiEditor'

export function showNoteTooltip(note: any, anchorEl: Element) {
  const rect = anchorEl.getBoundingClientRect()
  const container = document.createElement('div')
  container.style.position = 'absolute'
  container.style.left = `${rect.right + window.scrollX + 8}px`
  container.style.top = `${rect.top + window.scrollY}px`
  container.style.zIndex = '2147483647'

  // append into shadow root if available
  const host = document.getElementById('contextmemo-shadow-host') as HTMLElement | null
  let mountTarget: Element | ShadowRoot = document.body
  if (host && host.shadowRoot) {
    const sr = host.shadowRoot
    const inner = sr.querySelector('#contextmemo-root')
    mountTarget = inner || sr
  }

  const root = createRoot(container)
  root.render(React.createElement(Tooltip, { note, onClose: ()=>{ root.unmount(); try{ container.remove() } catch(e){} } }))

  if (mountTarget instanceof ShadowRoot || mountTarget instanceof Element) {
    mountTarget.appendChild(container)
  } else {
    document.body.appendChild(container)
  }
}

const Tooltip: React.FC<{ note: any, onClose: ()=>void }> = ({ note, onClose }) => {
  const onEdit = async () => {
    const range = await findRangeByLocator(note.locator)
    if (range) {
      showInlineEditor(range, note.content)
      onClose()
    } else {
      alert('Could not locate the original text to edit.')
    }
  }

  const onDelete = async () => {
    try {
      await chrome.runtime.sendMessage({ type: 'DELETE_NOTE', noteId: note.id })
      onClose()
    } catch (e) { console.warn(e) }
  }

  return (
    React.createElement('div', { style: { minWidth: 220, background: '#fff', color:'#111', borderRadius:8, padding:10, boxShadow:'0 6px 18px rgba(0,0,0,0.12)' } },
      React.createElement('div', { style: { marginBottom: 8, fontSize: 13 } }, note.content),
      React.createElement('div', { style: { display: 'flex', gap: 8, justifyContent: 'flex-end' } },
        React.createElement('button', { onClick: onEdit, style: { padding:'6px 10px', borderRadius:6, background:'#2563eb', color:'#fff', border:'none' } }, 'Edit'),
        React.createElement('button', { onClick: onDelete, style: { padding:'6px 10px', borderRadius:6, background:'#ef4444', color:'#fff', border:'none' } }, 'Delete')
      )
    )
  )
}

export default showNoteTooltip
