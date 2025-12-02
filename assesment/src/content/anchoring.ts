// Hybrid anchoring: TextQuote (exact + prefix/suffix) + XPath fallback + fuzzy matching
export function generateLocatorFromRange(range: Range, exactText?: string) {
  const quote = exactText ?? range.toString()
  const prefix = quote.slice(0, 30)
  const suffix = quote.slice(-30)
  const xpath = getXPathForRange(range)
  return { textQuote: { exact: quote, prefix, suffix }, xpath }
}

function getXPathForRange(range: Range) {
  try {
    const start = range.startContainer.nodeType === 3 ? (range.startContainer as Node).parentElement : range.startContainer as Element
    return getXPathForElement(start as Element)
  } catch (e) { return null }
}


export function normalizeWhitespace(s: string) {
  return s.replace(/\s+/g, ' ').trim()
}


export function levenshtein(a: string, b: string) {
  const an = a.length, bn = b.length
  if (an === 0) return bn
  if (bn === 0) return an
  const matrix = Array.from({ length: an + 1 }, () => new Array(bn + 1).fill(0))
  for (let i = 0; i <= an; i++) matrix[i][0] = i
  for (let j = 0; j <= bn; j++) matrix[0][j] = j
  for (let i = 1; i <= an; i++) {
    for (let j = 1; j <= bn; j++) {
      const cost = a[i-1] === b[j-1] ? 0 : 1
      matrix[i][j] = Math.min(
        matrix[i-1][j] + 1,
        matrix[i][j-1] + 1,
        matrix[i-1][j-1] + cost
      )
    }
  }
  return matrix[an][bn]
}

function findTextNodeWithin(root: Node, text: string) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let node: Node | null
  const normText = normalizeWhitespace(text)
  // 1) Try exact matches
  while (node = walker.nextNode()) {
    const val = node.nodeValue || ''
    if (val.includes(text)) {
      const idx = val.indexOf(text)
      return { node, start: idx, end: idx + text.length }
    }
    // normalized check
    if (normalizeWhitespace(val).includes(normText)) {
      const rawIndex = val.indexOf(text)
      if (rawIndex !== -1) return { node, start: rawIndex, end: rawIndex + text.length }
    }
  }
  // 2) Fuzzy fallback: find best candidate with small edit distance
  walker.currentNode = root
  let best: { node: Node, start: number, end: number, score: number } | null = null
  while (node = walker.nextNode()) {
    const val = node.nodeValue || ''
    const windowLen = Math.min(val.length, 500)
    // examine slices where length is similar
    for (let i = 0; i <= Math.max(0, val.length - normText.length); i += Math.max(1, Math.floor(normText.length / 4))) {
      const slice = val.substr(i, normText.length + 20)
      const score = levenshtein(normalizeWhitespace(slice), normText)
      if (!best || score < best.score) {
        best = { node, start: i, end: i + slice.length, score }
      }
    }
  }
  if (best && normText.length > 0) {
    // accept candidates with relative small error (e.g., <= 30% of length)
    if (best.score / Math.max(1, normText.length) <= 0.3) {
      return { node: best.node, start: best.start, end: best.end }
    }
  }
  return null
}

export function getXPathForElement(el: Element | null): string | null {
  if (!el || !el.ownerDocument) return null
  const idx = (sib: Node, name: string) => {
    let count = 0
    for (let cur = sib.previousSibling; cur; cur = cur.previousSibling) {
      if (cur.nodeType === Node.ELEMENT_NODE && (cur as Element).nodeName === name) count++
    }
    return count + 1
  }
  const segs: string[] = []
  for (let node: Node | null = el; node && node.nodeType === Node.ELEMENT_NODE; node = node.parentNode) {
    const n = node as Element
    const name = n.nodeName
    const i = idx(node, name)
    segs.unshift(`${name}[${i}]`)
  }
  return segs.length ? '/' + segs.join('/') : null
}

export async function findRangeByLocator(locator: any) {
  if (!locator) return null
  const text = locator?.textQuote?.exact
  // 1) Try TextQuote exact match across the document
  if (text) {
    const found = findTextNodeWithin(document.body, text)
    if (found) {
      const range = document.createRange()
      range.setStart(found.node, found.start)
      range.setEnd(found.node, found.end)
      return range
    }
    // 2) Try prefix/suffix heuristics: search for prefix then verify suffix nearby
    const prefix = locator.textQuote.prefix || ''
    const suffix = locator.textQuote.suffix || ''
    if (prefix || suffix) {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      let node: Node | null
      while (node = walker.nextNode()) {
        const val = node.nodeValue || ''
        const p = prefix && val.includes(prefix)
        const s = suffix && val.includes(suffix)
        if (p || s) {
          // attempt fuzzy match in node
          const candidate = findTextNodeWithin(node, text || prefix + suffix)
          if (candidate) {
            const range = document.createRange()
            range.setStart(candidate.node, candidate.start)
            range.setEnd(candidate.node, candidate.end)
            return range
          }
        }
      }
    }
  }

  // 3) Fallback to XPath locator if present
  if (locator.xpath) {
    try {
      const doc = document
      const el = doc.evaluate(locator.xpath, doc, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue as Element | null
      if (el) {
        if (text) {
          const found = findTextNodeWithin(el, text)
          if (found) {
            const range = document.createRange()
            range.setStart(found.node, found.start)
            range.setEnd(found.node, found.end)
            return range
          }
        }
        // If no text anchor, try to create range for first text node inside element
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
        const first = walker.nextNode()
        if (first) {
          const val = first.nodeValue || ''
          const range = document.createRange()
          range.setStart(first, 0)
          range.setEnd(first, Math.min(val.length, 1))
          return range
        }
      }
    } catch (e) { console.warn('xpath fallback failed', e) }
  }

  return null
}
