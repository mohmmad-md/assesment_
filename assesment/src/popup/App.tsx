import React from 'react'
import { getNotesForUrl, deleteNote } from '../shared/storage'

export default function App() {
  const [notes, setNotes] = React.useState<any[]>([])

  React.useEffect(()=>{
    (async ()=>{
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
      const tab = tabs[0]
      if (!tab?.url) return
      const list = await getNotesForUrl(tab.url)
      setNotes(list)
    })()
  }, [])

  return (
    React.createElement('div', { className: 'p-4 w-80 bg-white text-gray-900' },
      React.createElement('h3', { className: 'text-lg font-semibold mb-3' }, 'ContextMemo'),
      notes.length === 0 ? React.createElement('div', { className: 'text-sm text-gray-500' }, 'No notes for this page') :
      React.createElement('ul', { className: 'space-y-3' }, notes.map(n => React.createElement('li', { key: n.id, className: 'p-2 border rounded bg-gray-50' },
        React.createElement('div', { className: 'text-sm mb-2' }, n.content),
        React.createElement('div', null, React.createElement('button', { className: 'px-2 py-1 bg-red-500 text-white rounded text-xs', onClick: async ()=>{ await deleteNote(n.id); setNotes(notes.filter(x=>x.id!==n.id)) } }, 'Delete'))
      )))
    )
  )
}
