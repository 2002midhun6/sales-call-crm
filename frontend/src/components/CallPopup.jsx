import { useState } from 'react'
import { api } from '../api.js'
import { formatDateTime, formatPhone, labelFor } from '../format.js'
import CallerFields, { pickCallerFields } from './CallerFields.jsx'
import CallHistory from './CallHistory.jsx'

/** The screen pop for one call: who is calling, their history, and this call's notes. */
export default function CallPopup({ call, meta, agent, waiting = 0, onClose, onSaved }) {
  const { caller } = call
  const returning = !call.is_first_call
  const [details, setDetails] = useState(pickCallerFields(caller))
  const [conversation, setConversation] = useState(call.conversation)
  const [outcome, setOutcome] = useState(call.outcome)
  const [followUp, setFollowUp] = useState(call.follow_up_date || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    setSaving(true)
    setError('')
    try {
      await api.updateCaller(caller.id, details)
      await api.updateCall(call.id, {
        conversation,
        outcome,
        follow_up_date: followUp || null,
        agent: call.agent || agent,
        handled: true,
      })
      onSaved()
    } catch (e) {
      setError(e.message)
      setSaving(false)
    }
  }

  return (
    <div className="overlay">
      <div className={`popup ${returning ? 'returning' : 'new'}`} role="dialog" aria-modal="true">
        <header className="popup-head">
          <div>
            <span className="badge">{returning ? 'Returning caller' : 'New caller'}</span>
            <h2>{caller.name || formatPhone(caller.phone)}</h2>
            <p>
              {caller.name && <>{formatPhone(caller.phone)} · </>}
              Call at {formatDateTime(call.received_at)}
              {returning && <> · {call.previous_calls.length} earlier call{call.previous_calls.length === 1 ? '' : 's'}</>}
            </p>
          </div>
          {waiting > 0 && <span className="waiting">+{waiting} more call{waiting === 1 ? '' : 's'} waiting</span>}
        </header>

        {returning && (
          <div className="summary">
            <div><span>Location</span>{caller.location || '—'}</div>
            <div><span>Heard about us via</span>{labelFor(meta.sources, caller.source)}{caller.source_detail && ` — ${caller.source_detail}`}</div>
            <div><span>Course interest</span>{caller.course_interest || '—'}</div>
            <div><span>Last outcome</span>{labelFor(meta.outcomes, call.previous_calls[0]?.outcome)}</div>
          </div>
        )}

        <div className="popup-body">
          <section>
            <h3>{returning ? 'Caller details' : 'Who is calling?'}</h3>
            <CallerFields value={details} onChange={setDetails} sources={meta.sources} />
          </section>

          <section>
            <h3>This conversation</h3>
            <textarea
              className="conversation"
              rows={6}
              value={conversation}
              onChange={(e) => setConversation(e.target.value)}
              placeholder="What did they ask? What did you tell them?"
              autoFocus={returning}
            />
            <div className="fields">
              <label>
                Outcome
                <select value={outcome} onChange={(e) => setOutcome(e.target.value)}>
                  <option value="">— Select —</option>
                  {meta.outcomes.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </label>
              <label>
                Follow-up date
                <input type="date" value={followUp} onChange={(e) => setFollowUp(e.target.value)} />
              </label>
            </div>

            {returning && (
              <>
                <h3>Previous calls</h3>
                <CallHistory calls={call.previous_calls} outcomes={meta.outcomes} />
              </>
            )}
          </section>
        </div>

        <footer className="popup-foot">
          {error && <p className="error">{error}</p>}
          <button className="secondary" onClick={onClose} disabled={saving}>Close for now</button>
          <button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save call'}</button>
        </footer>
      </div>
    </div>
  )
}
