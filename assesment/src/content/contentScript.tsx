import React from 'react'
import { createRoot } from 'react-dom/client'
import { ShadowHost } from './ShadowHost'
import { handleCreateNoteMessage } from './uiHandlers'
import { reconstructHighlightsForUrl, applyHighlightForNote, removeHighlight } from './highlights'

// Attach a singleton shadow host and mount React UI
function ensureShadowHost() {
  const id = 'contextmemo-shadow-host'
  let host = document.getElementById(id) as HTMLElement | null
  if (!host) {
    host = document.createElement('div')
    host.id = id
    document.documentElement.appendChild(host)
  }
  return host
}

const host = ensureShadowHost()
const root = createRoot(host)
root.render(React.createElement(ShadowHost))

// Listen for messages from background (context menu action)
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === 'OPEN_CREATE_EDITOR') {
    handleCreateNoteMessage(msg)
  }
  if (msg?.type === 'NOTE_SAVED' && msg.note) {
    // immediately apply highlight for newly saved note
    applyHighlightForNote(msg.note)
  }
  if (msg?.type === 'NOTE_DELETED' && msg.noteId) {
    removeHighlight(msg.noteId)
  }
})

// On load, reconstruct highlights for this URL
;(async function initHighlights(){
  try {
    await reconstructHighlightsForUrl(location.href)
  } catch (e) { console.warn(e) }
})()

// React to storage changes (other tabs or popup deletions/additions)
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return
  if (changes.urlIndex || changes.notesById) {
    // recompute highlights for this URL (simple approach)
    reconstructHighlightsForUrl(location.href)
  }
})

export {}
