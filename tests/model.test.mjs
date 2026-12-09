import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import {
  fresh,
  day,
  append as addRaw,
  schedule,
  move as moveRaw,
  finish,
  arrange,
  tomorrow,
  validateState,
  dateKey,
  pool,
} from '../app/model.mjs'
const make = () => ({
  ...fresh(),
  tasks: ['a', 'b', 'c'].map((id) => ({
    id,
    title: id,
    duration: 60,
    priority: 1,
  })),
})
const series = {
  id: 'pin',
  days: [0, 1, 2, 3, 4, 5, 6],
  at: 900,
  fixed: true,
  duration: 60,
  title: 'Pickup',
}
const times = (s) => schedule(s).segments.map((x) => [x.start, x.end])
test('Protected pickup interrupts one logical cube without losing work', () => {
  const s = make()
  s.tasks.push(series)
  append(s, 'a', 870)
  assert.deepEqual(times(s), [
    [870, 900],
    [900, 960],
    [960, 990],
  ])
  assert.throws(() => move(s, 'pin', 915), /Locked/)
  assert.equal(schedule(s, dateKey(1)).segments[0].start, 900)
})
test('10 minute gaps are exact even after a 15 minute adjustment', () => {
  const s = make()
  s.gap = 10
  append(s, 'a')
  append(s, 'b')
  move(s, 'a', 495)
  assert.deepEqual(times(s), [
    [495, 555],
    [565, 625],
  ])
  finish(s, 'a', 523)
  assert.deepEqual(times(s), [[523, 583]])
})
test('Tomorrow preserves time unless a repeat occupies it', () => {
  const s = make()
  s.tasks.push(series)
  s.gap = 10
  append(s, 'a', 870)
  assert.equal(tomorrow(s, 'a'), 970)
  assert.equal(pool(s).length, 2)
})
test('Overlapping fixed rules and overflow cannot commit', () => {
  const s = make()
  s.tasks.push(series, { ...series, id: 'conflict' })
  assert.throws(() => validateState(s))
  const n = make()
  append(n, 'a', 1070)
  assert.throws(() => validateState(n))
})
test('Auto arrange respects capacity and preference', () => {
  const s = make()
  s.end = 550
  s.tasks[2].priority = 2
  s.mix = [100, 0, 0, 0]
  append(s, 'c')
  assert.equal(arrange(s, 480), 1)
  assert.equal(day(s).items[0].id, 'c')
})
test('Swap and move preserve all work', () => {
  const s = make()
  append(s, 'a')
  append(s, 'b')
  move(s, 'b', 480, 'a')
  assert.equal(day(s).items[0].id, 'b')
  move(s, 'b', 510)
  assert.deepEqual(times(s), [
    [510, 570],
    [570, 630],
  ])
})
test('Agent can preview, save and adjust a repeat through the shared store', () => {
  const home = mkdtempSync(join(tmpdir(), 'cube-'))
  try {
    const run = (...args) =>
      JSON.parse(
        execFileSync(process.execPath, ['app/cli.mjs', ...args], {
          env: { ...process.env, HOME: home, USERPROFILE: home },
        }),
      )
    const data = JSON.stringify({
      title: 'Post',
      duration: 120,
      days: series.days,
      at: '10:00',
    })
    assert.equal(run('add', data).applied, false)
    assert.equal(run('list').tasks.length, 0)
    const saved = run('add', data, '--apply')
    assert.equal(run('list').today[0].end, '12:00')
    assert.equal(
      run('resize', JSON.stringify({ id: saved.id, duration: 90 }), '--apply')
        .today[0].end,
      '11:30',
    )
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})
test('Start now pushes current work forward without changing a locked event', async () => {
  const { startNow } = await import('../app/model.mjs')
  const s = make()
  s.tasks.push(series)
  append(s, 'a')
  append(s, 'b')
  startNow(s, 'b', 493)
  assert.deepEqual(times(s), [
    [493, 553],
    [553, 613],
    [900, 960],
  ])
  assert.throws(() => startNow(s, 'a', 910))
})
test('Completing a fixed appointment early resumes only the surviving portion', () => {
  const s = make()
  s.tasks.push(series)
  append(s, 'a', 870)
  finish(s, 'pin', 930)
  assert.deepEqual(times(s), [[930, 960]])
})

function append(s, id, at) {
  return addRaw(s, id, at, 480)
}
function move(s, id, at, swap) {
  return moveRaw(s, id, at, swap, 480)
}

test('At 5 PM only Today is arranged, and manual past drops are allowed', () => {
  const s = make()
  append(s, 'a')
  arrange(s, 1020)
  assert.deepEqual(times(s), [[1020, 1080]])
  assert.equal(pool(s).length, 2)
  moveRaw(s, 'a', 480, null, 1020)
  assert.deepEqual(times(s), [[480, 540]])
  const clean = make()
  addRaw(clean, 'b', undefined, 1020)
  assert.deepEqual(times(clean), [[1020, 1080]])
})
test('An unfinished cube from yesterday returns to the bucket', () => {
  const s = make()
  s.days[dateKey(-1)] = {
    items: [{ id: 'a', duration: 60 }],
    done: [],
    skip: [],
  }
  assert.equal(pool(s).length, 3)
})
