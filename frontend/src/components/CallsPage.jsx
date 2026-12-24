import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { formatDateTime, formatPhone, labelFor } from '../format.js'

export default function CallsPage({ meta, refreshKey, onOpenCall }) {
  const [calls, setCalls] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    api.recentCalls().then(setCalls).catch((e) => setError(e.message))
  }, [refreshKey])

  if (error) return <p className="error">{error}</p>
  if (!calls.length) return <p className="muted center">No calls yet. Use “Simulate call” above to try it out.</p>

  return (
    <table>
      <thead>
        <tr><th>When</th><th>Caller</th><th>Phone</th><th>Type</th><th>Agent</th><th>Outcome</th><th></th></tr>
      </thead>
      <tbody>
        {calls.map((c) => (
          <tr key={c.id} onClick={() => onOpenCall(c.id)} className="clickable">
            <td>{formatDateTime(c.received_at)}</td>
            <td>{c.caller.name || <span className="muted">Unknown</span>}</td>
            <td>{formatPhone(c.caller.phone)}</td>
            <td>{c.is_first_call ? <span className="pill new">New</span> : <span className="pill returning">Returning</span>}</td>
            <td>{c.agent || '—'}</td>
            <td>{labelFor(meta.outcomes, c.outcome)}</td>
            <td>{!c.handled && <span className="pill unsaved">Not saved</span>}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
