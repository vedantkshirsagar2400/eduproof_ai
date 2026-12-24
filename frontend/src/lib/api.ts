const API_BASE = (import.meta.env.VITE_API_BASE_URL as string) || '/api'
const TOKEN_KEY = 'eduproof_auth_token'

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // ignore storage errors
  }
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export async function apiRequest<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken()
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  if (!res.ok) {
    let msg = `Request failed (${res.status})`
    try {
      const errData = await res.json()
      if (errData?.error) msg = errData.error
    } catch {
      // ignore non-JSON error
    }
    throw new ApiError(msg, res.status)
  }

  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export function buildAuthenticatedUrl(apiPath: string): string {
  const token = getStoredToken()
  const base = apiPath.startsWith('http')
    ? apiPath
    : apiPath.startsWith('/api')
      ? apiPath
      : `${API_BASE}${apiPath}`
  if (!token) return base
  const sep = base.includes('?') ? '&' : '?'
  return `${base}${sep}token=${encodeURIComponent(token)}`
}

export async function uploadWithProgress<T = any>(
  path: string,
  formData: FormData,
  onProgress: (pct: number) => void
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${API_BASE}${path}`)
    const token = getStoredToken()
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    }
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable) {
        onProgress(Math.round((evt.loaded / evt.total) * 100))
      }
    }
    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText || '{}')
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(json as T)
        } else {
          reject(new ApiError(json.error || `Upload failed (${xhr.status})`, xhr.status))
        }
      } catch {
        reject(new ApiError('Unexpected response from server.', xhr.status))
      }
    }
    xhr.onerror = () => reject(new ApiError('Network error during file upload.', 0))
    xhr.send(formData)
  })
}
