import { describe, it, expect, beforeEach, vi } from 'vitest'
import { listLogs } from './logs'

type FetchCall = [string, RequestInit]
const callsOf = (fn: ReturnType<typeof vi.fn>) => fn.mock.calls as unknown as FetchCall[]

describe('api/logs', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('omits status when filter is "all"', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ items: [], total: 0, next_offset: null }), { status: 200 }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await listLogs({ status: 'all', api_key: 'ak_01', model: 'gpt-4o' })
    const url = callsOf(fetchMock)[0][0]
    expect(url).toContain('api_key=ak_01')
    expect(url).toContain('model=gpt-4o')
    expect(url).not.toContain('status=')
  })

  it('passes 4xx status filter through', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ items: [], total: 0, next_offset: null }), { status: 200 }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await listLogs({ status: '4xx' })
    expect(callsOf(fetchMock)[0][0]).toContain('status=4xx')
  })

  it('applies default pagination', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ items: [], total: 0, next_offset: null }), { status: 200 }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await listLogs()
    const url = callsOf(fetchMock)[0][0]
    expect(url).toContain('limit=50')
    expect(url).toContain('offset=0')
  })
})
