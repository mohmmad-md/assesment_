export type Note = {
  id: string
  url: string
  content: string
  locator: any
  createdAt: number
  updatedAt?: number
}

export async function getNotesForUrl(url: string): Promise<Note[]> {
  const data = await chrome.storage.local.get(['notesById','urlIndex'])
  const notesById = data.notesById || {}
  const urlIndex = data.urlIndex || {}
  const ids: string[] = urlIndex[url] || []
  return ids.map(id => notesById[id]).filter(Boolean)
}

export async function saveNote(note: Partial<Note>) {
  const id = note.id || 'note_' + Date.now() + '_' + Math.random().toString(36).slice(2,8)
  const full: Note = { ...(note as Note), id } as Note
  const data = await chrome.storage.local.get(['notesById','urlIndex'])
  const notesById = data.notesById || {}
  const urlIndex = data.urlIndex || {}
  notesById[id] = full
  urlIndex[full.url] = (urlIndex[full.url] || []).concat(id)
  await chrome.storage.local.set({ notesById, urlIndex })
  return full
}

export async function deleteNote(id: string) {
  const data = await chrome.storage.local.get(['notesById','urlIndex'])
  const notesById = data.notesById || {}
  const urlIndex = data.urlIndex || {}
  const note = notesById[id]
  if (!note) return
  delete notesById[id]
  const arr = urlIndex[note.url] || []
  urlIndex[note.url] = arr.filter((x: string) => x !== id)
  await chrome.storage.local.set({ notesById, urlIndex })
}
