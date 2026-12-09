import { planDay } from './scheduler.mjs'
export const uid = () => crypto.randomUUID()
export function dateKey(offset = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export const minute = () => new Date().getHours() * 60 + new Date().getMinutes()
export const fresh = () => ({
  start: 480,
  end: 1080,
  gap: 0,
  alerts: true,
  mix: [25, 40, 15, 20],
  tasks: [],
  days: {},
  revision: 0,
})
export function day(s, k = dateKey()) {
  const d = (s.days[k] ??= { items: [], done: [], skip: [] })
  for (const t of s.tasks) {
    if (
      !t.days?.includes(new Date(k + 'T12:00').getDay()) ||
      d.skip.includes(t.id) ||
      d.done.includes(t.id) ||
      d.items.some((x) => x.id === t.id)
    )
      continue
    const x = {
      id: t.id,
      at: t.at,
      duration: t.duration,
      fixed: t.fixed,
      repeat: true,
    }
    // Compare actual start positions, including queued work with no explicit time.
    const existing = planDay({
      ...s,
      items: d.items
        .filter((y) => !y.fixed && !y.pending)
        .map((y) => ({ ...y, notBefore: y.at })),
      anchors: d.items
        .filter((y) => y.fixed)
        .map((y) => ({ ...y, start: y.at })),
    })
    const before = d.items.findIndex(
      (y) =>
        (existing.segments.find((z) => z.id === y.id)?.start ?? 1440) >= x.at,
    )
    d.items.splice(before < 0 ? d.items.length : before, 0, x)
  }
  return d
}
export function schedule(s, k = dateKey()) {
  const list = day(s, k).items
  return planDay({
    ...s,
    items: list
      .filter((x) => !x.fixed && !x.pending)
      .map((x) => ({ ...x, notBefore: x.at })),
    anchors: list.filter((x) => x.fixed).map((x) => ({ ...x, start: x.at })),
  })
}
export function pool(s) {
  const booked = new Set(
    Object.entries(s.days)
      .filter(([k]) => k >= dateKey())
      .flatMap(([, d]) => d.items.map((x) => x.id)),
  )
  return s.tasks.filter((t) => !t.days && !t.done && !booked.has(t.id))
}
export function validateState(s) {
  if (
    !(
      s.start < s.end &&
      s.end <= 1440 &&
      s.start >= 0 &&
      s.gap >= 0 &&
      s.gap <= 240
    )
  )
    throw Error('Check your working hours and gap.')
  for (const t of s.tasks) {
    if (
      !t.title.trim() ||
      !Number.isInteger(t.duration) ||
      t.duration < 1 ||
      t.duration > 1440
    )
      throw Error('Enter a title and duration.')
    if (
      t.days &&
      (!t.days.length ||
        t.at < s.start ||
        t.at + t.duration > s.end ||
        !Number.isInteger(t.at))
    )
      throw Error('Choose repeat days and a time inside working hours.')
    if (
      t.fixed &&
      t.days &&
      s.tasks.some(
        (u) =>
          u !== t &&
          u.fixed &&
          u.days?.some((w) => t.days.includes(w)) &&
          u.at < t.at + t.duration &&
          u.at + u.duration > t.at,
      )
    )
      throw Error('Two time-sensitive cubes overlap. Choose another time.')
  }
  for (const k of new Set([
    dateKey(),
    ...Object.keys(s.days).filter((k) => k >= dateKey()),
  ])) {
    const p = schedule(s, k)
    if (
      p.segments.some((x) => x.start < s.start || x.end > s.end) ||
      p.overflow.length
    )
      throw Error('Outside working hours. Make room or extend the day.')
  }
}
export function append(s, id, at, now = minute()) {
  if (at != null && at < now) throw Error('Choose a time from now onward.')
  at = Math.max(s.start, at ?? now)
  if (at >= s.end)
    throw Error('Working hours are over. Extend the day to add more work.')
  const d = day(s),
    t = s.tasks.find((x) => x.id === id)
  if (!pool(s).includes(t)) throw Error('Cube already scheduled.')
  const x = { id, duration: t.duration, at }

  const insert = d.items.findIndex(
    (y, i) =>
      y.repeat &&
      !y.fixed &&
      schedule({
        ...s,
        days: {
          [dateKey()]: {
            ...d,
            items: [...d.items.slice(0, i), x, ...d.items.slice(i)],
          },
        },
      }).segments.some((z) => z.id === id && z.start < y.at),
  )

  d.items.splice(insert < 0 ? d.items.length : insert, 0, x)
}
export function queueToday(s, id) {
  const t = s.tasks.find((t) => t.id === id)
  if (!t || t.done || t.days || day(s).items.some((x) => x.id === id))
    throw Error('Choose an available one-time cube.')
  day(s).items.push({ id, duration: t.duration, pending: true })
}
export function unschedule(s, id) {
  const x = day(s).items.find((x) => x.id === id)
  if (!x || x.fixed || x.kind)
    throw Error('Only flexible cubes can be taken off the timeline.')
  x.pending = true
  delete x.at
  delete x.gapAfter
}
export function move(s, id, at, swap) {
  const a = day(s).items,
    i = a.findIndex((x) => x.id === id),
    x = a[i]
  if (!x) throw Error('Choose a scheduled cube.')
  if (x.fixed)
    throw Error('Locked. Edit the repeat time or turn off Time sensitive.')
  if (at < s.start || at >= s.end) throw Error('Drop inside working hours.')
  const j = a.findIndex((y) => y.id === swap)
  if (j >= 0 && j !== i && !x.fixed && !a[j].fixed) {
    const y = a[j]
    if (x.pending || a[j].pending) throw Error('Swap scheduled cubes only.')
    ;[x.at, y.at] = [y.at, x.at]
    ;[a[i], a[j]] = [y, x]
    return
  }
  if (!x.fixed) {
    const prev = a
      .slice(0, i)
      .filter((y) => !y.fixed && !y.pending)
      .at(-1)
    if (
      x.pending ||
      (prev &&
        schedule(s)
          .segments.filter((z) => z.id === prev.id)
          .at(-1)?.end > at)
    ) {
      const starts = schedule(s).segments
      a.splice(i, 1)
      const pos = a.findIndex(
        (y) => !y.fixed && starts.some((z) => z.id === y.id && z.end > at),
      )
      a.splice(pos < 0 ? a.length : pos, 0, x)
    }
  }
  delete x.pending
  x.at = at
}
export function startNow(s, id, now = minute()) {
  const d = day(s),
    p = schedule(s).segments,
    x = d.items.find((y) => y.id === id)
  if (
    !x ||
    now < s.start ||
    now >= s.end ||
    p.some((y) => y.id !== id && y.fixed && now >= y.start && now < y.end)
  )
    throw Error('Now is outside working hours or protected.')
  if (x.fixed) throw Error('Edit the locked repeat to change its time.')
  // Put the chosen task ahead of unfinished work, keeping completed history intact.
  const before = d.items.filter(
    (y) =>
      y.id !== id &&
      (y.fixed || p.filter((z) => z.id === y.id).at(-1)?.end <= now),
  )
  const later = d.items.filter((y) => y.id !== id && !before.includes(y))
  const prev = before.filter((y) => !y.fixed).at(-1)
  if (prev) prev.gapAfter = 0
  d.items = [...before, { ...x, pending: false, at: now }, ...later]
}
export function finish(s, id, now = minute()) {
  const d = day(s),
    t = s.tasks.find((t) => t.id === id),
    p = schedule(s).segments
  const live = p.some((x) => x.id === id && x.start <= now && now < x.end)
  const next = p.find((x) => !x.fixed && x.id !== id && x.start >= now)
  const earlier = next && p.filter((x) => x.id === next.id && x.end <= now)
  // A fixed event ending early can release the second half of a split cube.
  if (live && earlier?.length) {
    const job = d.items.find((x) => x.id === next.id)
    job.duration -= earlier.reduce((sum, x) => sum + x.duration, 0)
  }
  d.items = d.items.filter((x) => x.id !== id)
  if (!t) return
  d.done.push(id)
  if (!t.days) {
    t.done = dateKey()
    for (const [k, planned] of Object.entries(s.days))
      if (k > dateKey())
        planned.items = planned.items.filter((x) => x.id !== id)
  }
  if (live && next) {
    const n = d.items.find((x) => x.id === next.id)
    n.at = now
    const followers = d.items.slice(d.items.indexOf(n) + 1)
    for (const item of followers)
      if (!item.fixed && !item.repeat && item.at != null)
        item.at = Math.max(0, item.at - (next.start - now))
    const prev = d.items
      .slice(0, d.items.indexOf(n))
      .filter((x) => !x.fixed)
      .at(-1)
    if (prev) prev.gapAfter = 0
  }
}
export function tomorrow(s, id) {
  const d = day(s),
    x = d.items.find((y) => y.id === id)
  if (!x || x.repeat || x.kind) throw Error('Choose a one-time task.')
  let at = schedule(s).segments.find((y) => y.id === id).start
  const k = dateKey(1),
    tom = day(s, k),
    p = schedule(s, k).segments
  for (const y of p)
    if (y.start < at + x.duration && y.end + s.gap > at) at = y.end + s.gap
  d.items = d.items.filter((z) => z !== x)
  const index = tom.items.findIndex(
    (y) => p.find((z) => z.id === y.id)?.start > at,
  )
  tom.items.splice(index < 0 ? tom.items.length : index, 0, { ...x, at })
  validateState(s)
  return schedule(s, k).segments.find((y) => y.id === id).start
}
export function arrange(s, now = minute()) {
  const d = day(s),
    current = schedule(s).segments
  if (now >= s.end)
    throw Error('Working hours are over. Extend the day to continue.')
  const candidates = d.items.filter(
    (x) =>
      (!x.repeat || x.pending) &&
      !x.kind &&
      !current.some((z) => z.id === x.id && z.start < now && z.end > now),
  )
  const left = candidates.map((x) => ({
    ...s.tasks.find((t) => t.id === x.id),
    duration: x.duration,
  }))
  d.items = d.items.filter((x) => !candidates.includes(x))
  d.skip.push(...candidates.filter((x) => x.repeat).map((x) => x.id))
  for (const x of d.items)
    if (
      !x.fixed &&
      x.repeat &&
      current.filter((z) => z.id === x.id).at(-1)?.end <= now
    )
      x.at = now
  const original = new Map(candidates.map((x) => [x.id, x]))
  const returned = []

  const tests = [
    (t) => t.priority === 2,
    (t) => t.priority === 0,
    (t) => t.duration <= 30,
    (t) => t.duration >= 60,
  ]
  const debt = [0, 0, 0, 0]
  let count = 0

  while (left.length) {
    debt.forEach((_, i) => (debt[i] += s.mix[i]))
    const order = [0, 1, 2, 3].sort((a, b) => debt[b] - debt[a])
    const group = order.find((i) => s.mix[i] && left.some(tests[i]))
    const [t] = left.splice(group == null ? 0 : left.findIndex(tests[group]), 1)
    const copy = structuredClone(s)
    const source = original.get(t.id)
    if (source.repeat) {
      // Keep the recurrence in today's list while arranging its flexible occurrence.
      const target = day(copy)
      target.items.push({
        ...source,
        pending: false,
        at: Math.max(now, s.start),
      })
      target.skip = target.skip.filter((id) => id !== t.id)
    } else append(copy, t.id, undefined, now)
    Object.assign(
      day(copy).items.find((x) => x.id === t.id),
      { duration: original.get(t.id).duration },
    )
    if (schedule(copy).overflow.length) {
      returned.push(t.id)
      continue
    }
    if (group != null) debt[group] -= 100
    s.days = copy.days
    count++
  }
  if (returned.length)
    throw Error('Not enough time left. Return some cubes or extend your day.')
  return count
}
export function demo() {
  const s = fresh(),
    d = day(s),
    base = Math.min(900, Math.max(480, Math.floor(minute() / 60) * 60))
  for (const [title, duration, priority, icon] of [
    ['Design homepage', 60, 2, 'pen'],
    ['Team check-in', 30, 1, 'people'],
    ['Draft newsletter', 45, 1, 'mail'],
    ['School pickup', 45, 2, 'pin'],
    ['Record a demo', 45, 2, 'video'],
    ['Post on LinkedIn', 30, 1, 'in'],
    ['Review invoices', 30, 0, 'doc'],
    ['Write launch copy', 60, 2, 'pen'],
    ['Call Alex', 15, 1, 'phone'],
    ['Plan next week', 45, 0, 'calendar'],
  ]) {
    const t = {
      id: uid(),
      title,
      duration,
      priority,
      icon,
      project: 'Launch',
      sample: true,
    }
    s.tasks.push(t)
    if (s.tasks.length === 2 || s.tasks.length === 4)
      Object.assign(t, {
        days: [0, 1, 2, 3, 4, 5, 6],
        at: base + (s.tasks.length === 2 ? 60 : 135),
        fixed: s.tasks.length === 4,
      })
    else if (s.tasks.length <= 3)
      d.items.push({
        id: t.id,
        duration,
        at: s.tasks.length === 1 ? base : base + 90,
      })
  }
  day(s)
  return s
}

export const durationPresets = [15, 30, 60, 120, 240]
export const defaultWidths = [144, 158, 178, 204, 232]
export function cubeWidth(minutes, widths = defaultWidths) {
  const i = durationPresets.findIndex((m) => minutes <= m)
  if (i === 0) return widths[0]
  if (i < 0) return widths.at(-1) + Math.round(16 * Math.log2(minutes / 240))
  const ratio =
    (minutes - durationPresets[i - 1]) /
    (durationPresets[i] - durationPresets[i - 1])
  return Math.round(widths[i - 1] + ratio * (widths[i] - widths[i - 1]))
}
export function projectNames(state) {
  return [
    ...new Set([
      'Personal',
      ...(state.projects || []),
      ...state.tasks.map((t) => t.project || 'Personal'),
    ]),
  ]
}
export function deleteProject(state, name, removeTasks) {
  if (!name || name === 'Personal')
    throw Error('Personal is the default project.')
  const ids = new Set(
    state.tasks.filter((t) => t.project === name).map((t) => t.id),
  )
  state.projects = projectNames(state).filter((p) => p !== name)
  if (!removeTasks) {
    for (const t of state.tasks) if (ids.has(t.id)) t.project = 'Personal'
    return
  }
  state.tasks = state.tasks.filter((t) => !ids.has(t.id))
  for (const d of Object.values(state.days)) {
    d.items = d.items.filter((x) => !ids.has(x.id))
    d.done = d.done.filter((id) => !ids.has(id))
    d.skip = d.skip.filter((id) => !ids.has(id))
  }
}
export const stepsOf = (t) =>
  Array.isArray(t.steps)
    ? t.steps
    : (t.notes || '')
        .split('\n')
        .map((v) => v.trim())
        .filter(Boolean)
export const checksOf = (t) =>
  t.days && t.checkedDay !== dateKey() ? [] : t.checked || []
export function saveSteps(state, t, rows) {
  const steps = rows.filter((r) => r.text.trim())
  t.steps = steps.map((r) => r.text.trim())
  delete t.notes
  t.checked = steps.flatMap((r, i) => (r.checked ? [i] : []))
  t.checkedDay = dateKey()
  if (
    !steps.length ||
    t.checked.length !== steps.length ||
    t.done ||
    day(state).done.includes(t.id)
  )
    return false
  finish(state, t.id)
  return true
}

// Seconds since local midnight. Resolve coincident boundaries before emitting audio.
export function alarmEvents(segments, tasks, previous, second, warning = 0) {
  const enabled = new Set(
    tasks.filter((t) => t.sound !== false).map((t) => t.id),
  )
  const events = []
  for (const x of segments) {
    if (x.kind === 'break' || !enabled.has(x.id)) continue
    const start = x.start * 60,
      end = x.end * 60
    const due = (at) => previous < at && at <= second
    if (due(start)) events.push({ type: 'start', id: x.id, at: start })
    if (due(end)) events.push({ type: 'end', id: x.id, at: end })
    if (second < start || second >= end) continue
    const left = end - second
    if (left <= 10 && due(second))
      events.push({ type: 'count', id: x.id, at: second, left })
    else if (
      warning > 0 &&
      end - warning * 60 > start &&
      due(end - warning * 60)
    )
      events.push({ type: 'warning', id: x.id, at: end - warning * 60, left })
  }
  return events.filter(
    (e) =>
      e.type !== 'start' ||
      !events.some((y) => y.type === 'end' && y.at === e.at),
  )
}
