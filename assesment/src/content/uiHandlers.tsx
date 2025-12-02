import { createNoteFromSelection, showInlineEditor } from './uiEditor'

export function handleCreateNoteMessage(msg: any) {
  // Called when user chooses context menu -> Add ContextMemo
  // Grab current selection and open inline editor
  try {
    const sel = window.getSelection()
    if (!sel || sel.isCollapsed) return
    const text = sel.toString()
    const range = sel.getRangeAt(0)
    showInlineEditor(range, text)
  } catch (e) {
    console.error('create note handler error', e)
  }
}

export async function createNoteSave(content: string, locator: any) {
  // placeholder for saving via chrome.runtime
  const note = { content, locator, createdAt: Date.now() }
  await chrome.runtime.sendMessage({ type: 'SAVE_NOTE', note })
}
