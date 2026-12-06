import store from './store.cjs'
import { readFileSync } from 'node:fs'
import {
  uid,
  day,
  schedule,
  append,
  validateState,
  move,
  fresh,
  finish,
  tomorrow,
  arrange,
} from './model.mjs'
import { toMinute, formatMinute } from './scheduler.mjs'
const [cmd, raw, flag] = process.argv.slice(2)
const n = store.read() || fresh(),
  rev = n.revision
const render = () =>
  schedule(n).segments.map((x) => ({
    id: x.id,
    title: n.tasks.find((t) => t.id === x.id)?.title || 'Break',
    start: formatMinute(x.start),
    end: formatMinute(x.end),
    fixed: x.fixed,
  }))
if (cmd === 'list') {
  console.log(
    JSON.stringify(
      {
        today: render(),
        tasks: n.tasks.map(
          ({ id, title, duration, priority, days, at, fixed, done }) => ({
            id,
            title,
            duration,
            priority,
            days,
            at,
            fixed,
            done,
          }),
        ),
      },
      null,
      2,
    ),
  )
} else {
  const q = JSON.parse(raw === '-' ? readFileSync(0, 'utf8') : raw || '{}')
  const d = day(n)
  let t = n.tasks.find((t) => t.id === q.id)
  if (cmd === 'add') {
    if (
      q.days &&
      (!Array.isArray(q.days) ||
        !q.days.every((x) => Number.isInteger(x) && x >= 0 && x <= 6) ||
        !q.at)
    )
      throw Error('Specify weekdays 0–6 and HH:MM')
    if (q.fixed && !q.days) throw Error('Fixed tasks require days')
    if (![0, 1, 2].includes(q.priority ?? 1))
      throw Error('Priority must be 0, 1 or 2')
    t = {
      id: uid(),
      title: q.title,
      duration: q.duration ?? 30,
      priority: q.priority ?? 1,
      days: q.days,
      at: q.at ? toMinute(q.at) : undefined,
      fixed: !!q.fixed,
      project: q.project || 'Personal',
      icon: q.icon || 'cube',
    }
    n.tasks.push(t)
    if (!q.days && (q.today || q.at)) append(n, t.id, t.at)
  } else if (cmd === 'arrange') arrange(n)
  else if (!t) throw Error('Unknown cube ID')
  else if (cmd === 'complete') finish(n, t.id)
  else if (cmd === 'tomorrow') tomorrow(n, t.id)
  else if (cmd === 'move') {
    if (!d.items.some((x) => x.id === t.id)) append(n, t.id)
    move(n, t.id, toMinute(q.at))
  } else if (cmd === 'resize') {
    const item = d.items.find((x) => x.id === t.id)
    if (!item) throw Error('Schedule this cube first')
    if (item.fixed) throw Error('Edit the locked repeat in the app.')
    item.duration = q.duration
  } else if (cmd !== 'thumbnail')
    throw Error(
      'Use list, add, move, resize, tomorrow, complete, thumbnail or arrange',
    )
  if (q.image) {
    const bytes = readFileSync(q.image)
    if (
      bytes.length > 300000 ||
      bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a'
    )
      throw Error('Choose a PNG up to 300 KB')
    t.image = 'data:image/png;base64,' + bytes.toString('base64')
  }
  validateState(n)
  n.revision++
  const applied = flag === '--apply'
  if (applied && !store.save(n, rev))
    throw Error('Schedule changed. Read it again.')
  console.log(JSON.stringify({ applied, id: t?.id, today: render() }, null, 2))
}
