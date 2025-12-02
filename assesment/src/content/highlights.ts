import { findRangeByLocator } from './anchoring'

function wrapRangeWithSpan(range: Range, noteId: string) {
  const span = document.createElement('span')
  span.setAttribute('data-contextmemo-id', noteId)
  span.style.background = 'yellow'
  span.style.textDecoration = 'underline'
  span.style.color = 'inherit'

  try {
    range.surroundContents(span)
    return span
  } catch (e) {
    // Fallback: extract contents into span
    const frag = range.cloneContents()
    span.appendChild(frag)
    range.deleteContents()
    range.insertNode(span)
    return span
  }
}

export async function applyHighlightForNote(note: any) {
  try {
    const range = await findRangeByLocator(note.locator)
    if (!range) return null
    // Avoid duplicate
    const existing = document.querySelector(`[data-contextmemo-id="${note.id}"]`)
    if (existing) return existing
    const el = wrapRangeWithSpan(range, note.id)
    // attach click handler to show note (could open editor or tooltip)
    el.addEventListener('click', (e) => {
      e.stopPropagation()
      try {
        // show local tooltip UI for this note
        // lazy-import to avoid circular deps
        const mod = require('./uiTooltip')
        if (mod && mod.showNoteTooltip) mod.showNoteTooltip(note, el)
      } catch (err) {
        // fallback to messaging background
        chrome.runtime.sendMessage({ type: 'OPEN_NOTE', noteId: note.id })
      }
    })
    return el
  } catch (err) {
    console.warn('applyHighlightForNote error', err)
    return null
  }
}

export function removeHighlight(noteId: string) {
  const el = document.querySelector(`[data-contextmemo-id="${noteId}"]`)
  if (!el) return
  // unwrap element
  const parent = el.parentNode
  if (!parent) return
  while (el.firstChild) parent.insertBefore(el.firstChild, el)
  parent.removeChild(el)
}

export async function reconstructHighlightsForUrl(url: string) {
  try {
    const data = await chrome.storage.local.get(['notesById','urlIndex'])
    const notesById = data.notesById || {}
    const urlIndex = data.urlIndex || {}
    const ids = urlIndex[url] || []
    // Remove any existing highlights that are no longer present
    const existingEls = Array.from(document.querySelectorAll('[data-contextmemo-id]')) as Element[]
    const idSet = new Set(ids)
    for (const el of existingEls) {
      const eid = el.getAttribute('data-contextmemo-id')
      if (!eid) continue
      if (!idSet.has(eid)) {
        // unwrap
        const parent = el.parentNode
        if (parent) {
          while (el.firstChild) parent.insertBefore(el.firstChild, el)
          parent.removeChild(el)
        }
      }
    }

    for (const id of ids) {
      const note = notesById[id]
      if (note) await applyHighlightForNote(note)
    }
  } catch (e) {
    console.warn('reconstructHighlightsForUrl', e)
  }
}
