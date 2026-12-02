import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { ShellOwners } from '../types'

// agent-row: each subagent row says which model and effort it runs on, and how many background shells it launched
// are still alive: "sonnet 5.5 · medium · 1 shell — <label>". Only the drawing changes.
const owners = atom({ plugin: 'itdfw-sessions', key: 'agentRowOwners' } as const, {} as ShellOwners, { shape: 'owners-1' })
const running = atom({ plugin: 'itdfw-sessions', key: 'agentRowRunning' } as const, null as string[] | null, { shape: 'running-1' })

// "claude-sonnet-5-5" → "sonnet 5.5"; anything else passes as is.
const shortModel = (model?: string) => {
  if (!model) return undefined
  const m = /claude-([a-z]+)-(\d+)-(\d+)/.exec(model)
  return m ? `${m[1]} ${m[2]}.${m[3]}` : model
}

type Snapshot = { background_tasks?: { id: string; type: string; status: string }[] }

// The classic Stop events carry the session's background tasks: the shells still running are the truth.
const runningShells = (e: Snapshot) =>
  e.background_tasks?.filter(t => t.type === 'shell' && t.status === 'running').map(t => t.id)

export const register: Register = on => {
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const ran = await next(e)
    const result = (ran as { result?: { backgroundTaskId?: string } }).result
    const id = result?.backgroundTaskId
    if (id) await update($, owners, map => ({ ...map, [id]: e.agentId ?? 'main' }))
    return ran
  })

  on('classic.Stop', async ($, e, next) => {
    const ids = runningShells(e as Snapshot)
    if (ids) await update($, running, () => ids)
    return next(e)
  })

  on('classic.SubagentStop', async ($, e, next) => {
    const ids = runningShells(e as Snapshot)
    if (ids) await update($, running, () => ids)
    return next(e)
  })

  on('ui.render', { component: 'AgentRow' }, async ($, e, next) => {
    const p = e.props
    const map = await read($, owners)
    const live = await read($, running)
    const shells = Object.entries(map).filter(([id, owner]) => owner === p.id && (live === null || live.includes(id))).length

    const parts = [shortModel(p.model), p.effort != null ? String(p.effort) : undefined]
      .filter(Boolean)
      .join(' · ')
    const shellText = shells ? ` · ${shells} shell${shells > 1 ? 's' : ''}` : ''

    return next({ ...e, props: { ...p, label: `${parts}${shellText} — ${p.label}` } })
  })
}
