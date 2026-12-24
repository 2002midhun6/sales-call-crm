import { useEffect, useState } from 'react'
import { api } from './api.js'
import { usePendingCalls } from './usePendingCalls.js'
import CallPopup from './components/CallPopup.jsx'
import CallsPage from './components/CallsPage.jsx'
import CallersPage from './components/CallersPage.jsx'

export default function App() {
  const [meta, setMeta] = useState(null)
  const [tab, setTab] = useState('calls')
  const [agent, setAgent] = useState(() => localStorage.getItem('agentName') || '')
  const [dismissed, setDismissed] = useState(() => new Set())
  const [openedCall, setOpenedCall] = useState(null) // a call opened from the list
  const [refreshKey, setRefreshKey] = useState(0)
  const [simPhone, setSimPhone] = useState('')
  const { calls: pending, online } = usePendingCalls()

  useEffect(() => {
    api.meta().then(setMeta)
  }, [])
  useEffect(() => {
    localStorage.setItem('agentName', agent)
  }, [agent])

  // Refresh the lists whenever a new call arrives
  const pendingIds = pending.map((c) => c.id).join(',')
  useEffect(() => setRefreshKey((k) => k + 1), [pendingIds])

  const queue = pending.filter((c) => !dismissed.has(c.id))
  const popupCall = openedCall || queue[0]

  async function openCall(id) {
    setOpenedCall(await api.getCall(id))
  }

  function closePopup() {
    if (openedCall) setOpenedCall(null)
    else setDismissed((d) => new Set(d).add(popupCall.id))
  }

  function saved() {
    setOpenedCall(null)
    if (popupCall) setDismissed((d) => new Set(d).add(popupCall.id))
    setRefreshKey((k) => k + 1)
  }

  async function simulate(e) {
    e.preventDefault()
    try {
      await api.simulateCall(simPhone)
      setSimPhone('')
    } catch (err) {
      alert(err.message)
    }
  }

  if (!meta) return <p className="muted center">{online ? 'Loading…' : 'Cannot reach the backend. Is Django running on port 8000?'}</p>

  return (
    <div className="app">
      <header className="topbar">
        <h1>Sales Call Desk</h1>
        <nav>
          <button className={tab === 'calls' ? 'active' : ''} onClick={() => setTab('calls')}>Recent calls</button>
          <button className={tab === 'callers' ? 'active' : ''} onClick={() => setTab('callers')}>Callers</button>
        </nav>
        <div className="topbar-right">
          <span className={`status ${online ? 'on' : 'off'}`}>{online ? 'Live' : 'Offline'}</span>
          <input className="agent" value={agent} onChange={(e) => setAgent(e.target.value)} placeholder="Your name" />
          <form onSubmit={simulate} className="simulate">
            <input value={simPhone} onChange={(e) => setSimPhone(e.target.value)} placeholder="Phone number" />
            <button type="submit">Simulate call</button>
          </form>
        </div>
      </header>

      <main>
        {tab === 'calls'
          ? <CallsPage meta={meta} refreshKey={refreshKey} onOpenCall={openCall} />
          : <CallersPage meta={meta} refreshKey={refreshKey} />}
      </main>

      {popupCall && (
        <CallPopup
          key={popupCall.id}
          call={popupCall}
          meta={meta}
          agent={agent}
          waiting={openedCall ? 0 : queue.length - 1}
          onClose={closePopup}
          onSaved={saved}
        />
      )}
    </div>
  )
}
