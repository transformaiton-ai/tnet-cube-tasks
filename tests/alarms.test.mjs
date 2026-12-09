import test from 'node:test'
import assert from 'node:assert/strict'
import {
  alarmEvents,
  fresh,
  day,
  dateKey,
  queueToday,
  schedule,
  move,
  unschedule,
  arrange,
  saveSteps,
  stepsOf,
  startNow,
} from '../app/model.mjs'
const tasks = [
  { id: 'a', title: 'A', duration: 30 },
  { id: 'b', title: 'B', duration: 30 },
]
const blocks = [
  { id: 'a', start: 540, end: 570 },
  { id: 'b', start: 570, end: 600 },
]
const events = (at, list = tasks, segments = blocks) =>
  alarmEvents(segments, list, at - 1, at).map((e) => e.type)
test('default chimes, ten countdown ticks and a single ending at a shared boundary', () => {
  assert.equal(fresh().alerts, true)
  assert.deepEqual(events(540 * 60), ['start'])
  for (let i = 10; i > 0; i--) assert.deepEqual(events(570 * 60 - i), ['count'])
  assert.deepEqual(events(570 * 60), ['end'])
  assert.deepEqual(events(600 * 60), ['end'])
  assert.deepEqual(events(570 * 60 + 1), [])
  assert.deepEqual(
    alarmEvents(blocks, tasks, 570 * 60 - 1, 570 * 60 + 1).map((e) => e.type),
    ['end'],
  )
})
test('muting A silences its countdown and leaves B’s start enabled', () => {
  const muted = [{ ...tasks[0], sound: false }, tasks[1]]
  assert.deepEqual(events(540 * 60, muted), [])
  assert.deepEqual(events(570 * 60 - 7, muted), [])
  assert.deepEqual(events(570 * 60, muted), ['start'])
  assert.deepEqual(
    events(
      570 * 60,
      tasks.map((t) => ({ ...t, sound: false })),
    ),
    [],
  )
  assert.deepEqual(
    events(540 * 60, tasks, [{ ...blocks[0], kind: 'break' }]),
    [],
  )
})
test('a gap separates end and start notifications', () => {
  const separated = [blocks[0], { ...blocks[1], start: 580 }]
  assert.deepEqual(events(570 * 60, tasks, separated), ['end'])
  assert.deepEqual(events(580 * 60, tasks, separated), ['start'])
})
test('newlines stay inside their step, old line-based checklists still load', () => {
  const s = fresh(),
    t = { ...tasks[0], notes: 'Legacy one\nLegacy two' }
  assert.deepEqual(stepsOf(t), ['Legacy one', 'Legacy two'])
  saveSteps(s, t, [
    { text: 'Line 1\n\nLine 2', checked: false },
    { text: 'Next step', checked: true },
  ])
  assert.deepEqual(stepsOf(JSON.parse(JSON.stringify(t))), [
    'Line 1\n\nLine 2',
    'Next step',
  ])
  assert.deepEqual(t.checked, [1])
})
test('manual placement, return to tray, then automatic scheduling', () => {
  const s = { ...fresh(), tasks }
  queueToday(s, 'a')
  queueToday(s, 'b')
  assert.deepEqual(schedule(s).segments, [])
  move(s, 'a', 540)
  assert.deepEqual(
    schedule(s).segments.map((x) => x.start),
    [540],
  )
  assert.equal(day(s).items.filter((x) => x.pending).length, 1)
  unschedule(s, 'a')
  assert.deepEqual(schedule(s).segments, [])
  arrange(s, 901)
  assert.deepEqual(
    schedule(s).segments.map((x) => x.start),
    [901, 931],
  )
  assert.equal(day(s).items.filter((x) => x.pending).length, 0)
})
test('an unscheduled flexible repeat can be auto-arranged without moving its series', () => {
  const s = {
    ...fresh(),
    tasks: [{ ...tasks[0], days: [0, 1, 2, 3, 4, 5, 6], at: 540 }],
  }
  unschedule(s, 'a')
  assert.equal(schedule(s).segments.length, 0)
  arrange(s, 620)
  assert.equal(schedule(s).segments[0].start, 620)
  assert.equal(schedule(s, dateKey(1)).segments[0].start, 540)
})
test('Move to Now schedules a waiting cube once', () => {
  const s = { ...fresh(), tasks }
  queueToday(s, 'a')
  startNow(s, 'a', 610)
  assert.deepEqual(
    schedule(s).segments.map((x) => x.start),
    [610],
  )
})
