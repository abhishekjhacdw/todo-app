// Provides same-origin JSON requests for frontend service modules.

const API_PREFIX = '/api/tasks'

export class ApiClientError extends Error {
  constructor(message, response) {
    super(message)
    this.name = 'ApiClientError'
    this.status = response?.status ?? 0
  }
}

function assertRelativeTaskRoute(path) {
  if (typeof path !== 'string' || !path.startsWith(API_PREFIX)) {
    throw new Error('Task API calls must use relative /api/tasks routes')
  }
  if (/^[a-z][a-z\d+\-.]*:\/\//i.test(path) || path.startsWith('//')) {
    throw new Error('Task API calls must not use external URLs')
  }
}

function jsonHeaders(headers) {
  return {
    Accept: 'application/json',
    ...(headers ?? {}),
  }
}

export async function apiRequest(path, options = {}) {
  assertRelativeTaskRoute(path)

  const {
    body,
    fetcher,
    headers,
    method = 'GET',
    signal,
  } = options
  if (typeof fetcher !== 'function') {
    throw new Error('API client requires an injected fetcher')
  }

  const hasBody = body !== undefined
  const response = await fetcher(path, {
    method,
    signal,
    cache: 'no-store',
    redirect: 'error',
    headers: hasBody
      ? jsonHeaders({ 'Content-Type': 'application/json', ...(headers ?? {}) })
      : jsonHeaders(headers),
    body: hasBody ? JSON.stringify(body) : undefined,
  })

  if (!response.ok) {
    throw new ApiClientError(`Task request failed with status ${response.status}`, response)
  }

  if (response.status === 204) {
    return null
  }

  return response.json()
}

export function isTaskApiRoute(path) {
  try {
    assertRelativeTaskRoute(path)
    return true
  } catch {
    return false
  }
}
