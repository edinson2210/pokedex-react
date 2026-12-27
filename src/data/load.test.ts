import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const answer = (body: unknown, type = 'application/json') =>
  new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    headers: { 'content-type': type },
  })

describe('loaders', () => {
  const fetchMock = vi.fn<typeof fetch>()
  let load: typeof import('./load')

  beforeEach(async () => {
    vi.resetModules()
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    load = await import('./load')
  })
  afterEach(() => vi.unstubAllGlobals())

  it('asks once for each file, even while it is loading', async () => {
    fetchMock.mockImplementation(async () => answer([{ id: 1 }]))
    const [first, second] = await Promise.all([load.loadIndex(), load.loadIndex()])
    expect(first).toEqual([{ id: 1 }])
    expect(second).toBe(first)
    await load.loadDetail(6)
    await load.loadDetail(7)
    await load.loadDetail(6)
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/data/index.json',
      '/data/p/6.json',
      '/data/p/7.json',
    ])
  })

  it('asks again after a failed connection', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('offline'))
    fetchMock.mockResolvedValueOnce(answer({ 1: { name: 'Destructor' } }))
    await expect(load.loadMoves()).rejects.toThrow('offline')
    await expect(load.loadMoves()).resolves.toEqual({ 1: { name: 'Destructor' } })
  })

  it('asks again after an error of the server', async () => {
    fetchMock.mockResolvedValueOnce(new Response('', { status: 500 }))
    fetchMock.mockResolvedValueOnce(answer({}))
    await expect(load.loadAbilities()).rejects.toThrow('abilities.json: 500')
    await expect(load.loadAbilities()).resolves.toEqual({})
  })

  it('has no models while their file is missing', async () => {
    fetchMock.mockResolvedValueOnce(new Response('', { status: 404 }))
    await expect(load.loadModels()).resolves.toEqual({})
  })

  it('takes the page a single-page server gives for a missing file as missing', async () => {
    fetchMock.mockResolvedValueOnce(answer('<!doctype html>', 'text/html'))
    await expect(load.loadModels()).resolves.toEqual({})
    fetchMock.mockResolvedValueOnce(answer('<!doctype html>', 'text/html'))
    await expect(load.loadDetail(9999)).rejects.toThrow('p/9999.json: missing')
  })

  it('does not hide other failures of the models', async () => {
    fetchMock.mockResolvedValueOnce(new Response('', { status: 503 }))
    await expect(load.loadModels()).rejects.toThrow('models.json: 503')
  })
})
