export const formatDateTime = (iso) =>
  new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })

export const formatPhone = (p) => (p?.length === 10 ? `${p.slice(0, 5)} ${p.slice(5)}` : p)

export const labelFor = (options, value) => options?.find((o) => o.value === value)?.label || value || '—'
