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

  const books = (files: Record<string, () => Response>) =>
    fetchMock.mockImplementation(async (url) => {
      const name = String(url).slice('/data/'.length)
      return files[name]?.() ?? new Response('', { status: 404 })
    })

  it('gives the species, the forms, the painted ones and the modelled ones in one book', async () => {
    books({
      'models.json': () => answer({ 6: { url: 'six', bytes: 1 } }),
      'form-models.json': () => answer({ 10034: { url: 'mega', bytes: 2 } }),
      'painted-models.json': () => answer({ 10202: { url: 'giant', bytes: 3 } }),
      'forged-models.json': () => answer({ 10281: { url: 'made', bytes: 4 } }),
    })
    const book = await load.loadModels()
    expect(Object.keys(book)).toEqual(['6', '10034', '10202', '10281'])
    expect(book[10202].url).toBe('giant')
    await load.loadModels()
    expect(fetchMock).toHaveBeenCalledTimes(4)
  })

  it('goes on without the forms when their books fail, and asks for them again', async () => {
    const species = () => answer({ 6: { url: 'six', bytes: 1 } })
    books({ 'models.json': species, 'form-models.json': () => new Response('', { status: 503 }) })
    await expect(load.loadModels()).resolves.toEqual({ 6: { url: 'six', bytes: 1 } })
    books({ 'form-models.json': () => answer({ 10034: { url: 'mega', bytes: 2 } }) })
    expect(Object.keys(await load.loadModels())).toEqual(['6', '10034'])
  })

  it('gives up on a file that never comes, and then asks for it again', async () => {
    vi.useFakeTimers()
    try {
      fetchMock.mockImplementationOnce(() => new Promise(() => {}))
      const lost = expect(load.loadDetail(6)).rejects.toThrow()
      await vi.advanceTimersByTimeAsync(60_000)
      await lost
      fetchMock.mockResolvedValueOnce(answer({ id: 6 }))
      await expect(load.loadDetail(6)).resolves.toEqual({ id: 6 })
    } finally {
      vi.useRealTimers()
    }
  })

  it('gives up on a file that stops halfway', async () => {
    vi.useFakeTimers()
    try {
      const half = new ReadableStream<Uint8Array>({
        start: (to) => to.enqueue(new TextEncoder().encode('{"id":')),
      })
      fetchMock.mockResolvedValueOnce(new Response(half))
      const lost = expect(load.loadDetail(6)).rejects.toThrow()
      await vi.advanceTimersByTimeAsync(60_000)
      await lost
    } finally {
      vi.useRealTimers()
    }
  })

  it('does not hide other failures of the models', async () => {
    fetchMock.mockResolvedValueOnce(new Response('', { status: 503 }))
    await expect(load.loadModels()).rejects.toThrow('models.json: 503')
  })
})
