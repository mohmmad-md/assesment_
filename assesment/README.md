# ContextMemo — Persistent Web Annotator (Chrome Extension)

This repository contains a minimal Chrome Extension (Manifest V3) that allows highlighting text and attaching persistent notes to webpages. It's a scaffold with core logic for content-script injection (Shadow DOM), context menu trigger, anchoring strategy, storage schema using `chrome.storage.local`, and a small popup dashboard.

Install & Build
1. Install dependencies:

```powershell
npm install
```

2. Build the extension:

```powershell
npm run build
```

3. Load unpacked extension in Chrome (Developer mode): select the built directory `dist` (or the project root during development when using Vite preview).

Design notes
- Anchoring strategy: Hybrid TextQuoteSelector (exact + prefix/suffix) + XPath fallback + serialized range for verification.
 - Anchoring strategy: Hybrid TextQuoteSelector (exact + prefix/suffix) + fuzzy matching + XPath fallback. The anchoring now attempts an exact text-quote match first, then prefix/suffix heuristics, and finally uses a Levenshtein-based fuzzy search before falling back to XPath. This improves robustness for dynamic pages that slightly alter text nodes.
- Storage schema: `notesById` map and `urlIndex` mapping URL -> [noteId]. All persisted in `chrome.storage.local`.

Files of interest
- `manifest.json` — MV3 manifest
- `src/background.ts` — service worker and context menu
- `src/content/*` — content script, Shadow DOM host, inline editor, anchoring helpers
- `src/shared/storage.ts` — storage wrapper
- `src/popup/*` — popup UI

Next steps
- Add robust fuzzy text matching for anchors (e.g., Levenshtein or TextQuote matching algorithms)
- Add highlight rendering and persist removal on delete
- Polish UI, integrate Tailwind classes, and add tests
