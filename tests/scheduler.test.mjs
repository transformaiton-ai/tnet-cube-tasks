import test from 'node:test'
import assert from 'node:assert/strict'
import {
  planDay,
  extendItem,
  editItem,
  editAnchor,
  reorderItem,
  addBreakAfter,
  completeEarly,
  recurringForDate,
  toMinute,
  formatMinute,
  snapMinute,
} from '../app/scheduler.mjs'
const base = { start: 540, end: 1020, gap: 10, items: [], anchors: [] }
const task = (id, duration, more = {}) => ({ id, duration, ...more })
const times = (p, id) =>
  p.segments.filter((x) => x.id === id).map((x) => [x.start, x.end])
test('15 minute UI snapping; exact 10 minute gaps', () => {
  assert.equal(snapMinute(552), 555)
  assert.equal(toMinute('09:10'), 550)
  assert.equal(formatMinute(550), '09:10')
  assert.deepEqual(
    times(planDay({ ...base, items: [task('a', 30), task('b', 30)] }), 'b'),
    [[580, 610]],
  )
})
test('fixed 3–4pm splits 2:30 task into two 30-minute segments', () => {
  const p = planDay({
    ...base,
    anchors: [{ id: 'school', start: 900, duration: 60 }],
    items: [task('work', 60, { notBefore: 870 })],
  })
  assert.deepEqual(times(p, 'work'), [
    [870, 900],
    [960, 990],
  ])
  assert.deepEqual(times(p, 'school'), [[900, 960]])
})
test('repeated +15 extends and pushes downstream', () => {
  let x = { ...base, items: [task('a', 30), task('b', 30), task('c', 30)] }
  x = extendItem(extendItem(x, 'a'), 'a')
  assert.deepEqual(times(planDay(x), 'b'), [[610, 640]])
  assert.deepEqual(times(planDay(x), 'c'), [[650, 680]])
})
test('dragging to future pushes later tasks', () => {
  const x = editItem({ ...base, items: [task('a', 30), task('b', 30)] }, 'a', {
    notBefore: 600,
  })
  assert.deepEqual(times(planDay(x), 'b'), [[640, 670]])
})
test('anchor is never moved by extension', () => {
  const x = extendItem(
    {
      ...base,
      items: [task('a', 30, { notBefore: 870 })],
      anchors: [{ id: 'fixed', start: 900, duration: 60 }],
    },
    'a',
  )
  assert.deepEqual(times(planDay(x), 'fixed'), [[900, 960]])
  assert.deepEqual(times(planDay(x), 'a'), [
    [870, 900],
    [960, 975],
  ])
})
test('manual fixed event edit permitted; overlapping fixed edit rejected', () => {
  const x = {
    ...base,
    anchors: [
      { id: 'a', start: 600, duration: 30 },
      { id: 'b', start: 660, duration: 30 },
    ],
  }
  assert.deepEqual(times(planDay(editAnchor(x, 'a', { start: 615 })), 'a'), [
    [615, 645],
  ])
  assert.throws(() => editAnchor(x, 'a', { duration: 90 }), /Fixed conflict/)
})
test('overflow preserves remaining minutes', () => {
  const p = planDay({
    ...base,
    end: 600,
    items: [task('a', 90), task('b', 30)],
  })
  assert.deepEqual(
    p.overflow.map((x) => [x.id, x.remaining]),
    [
      ['a', 30],
      ['b', 30],
    ],
  )
})
test('break can be resized and does not double-count default gap', () => {
  let x = addBreakAfter(
    { ...base, items: [task('a', 30), task('b', 30)] },
    'a',
    'break',
  )
  x = editItem(x, 'break', { duration: 30 })
  assert.deepEqual(times(planDay(x), 'break'), [[570, 600]])
  assert.deepEqual(times(planDay(x), 'b'), [[600, 630]])
})
test('break never splits across fixed event', () => {
  const p = planDay({
    ...base,
    items: [task('break', 30, { kind: 'break', notBefore: 580 })],
    anchors: [{ id: 'fixed', start: 600, duration: 30 }],
  })
  assert.deepEqual(times(p, 'break'), [[630, 660]])
})
test('complete early starts next immediately', () => {
  const x = completeEarly(
    { ...base, items: [task('a', 60), task('b', 30), task('c', 30)] },
    'a',
    557,
  )
  assert.deepEqual(times(planDay(x), 'b'), [[557, 587]])
  assert.deepEqual(times(planDay(x), 'c'), [[597, 627]])
})
test('completion during anchor starts next after anchor', () => {
  const x = completeEarly(
    {
      ...base,
      items: [task('a', 60), task('b', 30)],
      anchors: [{ id: 'fixed', start: 550, duration: 30 }],
    },
    'a',
    560,
  )
  assert.deepEqual(times(planDay(x), 'b'), [[580, 610]])
})
test('reordering swaps sequence', () => {
  const x = reorderItem(
    { ...base, items: [task('a', 30), task('b', 30)] },
    'b',
    0,
  )
  assert.deepEqual(times(planDay(x), 'b'), [[540, 570]])
})
test('weekday recurrence is fixed or flexible and has stable IDs', () => {
  const rules = [
    {
      id: 'school',
      weekdays: [1, 4],
      start: 900,
      duration: 60,
      timeSensitive: true,
    },
    { id: 'post', weekdays: [1, 2, 3, 4, 5], start: 600, duration: 15 },
  ]
  const r = recurringForDate(rules, '2026-12-07')
  assert.equal(r.anchors[0].id, 'school@2026-12-07')
  assert.equal(r.items[0].notBefore, 600)
  assert.equal(recurringForDate(rules, '2026-12-08').anchors.length, 0)
})
test('fixed events outside work hours remain visible, flexible tasks stay inside', () => {
  const p = planDay({
    ...base,
    anchors: [{ id: 'early', start: 500, duration: 20 }],
    items: [task('a', 30)],
  })
  assert.deepEqual(times(p, 'early'), [[500, 520]])
  assert.deepEqual(times(p, 'a'), [[540, 570]])
})
test('fixed conflicts and invalid durations rejected', () => {
  assert.throws(
    () =>
      planDay({
        ...base,
        anchors: [
          { id: 'a', start: 600, duration: 60 },
          { id: 'b', start: 630, duration: 60 },
        ],
      }),
    /Fixed conflict/,
  )
  assert.throws(
    () => planDay({ ...base, items: [task('a', 0)] }),
    /Invalid duration/,
  )
})
test('generated schedules preserve non-overlap and total requested work', () => {
  for (let i = 0; i < 50; i++) {
    const items = Array.from({ length: 6 }, (_, j) =>
      task('t' + j, 15 + ((i * 13 + j * 17) % 100)),
    )
    const p = planDay({
      ...base,
      items,
      anchors: [
        { id: 'x', start: 720, duration: 60 },
        { id: 'y', start: 900, duration: 30 },
      ],
    })
    for (let j = 1; j < p.segments.length; j++)
      assert.ok(p.segments[j - 1].end <= p.segments[j].start)
    for (const x of items) {
      const scheduled = p.segments
        .filter((s) => s.id === x.id)
        .reduce((a, s) => a + s.duration, 0)
      assert.equal(
        scheduled + (p.overflow.find((o) => o.id === x.id)?.remaining ?? 0),
        x.duration,
      )
    }
  }
})
