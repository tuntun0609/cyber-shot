import type { CustomFetch } from '@tanstack/react-start'

const TRANSIENT_GATEWAY_STATUSES = new Set([502, 503, 504])

export const fetchServerFunction: CustomFetch = async (url, options) => {
  // Start passes the method explicitly. Never replay a mutation or upload.
  if (options?.method !== 'GET') {
    return fetch(url, options)
  }

  try {
    const response = await fetch(url, options)
    if (
      !TRANSIENT_GATEWAY_STATUSES.has(response.status) ||
      response.headers.has('Retry-After')
    ) {
      return response
    }
    await response.body?.cancel()
  } catch (error) {
    if (!(error instanceof TypeError) || options.signal?.aborted) {
      throw error
    }
  }

  options.signal?.throwIfAborted()
  return fetch(url, options)
}
