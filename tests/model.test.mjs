import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import {
  fresh,
  day,
  append,
  schedule,
  move,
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
  move(s, 'pin', 915)
  assert.deepEqual(times(s), [
    [870, 915],
    [915, 975],
    [975, 990],
  ])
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
  assert.equal(arrange(s), 1)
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
      run('move', JSON.stringify({ id: saved.id, at: '11:00' }), '--apply')
        .today[0].end,
      '13:00',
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
