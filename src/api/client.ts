import { config } from '../config'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type UnauthorizedHandler = () => void

let authToken: string | null = null
let onUnauthorized: UnauthorizedHandler | null = null

/** The auth layer owns the token; the client only attaches it. */
export function setAuthToken(token: string | null) {
  authToken = token
}

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorized = handler
}

async function readError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as Record<string, unknown>
    const msg = body.errorMessage ?? body.message ?? body.error
    if (typeof msg === 'string' && msg) return msg
  } catch {
    // body was not JSON
  }
  return `Request failed (${res.status})`
}

export async function request<T>(
  path: string,
  options: { method?: 'GET' | 'POST'; body?: unknown; auth?: boolean; signal?: AbortSignal } = {},
): Promise<T> {
  const { method = 'GET', body, auth = true, signal } = options
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth && authToken) headers.Authorization = `Bearer ${authToken}`

  // Give up on slow responses so the UI can offer a retry instead of loading forever.
  const timeout = AbortSignal.timeout(config.requestTimeoutMs)
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout

  let res: Response
  try {
    res = await fetch(`${config.apiBaseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: combined,
    })
  } catch (err) {
    if (signal?.aborted) throw err
    if (timeout.aborted) throw new ApiError(0, 'The server is taking too long to respond.')
    throw new ApiError(0, 'Unable to reach the server. Check your connection and try again.')
  }

  if (!res.ok) {
    const message = await readError(res)
    if (res.status === 401 && auth) onUnauthorized?.()
    throw new ApiError(res.status, message)
  }
  return (await res.json()) as T
}
