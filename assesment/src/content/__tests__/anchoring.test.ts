import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { findRangeByLocator, normalizeWhitespace, levenshtein, getXPathForElement } from '../anchoring'

describe('anchoring helpers', () => {
  beforeEach(() => {
    // clear body
    document.body.innerHTML = ''
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('normalizes whitespace', () => {
    const s = '  Hello   \n  world\t!  '
    expect(normalizeWhitespace(s)).toBe('Hello world !')
  })

  it('computes levenshtein distance', () => {
    expect(levenshtein('kitten','sitting')).toBe(3)
    expect(levenshtein('flaw','lawn')).toBe(2)
    expect(levenshtein('','abc')).toBe(3)
  })

  it('finds range by exact text quote', async () => {
    const el = document.createElement('div')
    el.textContent = 'The quick brown fox jumps over the lazy dog'
    document.body.appendChild(el)

    const locator = { textQuote: { exact: 'brown fox' } }
    const range = await findRangeByLocator(locator)
    expect(range).not.toBeNull()
    expect(range?.toString()).toBe('brown fox')
  })

  it('uses xpath fallback when text quote absent', async () => {
    const container = document.createElement('div')
    const p = document.createElement('p')
    p.textContent = 'Hello XPath fallback'
    container.appendChild(p)
    document.body.appendChild(container)

    const xpath = getXPathForElement(p)
    expect(xpath).toBeTruthy()
    const range = await findRangeByLocator({ xpath })
    expect(range).not.toBeNull()
    // first text node within p should return at least first char
    expect(range?.toString().length).toBeGreaterThan(0)
  })
})
