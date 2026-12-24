/** Editable caller details, shared by the call popup and the caller page. */
export default function CallerFields({ value, onChange, sources }) {
  const set = (field) => (e) => onChange({ ...value, [field]: e.target.value })
  return (
    <div className="fields">
      <label>
        Name
        <input value={value.name} onChange={set('name')} placeholder="Caller's name" autoFocus={!value.name} />
      </label>
      <label>
        Location
        <input value={value.location} onChange={set('location')} placeholder="City / place" />
      </label>
      <label>
        Email
        <input type="email" value={value.email} onChange={set('email')} placeholder="Optional" />
      </label>
      <label>
        How did they hear about the academy?
        <select value={value.source} onChange={set('source')}>
          <option value="">— Select —</option>
          {sources.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </label>
      <label>
        Source details
        <input value={value.source_detail} onChange={set('source_detail')} placeholder="e.g. which webinar, who referred them" />
      </label>
      <label>
        Course interested in
        <input value={value.course_interest} onChange={set('course_interest')} />
      </label>
      <label className="full">
        Notes about this person
        <textarea rows={2} value={value.notes} onChange={set('notes')} />
      </label>
    </div>
  )
}

export const CALLER_FIELDS = ['name', 'location', 'email', 'source', 'source_detail', 'course_interest', 'notes']
export const pickCallerFields = (caller) => Object.fromEntries(CALLER_FIELDS.map((f) => [f, caller[f] ?? '']))
