import React from 'react'
import { createRoot } from 'react-dom/client'
import { generateLocatorFromRange } from './anchoring'

export function showInlineEditor(range: Range, selectedText: string) {
  // Create a floating editor near the range's bounding rect
  const rect = range.getBoundingClientRect()
  const container = document.createElement('div')
  container.style.position = 'absolute'
  container.style.left = `${rect.left + window.scrollX}px`
  container.style.top = `${rect.bottom + window.scrollY + 6}px`
  container.style.zIndex = '2147483647'

  // Prefer appending the editor into the shared Shadow DOM root if present
  const host = document.getElementById('contextmemo-shadow-host') as HTMLElement | null
  let mountTarget: Element | ShadowRoot = document.body
  if (host && host.shadowRoot) {
    const sr = host.shadowRoot
    const inner = sr.querySelector('#contextmemo-root')
    mountTarget = inner || sr
  }

  const root = createRoot(container)
  root.render(
    React.createElement(InlineEditor, { range, selectedText, onSave: async (text: string) => {
      const locator = generateLocatorFromRange(range, selectedText)
      await chrome.runtime.sendMessage({ type: 'SAVE_NOTE', note: { content: text, locator, url: location.href, createdAt: Date.now() } })
      root.unmount()
      try { container.remove() } catch (e) {}
    }, onCancel: () => { root.unmount(); container.remove() } })
  )

  // attach into chosen mount target
  if (mountTarget instanceof ShadowRoot || mountTarget instanceof Element) {
    mountTarget.appendChild(container)
  } else {
    document.body.appendChild(container)
  }
}

const InlineEditor: React.FC<{ range: Range, selectedText: string, onSave: (s: string)=>void, onCancel: ()=>void }> = ({ selectedText, onSave, onCancel }) => {
  const [text, setText] = React.useState(selectedText)
  return (
    React.createElement('div', { className: 'cm-editor' },
      React.createElement('div', { style: { marginBottom: 8 } },
        React.createElement('textarea', { value: text, onChange: (e:any)=>setText(e.target.value), rows: 4, style: { width: '100%', borderRadius:6, padding:8, border:'1px solid #e5e7eb' } })
      ),
      React.createElement('div', { style: { display: 'flex', gap: 8, justifyContent: 'flex-end' } },
        React.createElement('button', { className: 'cm-btn cm-btn-muted', onClick: onCancel }, 'Cancel'),
        React.createElement('button', { className: 'cm-btn cm-btn-primary', onClick: ()=>onSave(text) }, 'Save')
      )
    )
  )
}
