import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { fetchServerFunction } from '@/lib/fetch-server-function'

const url = 'https://example.test/_serverFn/read'
afterEach(() => mock.restore())

test('recovers a failed read before publishing the result', async () => {
  const response = new Response('ok')
  const request = spyOn(globalThis, 'fetch')
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(response)
  expect(await fetchServerFunction(url, { method: 'GET' })).toBe(response)
  expect(request).toHaveBeenCalledTimes(2)
})

test('returns the second gateway failure without looping', async () => {
  const last = new Response('still unavailable', { status: 503 })
  const request = spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(new Response(null, { status: 502 }))
    .mockResolvedValueOnce(last)
  expect(await fetchServerFunction(url, { method: 'GET' })).toBe(last)
  expect(request).toHaveBeenCalledTimes(2)
})

test.each([401, 403, 404, 500, 503])(
  'respects terminal responses and server retry instructions (%i)',
  async (status) => {
    const response = new Response(null, {
      headers: status === 503 ? { 'Retry-After': '60' } : undefined,
      status,
    })
    const request = spyOn(globalThis, 'fetch').mockResolvedValue(response)
    expect(await fetchServerFunction(url, { method: 'GET' })).toBe(response)
    expect(request).toHaveBeenCalledTimes(1)
  }
)

test('does not replay a write whose response was lost', async () => {
  const error = new TypeError('Failed to fetch')
  const request = spyOn(globalThis, 'fetch').mockRejectedValue(error)
  await expect(fetchServerFunction(url, { method: 'POST' })).rejects.toBe(error)
  expect(request).toHaveBeenCalledTimes(1)
})

test('never retries an aborted read', async () => {
  const signal = AbortSignal.abort()
  const request = spyOn(globalThis, 'fetch').mockRejectedValue(signal.reason)
  await expect(
    fetchServerFunction(url, { method: 'GET', signal })
  ).rejects.toBe(signal.reason)
  expect(request).toHaveBeenCalledTimes(1)
})
