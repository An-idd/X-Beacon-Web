import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { request, setStoredKey, clearStoredKey } from './client'
import { ApiError } from '@/lib/errors'

type FetchCall = [string, RequestInit]
const callsOf = (fn: ReturnType<typeof vi.fn>) => fn.mock.calls as unknown as FetchCall[]

describe('api/client', () => {
  beforeEach(() => {
    clearStoredKey()
    vi.restoreAllMocks()
  })

  afterEach(() => {
    clearStoredKey()
  })

  it('injects Authorization header from storage', async () => {
    setStoredKey('sk-test')
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await request('/admin/foo')
    const init = callsOf(fetchMock)[0][1]
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer sk-test')
  })

  it('uses authOverride when given', async () => {
    setStoredKey('sk-stored')
    const fetchMock = vi.fn(async () => new Response('{}', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await request('/admin/foo', { authOverride: 'sk-probe' })
    const init = callsOf(fetchMock)[0][1]
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer sk-probe')
  })

  it('serializes query parameters and skips empty values', async () => {
    const fetchMock = vi.fn(async () => new Response('{}', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await request('/admin/logs', {
      query: { model: 'gpt-4o', api_key: '', limit: 50, offset: 0, status: undefined },
    })
    const url = callsOf(fetchMock)[0][0]
    expect(url).toContain('model=gpt-4o')
    expect(url).toContain('limit=50')
    expect(url).toContain('offset=0')
    expect(url).not.toContain('api_key=')
    expect(url).not.toContain('status=')
  })

  it('throws ApiError with parsed envelope on 4xx', async () => {
    const body = JSON.stringify({ error: { message: 'invalid key', type: 'auth', code: 'unauthorized' } })
    vi.stubGlobal('fetch', vi.fn(async () => new Response(body, { status: 401 })))

    await expect(request('/admin/foo')).rejects.toMatchObject({
      status: 401,
      message: 'invalid key',
      code: 'unauthorized',
    })
  })

  it('ApiError exposes auth/forbidden/server flags', () => {
    expect(new ApiError(401, 'x').isAuth).toBe(true)
    expect(new ApiError(403, 'x').isForbidden).toBe(true)
    expect(new ApiError(500, 'x').isServer).toBe(true)
  })
})
