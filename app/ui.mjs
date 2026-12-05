import {
  uid,
  dateKey,
  minute,
  fresh,
  day,
  schedule,
  pool,
  validateState,
  startNow,
  append,
  move,
  finish,
  tomorrow,
  arrange,
  demo,
} from './model.mjs'
import { toMinute, formatMinute, snapMinute } from './scheduler.mjs'
const $ = (q) => document.querySelector(q),
  main = $('#main'),
  modal = $('#modal'),
  key = 'tnet-cube-tasks.1'
const esc = (v) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const paths = {
  cube: 'M12 2 22 7.5v10L12 23 2 17.5v-10z M2 7.5 12 13l10-5.5 M12 13v10 M7 5l10 5.5',
  calendar: 'M3 5h18v16H3z M3 10h18 M7 3v4 M17 3v4 M7 14h2 M13 14h3 M7 17h2',
  settings:
    'M3 6h6m4 0h8M3 12h11m4 0h3M3 18h3m4 0h11 M9 4h4v4H9z M14 10h4v4h-4z M6 16h4v4H6z',
  undo: 'M9 4 3 10l6 6 M3 10h11a7 7 0 0 1 7 7v2',
  pen: 'M4 16 16 4l4 4L8 20l-5 1z M13 7l4 4 M14 21h7',
  mail: 'M2 5h20v14H2z M2 5l10 8L22 5',
  video: 'M2 6h13v12H2z M15 10l7-4v12l-7-4z',
  phone: 'M4 3h5l1 5-3 2q2 5 7 7l2-3 5 1v5Q5 23 3 4z',
  doc: 'M5 2h10l4 4v16H5z M9 11h6 M9 15h6',
  people:
    'M3 20q0-7 7-7t7 7 M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 4q6 3 0 6 M18 14q4 1 4 6',
  pin: 'M12 22Q4 13 4 10a8 8 0 1 1 16 0q0 3-8 12z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  lock: 'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
  repeat: 'M3 11V8q0-3 3-3h14l-3-3 M20 5l-3 3 M21 13v3q0 3-3 3H4l3 3 M4 19l3-3',
  grip: 'M9 5v1m6-1v1M9 11v1m6-1v1M9 17v1m6-1v1',
  magic: 'M12 2q0 10 10 10-10 0-10 10 0-10-10-10 10 0 10-10 M19 2v4m-2-2h4',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 6v6l4 2',
  in: 'M5 9v11 M5 4v1 M10 9v11 M10 14c0-6 9-7 9-1v7',
}
const icon = (n) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' +
  (n === 'grip' ? 3 : 1.8) +
  '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  (paths[n] || paths.cube) +
  '"/></svg>'
const fmt = (m) =>
  (Math.floor(m / 60) % 12 || 12) +
  ':' +
  String(m % 60).padStart(2, '0') +
  (m % 1440 < 720 ? ' AM' : ' PM')
const dur = (m) =>
  [m >= 60 ? Math.floor(m / 60) + 'h' : '', m % 60 ? (m % 60) + 'm' : '']
    .filter(Boolean)
    .join(' ') || '0m'
const btn = (a, label, c = '', id = '') =>
  '<button type="button" class="' +
  c +
  '" data-act="' +
  a +
  '" data-id="' +
  id +
  '">' +
  label +
  '</button>'
const get = (s, id) =>
  s.tasks.find((t) => t.id === id) || { title: 'Break', icon: 'clock' }
const img = (t) =>
  t.image
    ? '<img class="thumb" alt="" src="' + esc(t.image) + '">'
    : icon(t.icon)
const read = () =>
  window.desktop
    ? window.desktop.read()
    : JSON.parse(localStorage.getItem(key) || 'null')
let s = read() || demo(),
  selected,
  board = false,
  list = false,
  sort = 'priority',
  project = '',
  zoom = 1,
  history = [],
  drag,
  toastTimer,
  shownDay = dateKey(),
  audio,
  lastSec,
  alerted = new Set()
const segs = () => schedule(s).segments,
  active = () => segs().find((x) => x.start <= minute() && x.end > minute())
selected = active()?.id || segs()[0]?.id
function toast(msg) {
  const el = $('#toast')
  el.hidden = false
  el.textContent = msg
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (el.hidden = true), 3800)
}
function commit(fn, msg, undo = false) {
  const n = structuredClone(s)
  try {
    const result = fn(n)
    validateState(n)
    if (!window.desktop && (read()?.revision ?? 0) !== s.revision)
      throw Error('Plan changed in another window. Retry your edit.')
    n.revision = s.revision + 1
    if (window.desktop) {
      if (!window.desktop.save(n, s.revision))
        throw Error('Plan changed elsewhere. Reopen your edit.')
    } else localStorage.setItem(key, JSON.stringify(n))
    if (!undo) {
      history.push(s)
      if (history.length > 25) history.shift()
    }
    s = n
    render()
    if (msg || typeof result === 'string') toast(msg || result)
    return true
  } catch (e) {
    if (modal.open) $('#error').textContent = e.message
    else toast(e.message)
    return false
  }
}
function cube(t, mode = 'add') {
  const x = day(s).items.find((x) => x.id === t.id),
    m = x?.duration || t.duration
  return (
    '<div tabindex="0" role="group" class="cube p' +
    t.priority +
    (t.days ? ' repeat' : '') +
    '" style="--h:' +
    Math.round((112 + Math.min(m, 180) * 0.32) * (board ? zoom : 1)) +
    'px" data-cube="' +
    t.id +
    '" title="' +
    esc(t.title) +
    ' · ' +
    dur(m) +
    '"><div class="between"><span class="row">' +
    (t.image
      ? '<span class="symbol" style="width:23px;height:23px">' +
        img(t) +
        '</span>'
      : icon(t.icon)) +
    dur(m) +
    '</span>' +
    icon('grip') +
    '</div><b>' +
    esc(t.title) +
    '</b>' +
    (board
      ? '<small class="ell">' +
        esc(t.project || 'Personal') +
        (t.due ? ' · ' + esc(t.due) : '') +
        '</small>'
      : '') +
    '<div class="between">' +
    btn(
      mode,
      { add: 'Today →', remove: '← Return', edit: 'Edit', restore: 'Restore' }[
        mode
      ],
      '',
      t.id,
    ) +
    (mode !== 'restore' && mode !== 'edit' ? btn('done', '✓', '', t.id) : '') +
    '</div></div>'
  )
}
function timeline(n = s, preview) {
  const p = schedule(n).segments
  let html = ''
  for (let m = n.start; m <= n.end; m += 60)
    html +=
      '<div class="hour" style="top:' +
      (m - n.start) * 2 +
      'px"><span>' +
      fmt(m) +
      '</span></div>'
  for (const x of p) {
    const t = get(n, x.id),
      parts = p.filter((y) => y.id === x.id),
      short = x.duration < 24
    html +=
      '<div tabindex="0" role="button" aria-label="' +
      esc(t.title) +
      ' ' +
      fmt(x.start) +
      ' to ' +
      fmt(x.end) +
      '" data-block="' +
      x.id +
      '" data-start="' +
      x.start +
      '" class="block p' +
      t.priority +
      (x.repeat ? ' repeat' : '') +
      (x.kind === 'break' ? ' break' : '') +
      (short ? ' compact' : '') +
      (x.id === selected ? ' selected' : '') +
      (x.id === preview ? ' preview' : '') +
      (x.start <= minute() && minute() < x.end ? ' live' : '') +
      '" style="top:' +
      ((x.start - n.start) * 2 + 1) +
      'px;height:' +
      Math.max(2, x.duration * 2 - 2) +
      'px" title="' +
      esc(t.title) +
      ' · ' +
      fmt(x.start) +
      ' – ' +
      fmt(x.end) +
      '">' +
      icon('grip') +
      '<span class="symbol">' +
      img(t) +
      '</span><div style="min-width:0"><b class="ell">' +
      esc(t.title) +
      (parts.length > 1 ? ' · ' + (x.segment + 1) + '/' + parts.length : '') +
      '</b>' +
      (x.repeat
        ? '<small>' +
          icon(x.fixed ? 'lock' : 'repeat') +
          (x.fixed ? ' Time sensitive' : ' Repeats') +
          '</small>'
        : '') +
      '</div><div class="meta">' +
      dur(x.duration) +
      '<small class="ell">' +
      fmt(x.start) +
      ' – ' +
      fmt(x.end) +
      '</small></div>' +
      (x.kind === 'break' ? '<div class="resize upper"></div>' : '') +
      (parts.at(-1) === x
        ? '<div title="Drag to resize" class="resize"></div>'
        : '') +
      '</div>'
  }
  return html + '<div id="now" hidden><span></span></div>'
}
function checklist(t) {
  return (t.notes || '')
    .split('\n')
    .filter(Boolean)
    .map(
      (v, i) =>
        '<label class="row"><input type="checkbox" data-check="' +
        t.id +
        '" value="' +
        i +
        '" ' +
        (t.checked?.includes(i) ? 'checked' : '') +
        '>' +
        esc(v) +
        '</label>',
    )
    .join('')
}
function details(n = s, id = selected) {
  const p = schedule(n).segments.filter((x) => x.id === id),
    x = day(n).items.find((x) => x.id === id),
    t = get(n, id)
  if (!p.length)
    return '<h2>Cube details</h2><p class="muted">Select a block to change its time, add a break or move it to tomorrow.</p>'
  return (
    '<div class="between"><span class="label">' +
    (x.fixed
      ? 'Time sensitive'
      : x.repeat
        ? 'Recurring cube'
        : x.kind
          ? 'Break'
          : 'Selected cube') +
    '</span>' +
    (!x.kind ? btn('edit', 'Edit', 'tiny', id) : '') +
    '</div><h3>' +
    esc(t.title) +
    '</h3>' +
    checklist(t) +
    '<div class="stats"><small>Starts<b class="accent">' +
    fmt(p[0].start) +
    '</b></small><small>Ends<b class="accent">' +
    fmt(p.at(-1).end) +
    '</b></small></div>' +
    (p.length > 1
      ? '<p class="muted">' +
        p.map((y) => fmt(y.start) + ' – ' + fmt(y.end)).join('<br>') +
        '</p>'
      : '') +
    '<div class="between"><small>Duration</small><div class="row">' +
    btn('less', '−', 'tiny', id) +
    '<b>' +
    dur(x.duration) +
    '</b>' +
    btn('more', '＋', 'tiny', id) +
    '</div></div><hr>' +
    btn('time', icon('clock') + 'Set start time', '', id) +
    (!x.kind
      ? btn('start', '▷ Start now', 'on', id) +
        btn('gap', '＋ Add gap', '', id) +
        (!x.repeat ? btn('tomorrow', 'Move to tomorrow', '', id) : '') +
        btn('done', '✓ Complete', 'good', id)
      : '') +
    btn(
      'remove',
      x.kind ? 'Remove break' : x.repeat ? 'Skip today' : 'Return to cubes',
      'flat',
      id,
    )
  )
}
function render() {
  const scroll = $('#lane')?.scrollTop,
    lib = $('.library .scroll')?.scrollTop,
    side = $('aside')?.scrollTop,
    bs = $('.board')?.scrollTop
  $('#plan').className = board ? '' : 'on'
  $('#tasks').className = board ? 'on' : ''
  $('#undo').disabled = !history.length
  const d = day(s),
    p = segs(),
    free = pool(s),
    a = active(),
    total = p
      .filter((x) => x.kind !== 'break')
      .reduce((v, x) => v + x.duration, 0)
  if (board) {
    const groups = [
      [
        'Today',
        d.items.filter((x) => !x.kind).map((x) => get(s, x.id)),
        'remove',
      ],
      ['All tasks', free, 'add'],
      ['Repeating', s.tasks.filter((t) => t.days), 'edit'],
      [
        'Tomorrow',
        s.tasks.filter(
          (t) =>
            !t.days && s.days[dateKey(1)]?.items.some((x) => x.id === t.id),
        ),
        'edit',
      ],
      ['Completed', s.tasks.filter((t) => t.done), 'restore'],
    ]
    main.innerHTML =
      '<div class="between top"><h1>Tasks</h1><div class="row wrap"><select id="project" style="width:145px"><option value="">All projects</option>' +
      [...new Set(s.tasks.map((t) => t.project || 'Personal'))]
        .map(
          (v) =>
            '<option ' +
            (v === project ? 'selected' : '') +
            '>' +
            esc(v) +
            '</option>',
        )
        .join('') +
      '</select><select id="sort" style="width:130px">' +
      ['priority', 'duration', 'title', 'due']
        .map(
          (v) =>
            '<option ' +
            (sort === v ? 'selected' : '') +
            ' value="' +
            v +
            '">By ' +
            v +
            '</option>',
        )
        .join('') +
      '</select>' +
      btn('view', list ? 'Cubes' : 'List') +
      btn('zoomout', '−') +
      btn('zoomin', '＋') +
      '</div></div><section class="panel board">' +
      groups
        .map(
          ([name, items, mode], i) =>
            '<section data-zone="' +
            mode +
            '"><h2>' +
            name +
            ' <small>' +
            items.length +
            '</small></h2><div class="grid ' +
            (list ? 'list' : '') +
            '">' +
            items
              .filter((t) => !project || (t.project || 'Personal') === project)
              .sort((a, b) =>
                i === 0
                  ? 0
                  : typeof a[sort] === 'number'
                    ? b[sort] - a[sort]
                    : (a[sort] || '~').localeCompare(b[sort] || '~'),
              )
              .map((t) => cube(t, mode))
              .join('') +
            '</div></section>',
        )
        .join('') +
      '</section>'
    $('.board').scrollTop = bs || 0
    return
  }
  const title = a ? get(s, a.id).title : 'Ready to focus'
  main.innerHTML =
    '<div class="between top"><h1>Today <small>' +
    new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }) +
    '</small></h1><div class="row"><label class="row">Work hours<input id="from" type="time" value="' +
    formatMinute(s.start) +
    '"> – <input id="to" type="time" value="' +
    formatMinute(s.end % 1440) +
    '"></label><label class="row">Gap<input id="gap" style="width:64px" type="number" min="0" max="240" value="' +
    s.gap +
    '"> min</label></div><button id="clock" class="flat" data-act="now"></button></div><div class="cols"><div class="stack"><section class="panel focus"><div class="row"><div class="orbit"><img src="alo.jpg" alt="ALO"></div><div><div class="label accent">' +
    (a ? 'Time left' : 'With ALO') +
    '</div><div id="timer">00:00</div><b class="ell">' +
    esc(title) +
    '</b></div></div><div class="actions">' +
    (a
      ? btn('more', '＋15 min', 'on', a.id) +
        btn('done', '✓ Complete', 'good', a.id)
      : btn('now', 'Jump to now', 'on') + btn('new', '＋ Cube')) +
    '</div></section><section class="panel library"><div class="between"><h2>' +
    icon('cube') +
    'My cubes <span class="count">' +
    free.length +
    '</span></h2>' +
    btn('new', '＋', 'primary') +
    '</div><p class="muted">Drag a cube onto today or click Today →</p><div class="scroll"><div class="grid">' +
    free.map((t) => cube(t)).join('') +
    '</div>' +
    (!free.length ? btn('new', '＋ Create a cube', 'wide') : '') +
    '</div></section></div><section class="panel agenda"><div class="between bar"><h2>' +
    icon('calendar') +
    'Day timeline</h2><div class="row">' +
    btn('now', 'Now', 'flat') +
    btn('auto', icon('magic') + 'Auto arrange', 'on') +
    '</div></div><div id="lane"><div id="track" style="height:' +
    (s.end - s.start) * 2 +
    'px">' +
    timeline() +
    '</div></div><div class="between strip"><span>Drag to move · Grip to swap · Bottom edge to resize</span><span>15 min</span></div></section><aside class="stack"><section class="panel" id="details">' +
    details() +
    '</section><section class="panel"><div class="between"><h2>Day overview</h2><small>' +
    d.done.length +
    ' done</small></div><div class="progress"><div style="width:' +
    (total / (s.end - s.start)) * 100 +
    '%"></div></div><div class="between"><small>' +
    dur(total) +
    ' planned</small><small>' +
    dur(s.end - s.start - total) +
    ' open</small></div></section>' +
    (s.tasks.some((t) => t.sample)
      ? '<div class="between"><small>Sample cubes</small>' +
        btn('clear', 'Clear samples', 'tiny') +
        '</div>'
      : '') +
    '</aside></div>'
  $('#lane').scrollTop =
    scroll ??
    Math.max(0, ((a?.start ?? p[0]?.start ?? s.start) - s.start) * 2 - 50)
  $('.library .scroll').scrollTop = lib || 0
  $('aside').scrollTop = side || 0
  tick()
}
function form(title, html, save, extra = '') {
  modal.innerHTML =
    '<form><div class="between"><h2>' +
    title +
    '</h2>' +
    btn('close', '✕', 'flat') +
    '</div>' +
    html +
    '<p id="error" role="alert" class="danger"></p><div class="between">' +
    extra +
    '<button class="primary">Save</button></div></form>'
  modal.showModal()
  $('form').onsubmit = (e) => {
    e.preventDefault()
    try {
      if (save(new FormData(e.target))) modal.close()
    } catch (err) {
      $('#error').textContent = err.message
    }
  }
}
function removeTask(n, id) {
  n.tasks = n.tasks.filter((t) => t.id !== id)
  for (const d of Object.values(n.days)) {
    d.items = d.items.filter((x) => x.id !== id)
    d.done = d.done.filter((x) => x !== id)
    d.skip = d.skip.filter((x) => x !== id)
  }
}
function editor(id) {
  const t = s.tasks.find((t) => t.id === id) || {
    id: uid(),
    duration: 30,
    priority: 1,
    project: project || 'Personal',
  }
  let image = t.image
  form(
    id ? 'Edit cube' : 'New cube',
    '<label>Task<div class="row"><input autofocus required name="title" maxlength="160" placeholder="What needs doing?" value="' +
      esc(t.title) +
      '">' +
      btn('voice', 'Dictate') +
      '</div></label><div class="row"><label>Minutes<input name="duration" type="number" min="1" max="1440" required value="' +
      t.duration +
      '"></label><label>Priority<select name="priority">' +
      ['Low', 'Normal', 'High']
        .map(
          (v, i) =>
            '<option value="' +
            i +
            '" ' +
            (t.priority === i ? 'selected' : '') +
            '>' +
            v +
            '</option>',
        )
        .join('') +
      '</select></label></div><div class="row"><label>Project<input name="project" value="' +
      esc(t.project) +
      '"></label><label>Due date<input type="date" name="due" value="' +
      esc(t.due) +
      '"></label></div><label>Checklist · one line per step<textarea name="notes" rows="2">' +
      esc(t.notes) +
      '</textarea></label><label>Thumbnail<input type="file" accept="image/png,image/jpeg,image/webp" id="file"></label><label class="row"><input type="checkbox" name="repeat" ' +
      (t.days ? 'checked' : '') +
      '>Repeat on selected days</label><div id="rule" ' +
      (t.days ? '' : 'hidden') +
      '><div class="days">' +
      ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
        .map(
          (v, i) =>
            '<label>' +
            v +
            '<input type="checkbox" name="days" value="' +
            i +
            '" ' +
            (!t.days || t.days.includes(i) ? 'checked' : '') +
            '></label>',
        )
        .join('') +
      '</div><br><div class="row"><input name="at" type="time" value="' +
      formatMinute(t.at ?? s.start) +
      '"><label class="row"><input name="fixed" type="checkbox" ' +
      (t.fixed ? 'checked' : '') +
      '>Time sensitive</label></div></div>',
    (f) =>
      commit(
        (n) => {
          const repeat = f.has('repeat'),
            title = f.get('title').trim(),
            duration = Number(f.get('duration'))
          const update = {
            ...t,
            title,
            duration,
            priority: +f.get('priority'),
            project: f.get('project').trim() || 'Personal',
            due: f.get('due'),
            notes: f.get('notes'),
            checked: t.notes === f.get('notes') ? t.checked : [],
            image,
            days: repeat ? f.getAll('days').map(Number) : null,
            fixed: repeat && f.has('fixed'),
            at: repeat ? toMinute(f.get('at')) : null,
            sample: false,
            icon: t.icon || suggest(title),
          }
          if (t.days || repeat) {
            for (const [k, d] of Object.entries(n.days))
              if (k >= dateKey()) d.items = d.items.filter((x) => x.id !== id)
          } else if (t.duration !== duration)
            for (const d of Object.values(n.days))
              for (const x of d.items) if (x.id === id) x.duration = duration
          n.tasks = n.tasks.filter((x) => x.id !== id)
          n.tasks.unshift(update)
        },
        id ? 'Cube updated' : 'Cube created',
      ),
    id
      ? btn('delete', 'Delete cube', 'danger', id)
      : '<small>Saved on this device</small>',
  )
  $('[name=repeat]').onchange = (e) => ($('#rule').hidden = !e.target.checked)
  $('#file').onchange = async (e) => {
    if (!e.target.files[0]) return
    const b = $('form .primary')
    b.disabled = true
    try {
      const pic = await createImageBitmap(e.target.files[0]),
        c = document.createElement('canvas')
      c.width = c.height = 112
      const w = Math.min(pic.width, pic.height)
      c.getContext('2d').drawImage(
        pic,
        (pic.width - w) / 2,
        (pic.height - w) / 2,
        w,
        w,
        0,
        0,
        112,
        112,
      )
      image = c.toDataURL('image/jpeg', 0.82)
    } catch {
      $('#error').textContent = 'Choose a readable image.'
    } finally {
      b.disabled = false
    }
  }
}
function suggest(v) {
  return (
    Object.entries({
      in: /linkedin/i,
      mail: /mail|newsletter/i,
      phone: /call/i,
      video: /video|record/i,
      people: /meeting|team/i,
      pen: /write|design/i,
      doc: /invoice|review/i,
    }).find(([, p]) => p.test(v))?.[0] || 'cube'
  )
}
function settings() {
  form(
    'Settings',
    '<p class="muted">Auto arrange uses these weights to choose the next available cube. Short tasks take up to 30 minutes. Long tasks take at least an hour.</p><div class="stats">' +
      ['High priority', 'Low priority', 'Short', 'Long']
        .map(
          (v, i) =>
            '<label>' +
            v +
            ' %<input type="number" required min="0" max="100" name="mix" value="' +
            s.mix[i] +
            '"></label>',
        )
        .join('') +
      '</div><label class="row"><input type="checkbox" name="alerts" ' +
      (s.alerts ? 'checked' : '') +
      '>Sound and ten-second countdown</label><label>Advance warning in minutes · 0 turns it off<input type="number" min="0" max="60" required name="warn" value="' +
      (s.warn ?? 5) +
      '"></label><p class="muted">Keep the app open for alerts. Microphone support depends on your device and browser.</p>',
    (f) => {
      const mix = f.getAll('mix').map(Number)
      if (mix.reduce((a, b) => a + b, 0) !== 100)
        throw Error('Weights must total 100%.')
      if (f.has('alerts')) {
        beep()
        if (window.Notification && Notification.permission === 'default')
          Notification.requestPermission()
      }
      return commit((n) => {
        Object.assign(n, { mix, alerts: f.has('alerts'), warn: +f.get('warn') })
      }, 'Settings saved')
    },
    btn('backup', 'Export JSON'),
  )
}
function beep() {
  try {
    audio ??= new AudioContext()
    audio.resume()
    const o = audio.createOscillator(),
      g = audio.createGain()
    g.gain.value = 0.08
    o.connect(g).connect(audio.destination)
    o.start()
    o.stop(audio.currentTime + 0.16)
  } catch {}
}
function tick() {
  const now = new Date(),
    m = minute(),
    sec = now.getSeconds(),
    a = active()
  if (
    lastSec !== undefined &&
    (lastSec !== m || shownDay !== dateKey()) &&
    !drag
  ) {
    shownDay = dateKey()
    lastSec = m
    render()
    return
  }
  lastSec = m
  if (!board) {
    $('#clock').innerHTML = icon('clock') + fmt(m)
    const line = $('#now')
    line.hidden = m < s.start || m >= s.end
    line.style.top = (m - s.start + sec / 60) * 2 + 'px'
    line.firstChild.textContent = fmt(m)
    const left = a ? (a.end - m) * 60 - sec : 0
    $('#timer').textContent = a
      ? String(Math.floor(left / 60)).padStart(2, '0') +
        ':' +
        String(left % 60).padStart(2, '0')
      : '– – : – –'
  }
  if (s.alerts)
    for (const x of segs()) {
      const left = (x.end - m) * 60 - sec,
        id = dateKey() + x.id + x.end + '-' + left
      if (left < 0 || alerted.has(id) || !(left <= 10 || left === s.warn * 60))
        continue
      alerted.add(id)
      beep()
      const message =
        get(s, x.id).title +
        (left
          ? ' · ' + (left > 10 ? s.warn + ' min' : left + 's') + ' left'
          : ' · Time’s up')
      toast(message)
      if (
        window.Notification &&
        Notification.permission === 'granted' &&
        (left === 0 || left > 10)
      )
        new Notification(message)
    }
}
function jump(id) {
  const el = id ? $('[data-block="' + id + '"]') : $('#now')
  if (el && !el.hidden)
    el.scrollIntoView({ block: 'center', behavior: 'smooth' })
  else if (!id) toast('Current time is outside working hours.')
}
function action(a, id) {
  const apply = (fn, msg) =>
    commit((n) => {
      const d = day(n)
      return fn(
        n,
        d,
        d.items.find((x) => x.id === id),
      )
    }, msg)
  switch (a) {
    case 'close':
      return modal.close()
    case 'new':
      return editor()
    case 'edit':
      return editor(id)
    case 'voice': {
      const R = window.SpeechRecognition || window.webkitSpeechRecognition
      if (!R) {
        $('#error').textContent = 'Use your keyboard’s dictation feature here.'
        return
      }
      const target = $('form')
      const r = new R()
      r.onresult = (e) => {
        if (modal.open && $('form') === target && $('[name=title]')) {
          $('[name=title]').value = e.results[0][0].transcript
          $('form').requestSubmit()
        }
      }
      r.onerror = () => {
        if (modal.open && $('form') === target)
          $('#error').textContent =
            'Dictation failed. Check microphone access or type a title.'
      }
      r.start()
      $('#error').textContent = 'Listening… Speak a title to save.'
      return
    }
    case 'backup': {
      const a = document.createElement('a')
      a.download = 'cube-tasks-' + dateKey() + '.json'
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(s)], { type: 'application/json' }),
      )
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
      return
    }
    case 'delete':
      if (
        confirm('Delete this cube and its schedule?') &&
        apply((n) => removeTask(n, id), 'Cube deleted')
      )
        modal.close()
      return
    case 'clear':
      return apply(
        (n) =>
          n.tasks.filter((t) => t.sample).forEach((t) => removeTask(n, t.id)),
        'Samples cleared · Undo to restore',
      )
    case 'now':
      return jump()
    case 'auto':
      return apply((n) => arrange(n) + ' cubes added to today')
    case 'add':
      selected = id
      if (apply((n) => append(n, id), 'Added to today') && !board) jump(id)
      return
    case 'remove':
      return apply((n, d, x) => {
        d.items = d.items.filter((y) => y !== x)
        if (x.repeat) d.skip.push(id)
      }, 'Removed from today')
    case 'restore':
      return apply((n) => {
        delete get(n, id).done
        for (const d of Object.values(n.days))
          d.done = d.done.filter((v) => v !== id)
      })
    case 'done':
      return apply((n) => finish(n, id), 'Completed · Undo to restore')
    case 'more':
    case 'less':
      return apply((n, d, x) => {
        x.duration = Math.max(1, x.duration + (a === 'more' ? 15 : -15))
      })
    case 'time':
      return form(
        'Set start time',
        '<label>Start<input name="at" required type="time" value="' +
          formatMinute(segs().find((x) => x.id === id).start) +
          '"></label>',
        (f) => apply((n) => move(n, id, toMinute(f.get('at')))),
      )
    case 'start':
      return apply((n) => startNow(n, id), 'Started now')
    case 'gap':
      return apply((n, d, x) => {
        const y = { id: uid(), kind: 'break', duration: 15 }
        if (x.fixed) {
          y.at = x.at + x.duration
          const p = schedule(n).segments
          const i = d.items.findIndex(
            (z) => !z.fixed && p.find((v) => v.id === z.id)?.start >= y.at,
          )
          d.items.splice(i < 0 ? d.items.length : i, 0, y)
        } else d.items.splice(d.items.indexOf(x) + 1, 0, y)
        selected = y.id
      }, '15-minute break added')
    case 'tomorrow':
      return apply((n) => 'Moved to tomorrow at ' + fmt(tomorrow(n, id)))
    case 'view':
      list = !list
      break
    case 'zoomin':
    case 'zoomout':
      zoom = Math.min(1.7, Math.max(0.9, zoom + (a === 'zoomin' ? 0.1 : -0.1)))
      break
  }
  render()
}
let suppress = 0
function preview(e) {
  if (!drag) return
  const g = drag,
    dx = e.clientX - g.x,
    dy = e.clientY - g.y
  if (!g.moving && Math.hypot(dx, dy) < 5) return
  g.moving = true
  g.e = e
  const previous = g.fn
  g.fn = null
  const ghost = $('#ghost'),
    over = document.elementFromPoint(e.clientX, e.clientY)
  ghost.hidden = false
  ghost.className = ''
  ghost.style.left =
    Math.max(4, Math.min(innerWidth - 260, e.clientX + 14)) + 'px'
  ghost.style.top = Math.min(innerHeight - 65, e.clientY + 18) + 'px'
  ghost.textContent = 'Release outside to cancel'
  const lane = $('#lane'),
    zone = over?.closest('[data-zone]')?.dataset.zone
  let fn
  if (board) {
    if (zone === 'remove' && pool(s).some((t) => t.id === g.id))
      fn = (n) => append(n, g.id)
    if (zone === 'add' && day(s).items.some((x) => x.id === g.id && !x.repeat))
      fn = (n) => {
        day(n).items = day(n).items.filter((x) => x.id !== g.id)
      }
    if (
      zone === 'restore' &&
      !get(s, g.id).done &&
      !get(s, g.id).days &&
      !s.days[dateKey(1)]?.items.some((x) => x.id === g.id)
    )
      fn = (n) => finish(n, g.id)
    if (fn) {
      g.fn = fn
      ghost.textContent =
        zone === 'remove'
          ? 'Add to today'
          : zone === 'add'
            ? 'Return to cubes'
            : 'Complete'
    }
    return
  }
  if (!lane.contains(over) && !over?.closest('.agenda')) {
    g.token = null
    $('#track').innerHTML = timeline()
    $('#details').innerHTML = details()
    tick()
    if (
      !g.cube &&
      !g.resize &&
      over?.closest('.library') &&
      !g.item.repeat &&
      !g.item.kind
    ) {
      g.fn = (n) => {
        day(n).items = day(n).items.filter((y) => y.id !== g.id)
      }
      ghost.textContent = 'Return to cubes'
    }
    return
  }
  const delta = Math.round((dy + lane.scrollTop - g.scroll) / 30) * 15
  if (g.cube) fn = (n) => append(n, g.id)
  else if (g.resize)
    fn = (n) => {
      const x = day(n).items.find((y) => y.id === g.id)
      x.duration = Math.max(15, x.duration + (g.upper ? -delta : delta))
    }
  else {
    const at = g.start + delta
    const target = g.swap
      ? segs().find(
          (y) => !y.fixed && y.id !== g.id && y.start <= at && at < y.end,
        )
      : null
    fn = (n) => move(n, g.id, at, target?.id)
  }
  const token = [g.cube ? 0 : delta, g.cube, g.swap].join(',')
  if (previous && g.token === token && g.caption) {
    ghost.textContent = g.caption
    g.fn = previous
    return
  }
  const n = structuredClone(s)
  try {
    fn(n)
    validateState(n)
    const p = schedule(n).segments.filter((y) => y.id === g.id)
    ghost.textContent =
      fmt(p[0].start) +
      ' – ' +
      fmt(p.at(-1).end) +
      ' · ' +
      dur(p.reduce((a, y) => a + y.duration, 0))
    $('#track').innerHTML = timeline(n, g.id)
    $('#details').innerHTML = details(n, g.id)
    tick()
    g.fn = fn
    g.token = token
    g.caption = ghost.textContent
  } catch (err) {
    ghost.textContent = err.message
    ghost.className = 'bad'
    g.token = null
    $('#track').innerHTML = timeline()
    $('#details').innerHTML = details()
    tick()
  }
}
function autoScroll() {
  if (!drag) return
  const e = drag.e,
    lane = $('#lane') || $('.board')
  if (e && lane) {
    const r = lane.getBoundingClientRect(),
      old = lane.scrollTop
    if (
      e.clientX > r.left &&
      e.clientX < r.right &&
      e.clientY >= r.top &&
      e.clientY <= r.bottom
    )
      lane.scrollTop +=
        e.clientY < r.top + 40 ? -8 : e.clientY > r.bottom - 40 ? 8 : 0
    if (old !== lane.scrollTop) preview(e)
  }
  requestAnimationFrame(autoScroll)
}
main.onpointerdown = (e) => {
  if (e.button !== 0 || drag || e.target.closest('button,input,select')) return
  const el = e.target.closest('[data-cube],[data-block]')
  if (!el) return
  const id = el.dataset.cube || el.dataset.block,
    item = day(s).items.find((x) => x.id === id)
  drag = {
    id,
    x: e.clientX,
    y: e.clientY,
    cube: !!el.dataset.cube,
    resize: e.target.classList.contains('resize'),
    upper: e.target.classList.contains('upper'),
    swap: e.shiftKey || !!e.target.closest('.block>svg'),
    item,
    start: segs().find((y) => y.id === id)?.start,
    scroll: $('#lane')?.scrollTop || 0,
    pointer: e.pointerId,
  }
  main.setPointerCapture(e.pointerId)
  requestAnimationFrame(autoScroll)
}
main.onpointermove = (e) => {
  if (drag?.pointer === e.pointerId) preview(e)
}
function endDrag(cancel) {
  const g = drag
  if (!g) return
  drag = null
  $('#ghost').hidden = true
  if (main.hasPointerCapture(g.pointer)) main.releasePointerCapture(g.pointer)
  if (cancel) {
    render()
    return
  }
  suppress = Date.now() + 150
  if (!g.moving) {
    suppress = 0
    if (g.cube) editor(g.id)
    else {
      selected = g.id
      render()
      if (innerWidth < 701) $('#details').scrollIntoView({ behavior: 'smooth' })
    }
    return
  }
  if (g.fn) {
    selected = g.id
    if (commit(g.fn)) {
      if (g.cube && !board) jump(g.id)
      return
    }
  }
  render()
  toast('Drop cancelled · Schedule unchanged')
}
main.onpointerup = (e) => {
  if (drag?.pointer === e.pointerId) endDrag(false)
}
main.onpointercancel = () => endDrag(true)
window.onblur = () => endDrag(true)
document.onclick = (e) => {
  const b = e.target.closest('[data-act]')
  if (b && Date.now() >= suppress) action(b.dataset.act, b.dataset.id)
}
document.onkeydown = (e) => {
  if (e.key === 'Escape' && drag) endDrag(true)
  if (modal.open || e.target.matches('input,select,textarea')) return
  if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
    e.preventDefault()
    $('#undo').click()
    return
  }
  const id = e.target.dataset.block,
    c = e.target.dataset.cube
  if (c && e.key === 'Enter') editor(c)
  if (id && e.key === 'Enter') {
    selected = id
    render()
  }
  if (id && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
    e.preventDefault()
    const delta = e.key === 'ArrowDown' ? 15 : -15
    selected = id
    commit((n) => {
      const x = day(n).items.find((x) => x.id === id)
      if (e.shiftKey) x.duration = Math.max(15, x.duration + delta)
      else move(n, id, segs().find((x) => x.id === id).start + delta)
    })
    $('[data-block="' + id + '"]')?.focus()
  }
}
main.onchange = (e) => {
  const { id, value } = e.target
  if (e.target.dataset.check)
    return commit((n) => {
      const t = get(n, e.target.dataset.check)
      t.checked = (t.checked || []).filter((i) => i !== +value)
      if (e.target.checked) t.checked.push(+value)
    })
  if (id === 'sort' || id === 'project') {
    if (id === 'sort') sort = value
    else project = value
    render()
    return
  }
  if (
    ['from', 'to', 'gap'].includes(id) &&
    !commit((n) => {
      if (id === 'gap') n.gap = +value
      else if (id === 'from') n.start = toMinute(value)
      else n.end = toMinute(value) || 1440
    })
  )
    render()
}
$('#plan').onclick = () => {
  board = false
  render()
}
$('#tasks').onclick = () => {
  board = true
  render()
}
$('#add').onclick = () => editor()
$('#settings').onclick = settings
$('#undo').onclick = () => {
  if (
    history.length &&
    commit((n) => Object.assign(n, history.at(-1)), 'Change undone', true)
  ) {
    history.pop()
    render()
  }
}
for (const id of ['undo', 'settings', 'plan', 'tasks', 'logo'])
  $('#' + id).insertAdjacentHTML(
    'afterbegin',
    icon({ plan: 'calendar', tasks: 'cube', logo: 'cube' }[id] || id),
  )
document.addEventListener('pointerdown', () => {
  if (s.alerts && !audio && window.AudioContext) {
    audio = new AudioContext()
    audio.resume()
  }
})
if (!read()) commit(() => {})
history = []
render()
setInterval(() => {
  if (!drag && !modal.open) {
    const latest = read()
    if (latest && latest.revision !== s.revision) {
      s = latest
      history = []
      render()
      toast('Updated from another window')
    }
  }
  tick()
}, 1000)
