import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Static guard: the detail drawer must never render prompt / message / content
// fields, per the redaction rule (requirements §2.4 + CLAUDE.md L188).
// This is a defense-in-depth check — even if a future edit adds such a field
// accidentally, this test fails before merging.
describe('LogDetailDrawer redaction', () => {
  const source = readFileSync(resolve(__dirname, 'LogDetailDrawer.vue'), 'utf-8')

  // Whole-word field references (allow e.completion_tokens, ban e.completion).
  const forbiddenFields = [
    'prompt',
    'messages',
    'message',
    'completion',
    'completion_text',
    'response',
    'body',
    'content',
  ]

  it.each(forbiddenFields)('does not access forbidden field "%s"', (field) => {
    const re = new RegExp(`\\b(?:e|record|entry)\\.${field}\\b`)
    expect(source).not.toMatch(re)
  })

  it('explicitly mentions the redaction rule', () => {
    expect(source).toMatch(/脱敏|redact/i)
  })
})
