import { InMemoryWebStorage, UserManager, WebStorageStateStore } from 'oidc-client-ts'
import type { OidcMetadata, User } from 'oidc-client-ts'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { PropsWithChildren } from 'react'
import { authFetch } from './authFetch'
import { AuthContext } from './useAuth'
import type { AppUser, AuthState } from './useAuth'

type AuthConfig =
  | { auth_mode: 'dev' }
  | { auth_mode: 'oidc'; issuer: string; client_id: string; app_base_url: string; scopes: string; metadata: OidcMetadata }

const CALLBACK_PATH = '/auth/callback'
const SIGNED_OUT = 'buildiq.auth.signedOut'

function localPath(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/')) return '/'
  const url = new URL(value, window.location.origin)
  if (url.origin !== window.location.origin || url.pathname === CALLBACK_PATH) return '/'
  return `${url.pathname}${url.search}${url.hash}`
}

async function loadProfile(token?: string, signal?: AbortSignal): Promise<AppUser | null> {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined
  const response = await fetch('/api/auth/me', { headers, signal, cache: 'no-store', redirect: 'error' })
  if (response.status === 403) return null
  if (!response.ok) throw new Error(`Could not load identity (${response.status})`)
  return response.json()
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<AuthState>({ status: 'loading', user: null })
  const manager = useRef<UserManager | null>(null)
  const initialized = useRef(false)
  const signingIn = useRef(false)
  const callback = useRef<Promise<void> | null>(null)
  const renewal = useRef<Promise<string> | null>(null)
  const signedOut = useRef(false)

  const fail = useCallback((failure: unknown) => {
    const message = failure instanceof Error ? failure.message : 'Authentication failed'
    setState({ status: 'error', user: null, message })
  }, [])

  useEffect(() => {
    const startup = new AbortController()
    let profile: AbortController | undefined
    let dispose: (() => void) | undefined
    const ready = async (user: User) => {
      if (signedOut.current) {
        await manager.current?.removeUser()
        return
      }
      profile?.abort()
      const request = new AbortController()
      profile = request
      try {
        const identity = await loadProfile(user.access_token, request.signal)
        if (!request.signal.aborted) {
          setState(identity ? { status: 'ready', user: identity } : { status: 'denied', user: null })
        }
      } catch (error) {
        if (!request.signal.aborted) fail(error)
      }
    }

    async function initialize() {
      const response = await fetch('/api/auth/config', { signal: startup.signal, cache: 'no-store', redirect: 'error' })
      if (!response.ok) throw new Error(`Could not load auth configuration (${response.status})`)
      const config: AuthConfig = await response.json()
      if (startup.signal.aborted) return
      if (config.auth_mode === 'dev') {
        const identity = await loadProfile(undefined, startup.signal)
        if (!startup.signal.aborted) {
          initialized.current = true
          setState(identity ? { status: 'ready', user: identity } : { status: 'denied', user: null })
        }
        return
      }
      if (config.auth_mode !== 'oidc') throw new Error('Unsupported auth mode')
      if (new URL(config.app_base_url).origin !== window.location.origin) {
        throw new Error('Auth configuration does not match the application origin')
      }
      const oidc = new UserManager({
        authority: config.issuer,
        metadata: config.metadata,
        client_id: config.client_id,
        scope: config.scopes,
        response_type: 'code',
        redirect_uri: `${config.app_base_url}${CALLBACK_PATH}`,
        silent_redirect_uri: `${config.app_base_url}${CALLBACK_PATH}`,
        post_logout_redirect_uri: `${config.app_base_url}/`,
        automaticSilentRenew: true,
        accessTokenExpiringNotificationTimeInSeconds: 10,
        loadUserInfo: false,
        userStore: new WebStorageStateStore({ store: new InMemoryWebStorage() }),
        stateStore: new WebStorageStateStore({ store: window.sessionStorage }),
      })
      manager.current = oidc
      initialized.current = true
      const removeLoaded = oidc.events.addUserLoaded(ready)
      const removeUnloaded = oidc.events.addUserUnloaded(() => {
        profile?.abort()
        setState({ status: 'signed-out', user: null })
      })
      const removeExpired = oidc.events.addAccessTokenExpired(() => {
        profile?.abort()
        setState({ status: 'signed-out', user: null })
      })
      const onPageShow = (event: PageTransitionEvent) => {
        if (event.persisted && window.sessionStorage.getItem(SIGNED_OUT)) {
          signedOut.current = true
          void oidc.removeUser().catch(fail)
        }
      }
      window.addEventListener('pageshow', onPageShow)
      dispose = () => {
        window.removeEventListener('pageshow', onPageShow)
        removeLoaded()
        removeUnloaded()
        removeExpired()
        oidc.stopSilentRenew()
      }
      if (window.location.pathname === CALLBACK_PATH) {
        if (window.parent !== window) await oidc.signinSilentCallback()
        else if (window.sessionStorage.getItem(SIGNED_OUT)) {
          signedOut.current = true
          setState({ status: 'signed-out', user: null })
        } else setState({ status: 'anonymous', user: null })
      } else {
        signedOut.current = window.sessionStorage.getItem(SIGNED_OUT) !== null
        setState({ status: signedOut.current ? 'signed-out' : 'anonymous', user: null })
      }
    }

    void initialize().catch((error: unknown) => {
      if (!startup.signal.aborted) fail(error)
    })
    return () => {
      startup.abort()
      profile?.abort()
      dispose?.()
      manager.current = null
      initialized.current = false
    }
  }, [fail])

  const signIn = useCallback(async () => {
    const oidc = manager.current
    if (!oidc || signingIn.current) return
    signingIn.current = true
    try {
      window.sessionStorage.removeItem(SIGNED_OUT)
      signedOut.current = false
      const path = `${window.location.pathname}${window.location.search}${window.location.hash}`
      await oidc.signinRedirect({ state: localPath(path) })
    } catch (error) {
      signingIn.current = false
      fail(error)
    }
  }, [fail])

  const finishSignIn = useCallback((navigate: (path: string) => void) => {
    const oidc = manager.current
    if (!oidc || window.parent !== window) return Promise.resolve()
    callback.current ??= oidc.signinRedirectCallback().then((user) => {
      navigate(localPath(user.state))
    }).catch(fail)
    return callback.current
  }, [fail])

  const clearSession = useCallback(async () => {
    signedOut.current = true
    window.sessionStorage.setItem(SIGNED_OUT, '1')
    await manager.current?.removeUser()
  }, [])

  const signOut = useCallback(async () => {
    const oidc = manager.current
    if (!oidc) return
    try {
      const user = await oidc.getUser()
      await clearSession()
      if (user?.id_token && (await oidc.metadataService.getEndSessionEndpoint())) {
        await oidc.signoutRedirect({ id_token_hint: user.id_token })
      }
    } catch (error) {
      fail(error)
    }
  }, [clearSession, fail])

  const fetchWithAuth = useCallback(async (input: string | URL, init: RequestInit = {}) => {
    if (!initialized.current) throw new Error('Authentication has not initialized')
    const oidc = manager.current
    const renew = (): Promise<string> => {
      if (!oidc) return Promise.reject(new Error('OIDC is not enabled'))
      renewal.current ??= oidc.signinSilent().then((user) => {
        if (signedOut.current || !user || user.expired) throw new Error('Could not renew the access token')
        return user.access_token
      }).finally(() => { renewal.current = null })
      return renewal.current
    }
    return authFetch(input, init, {
      token: async () => {
        if (!oidc) return undefined
        const user = await oidc.getUser()
        if (signedOut.current || !user) throw new Error('No signed-in user')
        if (!user.expired) return user.access_token
        try {
          return await renew()
        } catch (error) {
          await clearSession()
          throw error
        }
      },
      renew,
      onUnauthorized: clearSession,
    })
  }, [clearSession])

  const roles = state.user?.roles ?? []
  return (
    <AuthContext.Provider value={{
      ...state, roles, hasRole: (role) => roles.includes(role),
      signIn, signOut, finishSignIn, authFetch: fetchWithAuth,
    }}>
      {children}
    </AuthContext.Provider>
  )
}
