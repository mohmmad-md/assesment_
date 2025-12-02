import React, { useEffect, useRef } from 'react'
import ReactDOM from 'react-dom'

export const ShadowHost: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!containerRef.current) return
    const host = containerRef.current
    // create shadow root
    const shadow = host.attachShadow({ mode: 'open' })

    const mount = document.createElement('div')
    mount.id = 'contextmemo-root'
    shadow.appendChild(mount)

    // basic styles (small Tailwind-like helpers for Shadow DOM)
    const style = document.createElement('style')
    style.textContent = `
      .cm-editor { font-family: system-ui, Arial; background: #fff; color:#111; padding:8px; border-radius:6px; box-shadow:0 4px 12px rgba(0,0,0,0.12); min-width:240px }
      .cm-highlight { background: yellow; text-decoration: underline; }
      .cm-btn { padding:6px 10px; border-radius:6px; cursor:pointer; }
      .cm-btn-primary { background:#2563eb; color:#fff; border:none }
      .cm-btn-muted { background:transparent; color:#374151; border:1px solid #e5e7eb }
    `
    shadow.appendChild(style)

    return () => {
      // cleanup if component unmounts
      try { shadow.removeChild(mount) } catch (e) {}
    }
  }, [])

  return <div ref={containerRef} />
}

export default ShadowHost
