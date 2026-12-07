import test from 'node:test'
import assert from 'node:assert/strict'
import {
  fresh,
  day,
  dateKey,
  checksOf,
  saveSteps,
  deleteProject,
  projectNames,
  cubeWidth,
  durationPresets,
} from '../app/model.mjs'
const rows = [
  { text: 'Outline', checked: true },
  { text: 'Publish', checked: false },
]
function sample() {
  const s = fresh(),
    t = { id: 'a', title: 'Article', duration: 30, project: 'News' }
  s.tasks.push(t)
  day(s).items.push({ id: t.id, duration: 30, at: 615 })
  return { s, t }
}
test('the last real step completes once, empty lines do not count', () => {
  const { s, t } = sample()
  assert.equal(saveSteps(s, t, []), false)
  assert.equal(saveSteps(s, t, rows), false)
  assert.deepEqual(checksOf(t), [0])
  const all = [...rows.map((x) => ({ ...x, checked: true })), { text: '  ' }]
  assert.equal(saveSteps(s, t, all), true)
  assert.equal(saveSteps(s, t, all), false)
  assert.deepEqual(day(s).done, ['a'])
  assert.equal(day(s).items.length, 0)
  assert.equal(t.done, dateKey())
})
test('repeating checklists reset on the next occurrence', () => {
  const { s, t } = sample()
  Object.assign(t, {
    days: [0, 1, 2, 3, 4, 5, 6],
    at: 615,
    checkedDay: dateKey(-1),
    checked: [0],
  })
  assert.deepEqual(checksOf(t), [])
  assert(saveSteps(s, t, [rows[0]]))
  assert.equal(t.done, undefined)
  assert.equal(day(s, dateKey(1)).items[0].id, t.id)
  assert.equal(day(s).items.length, 0)
})
test('finishing a task in the bucket clears a future reservation', () => {
  const { s, t } = sample()
  day(s, dateKey(1)).items = day(s).items.splice(0)
  assert(saveSteps(s, t, [rows[0]]))
  assert.equal(day(s, dateKey(1)).items.length, 0)
})
test('keep tasks when removing a project, with Personal always available', () => {
  const { s, t } = sample()
  deleteProject(s, 'News', false)
  assert.equal(t.project, 'Personal')
  assert.deepEqual(projectNames(s), ['Personal'])
  assert.equal(day(s).items.length, 1)
  assert.throws(() => deleteProject(s, 'Personal', true))
})
test('delete only the selected project and its task references', () => {
  const { s } = sample()
  s.tasks.push({ id: 'b', project: 'Other' })
  day(s, dateKey(1)).skip.push('a', 'b')
  day(s, dateKey(-1)).done.push('a', 'b')
  deleteProject(s, 'News', true)
  assert.deepEqual(
    s.tasks.map((t) => t.id),
    ['b'],
  )
  assert.deepEqual(day(s, dateKey(1)).skip, ['b'])
  assert.deepEqual(day(s, dateKey(-1)).done, ['b'])
  assert.deepEqual(day(s).items, [])
})
test('duration drives width, including in-between and legacy durations', () => {
  const sizes = [142, 164, 180, 205, 250]
  assert.deepEqual(
    durationPresets.map((m) => cubeWidth(m, sizes)),
    sizes,
  )
  assert.equal(cubeWidth(45, sizes), 172)
  assert(cubeWidth(480, sizes) > 250)
})
