const apiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'https://hiring-dev.internal.kloudspot.com'

export const config = {
  apiBaseUrl: apiBase.replace(/\/$/, ''),
  socketUrl: ((import.meta.env.VITE_SOCKET_URL as string | undefined) || apiBase).replace(/\/$/, ''),
  /** Mock data is a local development aid only; it is never enabled in production builds. */
  useMock: import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true',
  entriesPageSize: 10,
  requestTimeoutMs: 20_000,
}
