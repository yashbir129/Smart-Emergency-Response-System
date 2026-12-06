const localHost = window.location.hostname === '127.0.0.1' ? '127.0.0.1' : 'localhost'
const serviceUrl = (configuredUrl, localPort) => {
  if (!configuredUrl) return `http://${localHost}:${localPort}`
  return /^https?:\/\//.test(configuredUrl) ? configuredUrl.replace(/\/$/, '') : `https://${configuredUrl}`
}

export const API_BASE_URL = serviceUrl(import.meta.env.VITE_API_BASE_URL, 8080)
export const AI_API_BASE_URL = serviceUrl(import.meta.env.VITE_AI_API_BASE_URL, 8000)
let csrfValue = ''

async function request(path, options = {}) {
  const method = options.method ?? 'GET'
  const headers = { ...options.headers }
  if (options.body) headers['Content-Type'] = 'application/json'
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    if (csrfValue) headers['X-XSRF-TOKEN'] = csrfValue
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      method,
      headers,
      credentials: 'include',
    })
  } catch {
    throw new Error('Cannot reach the emergency server at localhost:8080. Start the backend and try again.')
  }

  const text = await response.text()
  if (!response.ok) {
    let details = text
    try {
      details = JSON.parse(text).message || JSON.parse(text).error || text
    } catch {
      // Keep the response body when the server does not return JSON.
    }
    throw new Error(details || `Request failed (${response.status}).`)
  }
  const result = text ? JSON.parse(text) : null
  if (path === '/api/auth/csrf') csrfValue = result.token
  return result
}

export async function initializeSession() {
  await request('/api/auth/csrf')
  try {
    return await request('/api/auth/me')
  } catch (error) {
    if (error.message.includes('Authentication required')) return null
    throw error
  }
}

export const setupRequired = () => request('/api/auth/setup-required')
export const setupAdmin = (payload) => request('/api/auth/setup', {
  method: 'POST',
  body: JSON.stringify(payload),
})
export const register = (payload) => request('/api/auth/register', {
  method: 'POST',
  body: JSON.stringify(payload),
})
export const login = (payload) => request('/api/auth/login', {
  method: 'POST',
  body: JSON.stringify(payload),
})
export const logout = () => request('/api/auth/logout', { method: 'POST' })
export const fetchEmergencies = () => request('/api/emergencies')
export const reportEmergency = (payload) => request('/api/emergencies', {
  method: 'POST',
  body: JSON.stringify(payload),
})
export const verifyEmergency = (id) => request(`/api/emergencies/${id}/verify`, { method: 'POST' })
export const markFalseAlarm = (id) => request(`/api/emergencies/${id}/false-alarm`, { method: 'POST' })
export const requestResolution = (id, note) => request(`/api/emergencies/${id}/resolution-request`, {
  method: 'POST',
  body: JSON.stringify({ note }),
})
export const resolveEmergency = (id) => request(`/api/emergencies/${id}/resolve`, { method: 'POST' })
export const closeEmergency = (id, note) => request(`/api/emergencies/${id}/close`, {
  method: 'POST',
  body: JSON.stringify({ note }),
})
export const rejectResolution = (id, note) => request(`/api/emergencies/${id}/reject-resolution`, {
  method: 'POST',
  body: JSON.stringify({ note }),
})
export const fetchEmergencyGuidance = (payload) => request('/api/emergencies/guidance', {
  method: 'POST',
  body: JSON.stringify(payload),
})
export const fetchUsers = () => request('/api/admin/users')
export const createUser = (payload) => request('/api/admin/users', {
  method: 'POST',
  body: JSON.stringify(payload),
})

export async function predictCrowdRisk(payload) {
  let response
  try {
    response = await fetch(`${AI_API_BASE_URL}/predict/crowd`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch {
    throw new Error('Cannot reach the AI service at localhost:8000. Start the AI service and try again.')
  }
  const result = await response.json()
  if (!response.ok) {
    throw new Error(result.detail?.[0]?.msg || result.detail || `Risk prediction failed (${response.status}).`)
  }
  return result
}
