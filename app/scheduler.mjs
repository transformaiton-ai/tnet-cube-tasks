/** Pure minute-based scheduler. No network, storage, or AI dependency. */
const isMinute = (n) => Number.isInteger(n) && n >= 0 && n <= 1440
const check = (ok, message) => {
  if (!ok) throw new Error(message)
}
const durationOK = (n) => Number.isInteger(n) && n > 0 && n <= 1440
export function toMinute(hhmm) {
  check(typeof hhmm === 'string' && /^\d\d:\d\d$/.test(hhmm), 'Expected HH:MM')
  const [h, m] = hhmm.split(':').map(Number)
  check(m < 60 && h <= 24 && (h !== 24 || m === 0), 'Invalid time')
  return h * 60 + m
}
export function formatMinute(n) {
  check(isMinute(n), 'Invalid minute')
  return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
}
export function snapMinute(n, step = 15) {
  check(
    Number.isFinite(n) && Number.isInteger(step) && step > 0,
    'Invalid snap',
  )
  return Math.max(0, Math.min(1440, Math.round(n / step) * step))
}
function validate(input) {
  const { start, end, gap = 0, items = [], anchors = [] } = input
  check(isMinute(start) && isMinute(end) && start < end, 'Invalid work hours')
  check(isMinute(gap), 'Invalid gap')
  check(Array.isArray(items) && Array.isArray(anchors), 'Invalid items')
  const ids = new Set()
  for (const x of [...items, ...anchors]) {
    check(
      typeof x.id === 'string' && x.id && !ids.has(x.id),
      'Missing or duplicate ID',
    )
    ids.add(x.id)
    check(durationOK(x.duration), `Invalid duration: ${x.id}`)
    if (x.notBefore != null)
      check(isMinute(x.notBefore), `Invalid start preference: ${x.id}`)
    if (x.gapAfter != null) check(isMinute(x.gapAfter), `Invalid gap: ${x.id}`)
  }
  const fixed = anchors
    .map((x) => {
      check(
        isMinute(x.start) && x.start + x.duration <= 1440,
        `Invalid fixed time: ${x.id}`,
      )
      return {
        ...x,
        end: x.start + x.duration,
        fixed: true,
        kind: 'task',
        segment: 0,
        taskId: x.taskId ?? x.id,
      }
    })
    .sort((a, b) => a.start - b.start)
  for (let i = 1; i < fixed.length; i++)
    check(
      fixed[i - 1].end <= fixed[i].start,
      `Fixed conflict: ${fixed[i - 1].id} / ${fixed[i].id}`,
    )
  return fixed
}
/** Fixed events remain visible even outside work hours. Flexible work never does.
 * gap applies between flexible items; fixed events interrupt work without a mandatory buffer.
 * A task can span several segments with the same ID; a break is non-splittable.
 * Overflow is returned explicitly, not silently discarded. */
export function planDay(input) {
  const fixed = validate(input)
  const { start, end, gap = 0, items = [] } = input
  const segments = [...fixed],
    overflow = []
  const busy = fixed.filter((x) => x.start < end && x.end > start)
  let cursor = start,
    prev = null
  for (const item of items) {
    if (item.completed) continue
    const kind = item.kind ?? 'task'
    const minStart = Math.max(start, item.notBefore ?? start)
    cursor = Math.max(
      cursor +
        (prev && prev.kind !== 'break' && kind !== 'break'
          ? (prev.gapAfter ?? gap)
          : 0),
      minStart,
    )
    let remaining = item.duration,
      part = 0
    while (remaining > 0 && cursor < end) {
      const blocking = busy.find((a) => a.start <= cursor && a.end > cursor)
      if (blocking) {
        cursor = blocking.end
        continue
      }
      const next = busy.find((a) => a.start > cursor)
      const freeEnd = Math.min(end, next?.start ?? end)
      const room = freeEnd - cursor
      if ((kind === 'break' || item.splittable === false) && room < remaining) {
        cursor = next?.end ?? end
        continue
      }
      const used = Math.min(remaining, room)
      if (used <= 0) break
      segments.push({
        ...item,
        taskId: item.taskId ?? item.id,
        kind,
        fixed: false,
        segment: part++,
        start: cursor,
        end: cursor + used,
        duration: used,
      })
      remaining -= used
      cursor += used
    }
    if (remaining)
      overflow.push({
        id: item.id,
        taskId: item.taskId ?? item.id,
        remaining,
        requested: item.duration,
      })
    prev = { ...item, kind }
  }
  segments.sort((a, b) => a.start - b.start || a.end - b.end)
  return {
    segments,
    overflow,
    workMinutes: end - start,
    scheduledMinutes: segments
      .filter((x) => !x.fixed && x.kind !== 'break')
      .reduce((n, x) => n + x.duration, 0),
  }
}
/** Move/resize by editing source items, never editing generated segments. */
export function editItem(input, id, patch) {
  check(
    input.items.some((x) => x.id === id),
    `Unknown flexible item: ${id}`,
  )
  const allowed = [
    'duration',
    'notBefore',
    'gapAfter',
    'completed',
    'splittable',
  ]
  check(
    Object.keys(patch).every((k) => allowed.includes(k)),
    'Unsupported patch',
  )
  const result = {
    ...input,
    items: input.items.map((x) => (x.id === id ? { ...x, ...patch } : x)),
  }
  planDay(result)
  return result
}
export function extendItem(input, id, minutes = 15) {
  check(durationOK(minutes), 'Invalid extension')
  const item = input.items.find((x) => x.id === id)
  check(item, 'Unknown flexible item')
  return editItem(input, id, { duration: item.duration + minutes })
}
export function reorderItem(input, id, index) {
  const items = [...input.items],
    old = items.findIndex((x) => x.id === id)
  check(
    old >= 0 && Number.isInteger(index) && index >= 0 && index < items.length,
    'Invalid reorder',
  )
  const [item] = items.splice(old, 1)
  items.splice(index, 0, item)
  const result = { ...input, items }
  planDay(result)
  return result
}
export function addBreakAfter(input, id, breakId, duration = 15) {
  const index = input.items.findIndex((x) => x.id === id)
  check(index >= 0, 'Unknown item')
  const items = [...input.items]
  items.splice(index + 1, 0, {
    id: breakId,
    title: 'Break',
    kind: 'break',
    duration,
  })
  const result = { ...input, items }
  planDay(result)
  return result
}
/** Reflow future work after completion. Keep history outside this pure future plan.
 * The next flexible task may begin immediately, without the default gap. */
export function completeEarly(input, id, now) {
  check(isMinute(now), 'Invalid completion time')
  const index = input.items.findIndex((x) => x.id === id)
  check(index >= 0, 'Unknown item')
  const result = {
    ...input,
    start: Math.max(input.start, Math.min(now, input.end - 1)),
    items: input.items.slice(index + 1).map((x) => ({ ...x })),
  }
  if (now >= input.end)
    return {
      ...result,
      items: input.items
        .slice(index + 1)
        .map((x) => ({ ...x, notBefore: input.end })),
    }
  planDay(result)
  return result
}
/** Explicit fixed-event edit; all other operations leave anchors unchanged. */
export function editAnchor(input, id, patch) {
  check(
    input.anchors?.some((x) => x.id === id),
    'Unknown fixed event',
  )
  check(
    Object.keys(patch).every((k) => ['start', 'duration'].includes(k)),
    'Unsupported fixed edit',
  )
  const result = {
    ...input,
    anchors: input.anchors.map((x) => (x.id === id ? { ...x, ...patch } : x)),
  }
  planDay(result)
  return result
}
/** Weekday recurrence, with stable occurrence ID; date is local YYYY-MM-DD.
 * Weekday 0=Sunday ... 6=Saturday. Recurrence series is never mutated. */
export function recurringForDate(rules, date) {
  check(/^\d{4}-\d{2}-\d{2}$/.test(date), 'Invalid date')
  const d = new Date(date + 'T00:00:00Z')
  check(
    Number.isFinite(+d) && d.toISOString().slice(0, 10) === date,
    'Invalid date',
  )
  const anchors = [],
    items = []
  for (const rule of rules) {
    if (
      !rule.weekdays?.includes(d.getUTCDay()) ||
      (rule.from && date < rule.from) ||
      (rule.until && date > rule.until)
    )
      continue
    const x = {
      id: `${rule.id}@${date}`,
      taskId: rule.id,
      title: rule.title,
      duration: rule.duration,
      recurring: true,
      thumbnail: rule.thumbnail,
    }
    if (rule.timeSensitive) anchors.push({ ...x, start: rule.start })
    else items.push({ ...x, notBefore: rule.start })
  }
  items.sort((a, b) => a.notBefore - b.notBefore)
  return { anchors, items }
}
