import { useEffect, useRef, useState } from 'react'
import { api } from './api.js'

const POLL_MS = 2000

function beep() {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.2, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.6)
  } catch {
    // Browsers block sound until the page has been clicked once; the popup still shows.
  }
}

/** Polls the backend for calls that came in and nobody has saved yet. */
export function usePendingCalls() {
  const [calls, setCalls] = useState([])
  const [online, setOnline] = useState(true)
  const seen = useRef(new Set())

  useEffect(() => {
    let stop = false
    async function poll() {
      try {
        const pending = await api.pendingCalls()
        if (stop) return
        if (pending.some((c) => !seen.current.has(c.id))) beep()
        pending.forEach((c) => seen.current.add(c.id))
        setCalls(pending)
        setOnline(true)
      } catch {
        if (!stop) setOnline(false)
      }
    }
    poll()
    const timer = setInterval(poll, POLL_MS)
    return () => {
      stop = true
      clearInterval(timer)
    }
  }, [])

  return { calls, online }
}
