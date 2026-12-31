type Access = {
  token: () => Promise<string | undefined>
  renew: () => Promise<string>
  onUnauthorized: () => Promise<void>
}

export async function authFetch(input: string | URL, init: RequestInit, access: Access): Promise<Response> {
  const url = new URL(input, window.location.origin)
  if (url.origin !== window.location.origin || !url.pathname.startsWith('/api/')) {
    throw new Error('Authenticated requests must target the same-origin API')
  }
  const request = new Request(url, { ...init, redirect: 'error' })
  const send = (token?: string) => {
    const attempt = request.clone()
    attempt.headers.delete('Authorization')
    if (token) attempt.headers.set('Authorization', `Bearer ${token}`)
    return fetch(attempt)
  }

  const token = await access.token()
  const response = await send(token)
  if (response.status !== 401 || !token) return response

  let renewed: string
  try {
    renewed = await access.renew()
  } catch {
    await access.onUnauthorized()
    return response
  }
  const retry = await send(renewed)
  if (retry.status === 401) await access.onUnauthorized()
  return retry
}
