import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { formatDateTime, formatPhone, labelFor } from '../format.js'
import CallerFields, { pickCallerFields } from './CallerFields.jsx'
import CallHistory from './CallHistory.jsx'

export default function CallersPage({ meta, refreshKey }) {
  const [search, setSearch] = useState('')
  const [callers, setCallers] = useState([])
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    const t = setTimeout(() => api.searchCallers(search).then(setCallers), 250)
    return () => clearTimeout(t)
  }, [search, refreshKey])

  if (selected) return <CallerDetail id={selected} meta={meta} onBack={() => setSelected(null)} />

  return (
    <>
      <input className="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, phone, place or email" />
      <table>
        <thead>
          <tr><th>Name</th><th>Phone</th><th>Location</th><th>Heard via</th><th>Course</th><th>Calls</th><th>Last activity</th></tr>
        </thead>
        <tbody>
          {callers.map((c) => (
            <tr key={c.id} onClick={() => setSelected(c.id)} className="clickable">
              <td>{c.name || <span className="muted">Unknown</span>}</td>
              <td>{formatPhone(c.phone)}</td>
              <td>{c.location || '—'}</td>
              <td>{labelFor(meta.sources, c.source)}</td>
              <td>{c.course_interest || '—'}</td>
              <td>{c.call_count}</td>
              <td>{formatDateTime(c.updated_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!callers.length && <p className="muted center">No callers found.</p>}
    </>
  )
}

function CallerDetail({ id, meta, onBack }) {
  const [caller, setCaller] = useState(null)
  const [details, setDetails] = useState(null)
  const [status, setStatus] = useState('')

  useEffect(() => {
    api.getCaller(id).then((c) => {
      setCaller(c)
      setDetails(pickCallerFields(c))
    })
  }, [id])

  async function save() {
    setStatus('Saving…')
    try {
      await api.updateCaller(id, details)
      setStatus('Saved')
    } catch (e) {
      setStatus(e.message)
    }
  }

  if (!caller) return <p className="muted">Loading…</p>
  return (
    <div className="detail">
      <button className="link" onClick={onBack}>← All callers</button>
      <h2>{caller.name || 'Unknown caller'} <span className="muted">{formatPhone(caller.phone)}</span></h2>
      <div className="detail-grid">
        <section className="card">
          <h3>Details</h3>
          <CallerFields value={details} onChange={setDetails} sources={meta.sources} />
          <div className="row-end">
            <span className="muted">{status}</span>
            <button onClick={save}>Save details</button>
          </div>
        </section>
        <section className="card">
          <h3>Call history ({caller.calls.length})</h3>
          <CallHistory calls={caller.calls} outcomes={meta.outcomes} emptyText="No calls yet." />
        </section>
      </div>
    </div>
  )
}
