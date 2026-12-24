import { formatDateTime, labelFor } from '../format.js'

export default function CallHistory({ calls, outcomes, emptyText = 'No earlier calls.' }) {
  if (!calls.length) return <p className="muted">{emptyText}</p>
  return (
    <ol className="history">
      {calls.map((c) => (
        <li key={c.id}>
          <div className="history-head">
            <strong>{formatDateTime(c.received_at)}</strong>
            {c.agent && <span>· {c.agent}</span>}
            {c.outcome && <span className={`pill outcome-${c.outcome}`}>{labelFor(outcomes, c.outcome)}</span>}
            {c.follow_up_date && <span className="muted">Follow up {c.follow_up_date}</span>}
          </div>
          <p>{c.conversation || <span className="muted">No conversation notes.</span>}</p>
        </li>
      ))}
    </ol>
  )
}
