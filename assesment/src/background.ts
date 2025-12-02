// Background service worker (MV3). Registers context menu and handles storage messages.
console.log('background worker starting')
// Ensure a single context menu exists on startup
try {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'add-contextmemo',
      title: 'Add ContextMemo',
      contexts: ['selection']
    }, () => {
      if (chrome.runtime.lastError) console.warn('contextMenus.create error', chrome.runtime.lastError.message)
      else console.log('context menu created')
    })
  })
} catch (e) {
  console.warn('contextMenus APIs unavailable in this context', e)
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'add-contextmemo' && tab?.id) {
    console.log('context menu clicked', info, 'tab', tab?.id)
    // Tell the content script to open the inline editor
    chrome.tabs.sendMessage(tab.id, { type: 'OPEN_CREATE_EDITOR' })
  }
})

// Simple storage schema helpers
type Note = any

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === 'SAVE_NOTE' && msg.note) {
    saveNote(msg.note).then(() => sendResponse({ ok: true })).catch(err => sendResponse({ ok: false, err }))
    return true
  }
  if (msg?.type === 'DELETE_NOTE' && msg.noteId) {
    deleteNoteById(msg.noteId).then(() => sendResponse({ ok: true })).catch(err => sendResponse({ ok: false, err }))
    return true
  }
})

async function saveNote(note: Note) {
  const id = 'note_' + Date.now() + '_' + Math.random().toString(36).slice(2,8)
  const toSave = { ...note, id }
  const data = await chrome.storage.local.get(['notesById','urlIndex'])
  const notesById = data.notesById || {}
  const urlIndex = data.urlIndex || {}
  notesById[id] = toSave
  urlIndex[note.url] = (urlIndex[note.url] || []).concat(id)
  await chrome.storage.local.set({ notesById, urlIndex })
  // notify tabs to render highlights
  const tabs = await chrome.tabs.query({})
  for (const t of tabs) {
    if (t.id) chrome.tabs.sendMessage(t.id, { type: 'NOTE_SAVED', note: toSave })
  }
}

async function deleteNoteById(noteId: string) {
  const data = await chrome.storage.local.get(['notesById','urlIndex'])
  const notesById = data.notesById || {}
  const urlIndex = data.urlIndex || {}
  const note = notesById[noteId]
  if (!note) return
  delete notesById[noteId]
  const arr = urlIndex[note.url] || []
  urlIndex[note.url] = arr.filter((x: string) => x !== noteId)
  await chrome.storage.local.set({ notesById, urlIndex })
  // notify tabs to remove highlight
  const tabs = await chrome.tabs.query({})
  for (const t of tabs) {
    if (t.id) chrome.tabs.sendMessage(t.id, { type: 'NOTE_DELETED', noteId })
  }
}
