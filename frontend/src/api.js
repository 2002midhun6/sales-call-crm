async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    // DRF returns either {"detail": "..."} or field errors like {"email": ["..."]}
    const message = err.detail || Object.entries(err).map(([k, v]) => `${k}: ${[v].flat().join(' ')}`).join('; ')
    throw new Error(message || `Request failed (${res.status})`)
  }
  return res.status === 204 ? null : res.json()
}

const patch = (path, body) => request(path, { method: 'PATCH', body: JSON.stringify(body) })

export const api = {
  meta: () => request('/meta'),
  pendingCalls: () => request('/calls/pending'),
  recentCalls: () => request('/calls'),
  getCall: (id) => request(`/calls/${id}`),
  updateCall: (id, body) => patch(`/calls/${id}`, body),
  simulateCall: (phone) => request('/calls/incoming', { method: 'POST', body: JSON.stringify({ phone }) }),
  searchCallers: (search) => request(`/callers?search=${encodeURIComponent(search)}`),
  getCaller: (id) => request(`/callers/${id}`),
  updateCaller: (id, body) => patch(`/callers/${id}`, body),
}
