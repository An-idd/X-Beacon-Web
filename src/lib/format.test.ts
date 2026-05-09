import { describe, it, expect } from 'vitest'
import { formatUsd, formatPercent, formatLatencyMs, microUsdToUsd, shortId, formatDateTime } from './format'

describe('lib/format', () => {
  it('converts micro USD', () => {
    expect(microUsdToUsd(1_245_000)).toBe(1.245)
  })

  it('formats USD', () => {
    expect(formatUsd(1_245_000)).toBe('$1.2450')
    expect(formatUsd(0)).toBe('$0.0000')
  })

  it('formats percent and handles zero denominator', () => {
    expect(formatPercent(28, 12_453, 2)).toBe('0.22%')
    expect(formatPercent(0, 0)).toBe('0%')
  })

  it('converts latency seconds to ms', () => {
    expect(formatLatencyMs(0.0021)).toBe('2 ms')
  })

  it('shortens id', () => {
    expect(shortId('ak_01H2ABCDEFG')).toBe('ak_01H2A')
  })

  it('handles null/undefined dates', () => {
    expect(formatDateTime(null)).toBe('-')
    expect(formatDateTime(undefined)).toBe('-')
    expect(formatDateTime('')).toBe('-')
    expect(formatDateTime('not-a-date')).toBe('-')
  })
})
