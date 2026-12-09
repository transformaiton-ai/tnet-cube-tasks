import {
  alarmEvents,
  queueToday,
  unschedule,
  durationPresets,
  defaultWidths,
  cubeWidth,
  projectNames,
  deleteProject,
  stepsOf,
  checksOf,
  saveSteps,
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
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  mic: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z M5 10v1a7 7 0 0 0 14 0v-1 M12 18v4 M8 22h8',
  bucket: 'M3 7h18l-3 14H6z M6 8a6 6 0 0 1 12 0 M7 12q5 6 10 0',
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
  board = true,
  list = false,
  sort = 'priority',
  project = '',
  fontSize = Number(localStorage.getItem('cubeFont')) || 15,
  zoom = Number(localStorage.getItem('cubeZoom')) || 1,
  filter = 'all',
  history = [],
  drag,
  toastTimer,
  shownDay = dateKey(),
  audio,
  lastSec,
  lastAlarmSecond,
  alarmDay,
  alarmTimeout,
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
    // Older versions saved independent appearance overrides on each task.
    for (const task of n.tasks) {
      delete task.color
      delete task.size
    }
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
    const oldActive = active()?.id
    s = n
    render()
    const current = active()
    if (
      !undo &&
      current &&
      current.id !== oldActive &&
      current.start === minute() &&
      current.kind !== 'break' &&
      s.alerts !== false
    ) {
      const sec = current.start * 60
      for (const event of alarmEvents(segs(), s.tasks, sec - 1, sec))
        if (event.type === 'start' && event.id === current.id)
          triggerAlarm(event)
    }
    const alarm = $('#taskAlarm')
    if (
      alarm &&
      (s.alerts === false ||
        !s.tasks.some((t) => t.id === alarm.dataset.task && t.sound !== false))
    )
      alarm.remove()
    if (msg || typeof result === 'string') toast(msg || result)
    return true
  } catch (e) {
    if (modal.open) $('#error').textContent = e.message
    else toast(e.message)
    return false
  }
}
const priorities = ['Low', 'Medium', 'High']
const defaultColors = ['#fff1d2', '#2563c9', '#30333c']
function priorityColor(i) {
  const saved = s.priorityColors?.[i]
  return /^#[0-9a-f]{6}$/i.test(saved) ? saved : defaultColors[i]
}
function appearance(t, minutes = t.duration) {
  const hex = priorityColor(defaultColors[t.priority] ? t.priority : 1)
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((v) => {
      const c = parseInt(v, 16) / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
  const ink = 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? '#181629' : '#ffffff'
  const width = cubeWidth(minutes || 15, s.cubeWidths)
  return `--paint:${hex};--ink:${ink};--w:${width}px;--h:${width - 18}px;`
}
const repeatMark =
  '<span class="repeatMark" role="img" aria-label="Repeats" title="Repeats on selected days">' +
  icon('repeat') +
  '</span>'
function zoomBar() {
  return (
    '<div class="row zoom">' +
    btn('zoomout', icon('search') + '−') +
    Math.round(zoom * 100) +
    '%' +
    btn('zoomin', icon('search') + '+') +
    '<span class="fontTools">' +
    btn('fontdown', 'A−') +
    '<output>' +
    fontSize +
    '</output>' +
    btn('fontup', 'A+') +
    '</span>' +
    '</div>'
  )
}
function soundButton(t) {
  const enabled = t.sound !== false
  const label = enabled
    ? 'Mute alarms for this task'
    : 'Turn on alarms for this task'
  return `<button type="button" class="sound" data-act="sound" data-id="${t.id}" aria-pressed="${enabled}" title="${label}" aria-label="${label}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3z"/><path d="${enabled ? 'M16 8q4 4 0 8M19 5q7 7 0 14' : 'M16 9l6 6m0-6-6 6'}"/></svg></button>`
}
function cube(t, mode = 'add') {
  const x = day(s).items.find((x) => x.id === t.id),
    m = x?.duration || t.duration
  return (
    '<div tabindex="0" role="group" class="cube p' +
    t.priority +
    (t.days ? ' repeat' : '') +
    (selected === t.id ? ' selected' : '') +
    '" style="' +
    appearance(t, m) +
    '" data-cube="' +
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
    (t.days ? repeatMark : '') +
    '</span>' +
    soundButton(t) +
    '</div><b>' +
    (t.days && mode === 'restore' ? repeatMark : '') +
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
    ((mode !== 'restore' && x) || mode === 'add'
      ? btn('done', '✓', '', t.id)
      : '') +
    btn('delete', '×', '', t.id) +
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
      (x.fixed ? ' locked' : '') +
      '" style="' +
      appearance(t) +
      'top:' +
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
      (x.repeat ? repeatMark : '') +
      '<span class="symbol">' +
      img(t) +
      '</span><div style="min-width:0"><b class="ell">' +
      esc(t.title) +
      (parts.length > 1 ? ' · ' + (x.segment + 1) + '/' + parts.length : '') +
      '</b>' +
      (x.repeat
        ? '<small>' +
          (x.fixed ? icon('lock') : '') +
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
      (x.kind !== 'break'
        ? soundButton(t) +
          btn('done', '✓', 'tiny', x.id) +
          btn('delete', '×', 'tiny', x.id)
        : '') +
      (!x.fixed && parts.at(-1) === x
        ? '<div title="Drag to resize" class="resize"></div>'
        : '') +
      '</div>'
  }
  return html + '<div id="now" hidden><span></span></div>'
}
function checklist(t) {
  return stepsOf(t)
    .map(
      (v, i) =>
        '<label class="row"><input type="checkbox" data-check="' +
        t.id +
        '" value="' +
        i +
        '" ' +
        (checksOf(t).includes(i) ? 'checked' : '') +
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
  if (x?.pending)
    return (
      '<div class="between"><b>Waiting for a time</b>' +
      btn('edit', 'Edit', 'tiny', id) +
      '</div><h3>' +
      esc(t.title) +
      '</h3>' +
      checklist(t) +
      btn('time', 'Set start time', '', id) +
      btn('start', 'Move to Now', 'primary', id)
    )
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
    (x.fixed
      ? '<p class=muted>Locked · Edit the repeat to change its time.</p>'
      : btn('time', icon('clock') + 'Set start time', '', id)) +
    (!x.kind
      ? '' +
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
  document.body.classList.toggle('tasksView', board)
  main.style.setProperty('--zoom', zoom)
  document.body.style.setProperty('--cube-font', fontSize + 'px')

  const scroll = $('#lane')?.scrollTop,
    lib = $('.library .scroll')?.scrollTop,
    side = $('aside')?.scrollTop,
    bs = $('.board')?.scrollTop
  $('#plan').className = board ? '' : 'on'
  $('#tasks').className = board ? 'on' : ''
  $('#undo').disabled = !history.length
  const d = day(s),
    p = segs(),
    free = d.items.filter((x) => x.pending && !x.kind).map((x) => get(s, x.id)),
    a = active(),
    total = p
      .filter((x) => x.kind !== 'break')
      .reduce((v, x) => v + x.duration, 0)
  if (board) {
    const later = s.days[dateKey(1)]?.items || []
    const upcoming = (t) => later.some((x) => x.id === t.id)
    const all = s.tasks.filter(
      (t) =>
        !t.done &&
        !d.items.some((x) => x.id === t.id) &&
        !d.done.includes(t.id),
    )
    const weekEnd = dateKey(6 - new Date().getDay())
    const visible = all
      .filter((t) => !project || (t.project || 'Personal') === project)
      .filter((t) => {
        if (filter === 'all') return true
        if (filter === 'tomorrow')
          return (
            upcoming(t) ||
            t.due === dateKey(1) ||
            t.days?.includes((new Date().getDay() + 1) % 7)
          )
        return (
          (upcoming(t) && dateKey(1) <= weekEnd) ||
          (t.due >= dateKey() && t.due <= weekEnd) ||
          t.days?.some((i) => i >= new Date().getDay())
        )
      })
      .sort((a, b) =>
        typeof a[sort] === 'number'
          ? b[sort] - a[sort]
          : (a[sort] || '~').localeCompare(b[sort] || '~'),
      )
    const done = s.tasks.filter((t) => t.done || d.done.includes(t.id))
    const today = d.items.filter((x) => !x.kind)
    const grid = (html) =>
      '<div class="grid ' + (list ? 'list' : '') + '">' + html + '</div>'
    main.innerHTML =
      '<div class="between top"><h1>Tasks <small>' +
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      }) +
      '</small></h1><div class="row wrap"><select id="project"><option value="">All projects</option>' +
      projectNames(s)
        .map(
          (v) =>
            '<option ' +
            (v === project ? 'selected' : '') +
            '>' +
            esc(v) +
            '</option>',
        )
        .join('') +
      '</select><select id="sort">' +
      ['priority', 'duration', 'title', 'due']
        .map(
          (v) =>
            '<option value="' +
            v +
            '" ' +
            (sort === v ? 'selected' : '') +
            '>By ' +
            v +
            '</option>',
        )
        .join('') +
      '</select>' +
      btn('view', list ? 'Cubes' : 'List') +
      zoomBar() +
      '</div></div><div class="board"><section class="todayBox" data-zone="remove"><div class="between"><h2>' +
      icon('calendar') +
      'Today <span class=count>' +
      today.length +
      '</span></h2><div class=row>' +
      btn('empty', 'Clear all', 'flat') +
      btn('go', 'Plan my day →', 'primary') +
      '</div></div>' +
      grid(
        today
          .map((x) => cube(get(s, x.id), x.repeat ? 'edit' : 'remove'))
          .join('') + '<div class="target">↓ &nbsp; Drop a cube here</div>',
      ) +
      '</section><div class="divider">' +
      btn('new', '＋', 'bigplus') +
      '</div><div class="buckets"><section class="bucket" data-zone="add"><div class="between"><h2>' +
      icon('bucket') +
      'My cubes <span class=count>' +
      visible.length +
      '</span></h2><div class=row>' +
      ['all', 'tomorrow', 'week']
        .map((v, i) =>
          btn(
            'filter',
            ['All tasks', 'Tomorrow', 'This week'][i],
            filter === v ? 'on' : 'flat',
            v,
          ),
        )
        .join('') +
      '</div></div>' +
      grid(
        visible.map((t) => cube(t, 'add')).join('') ||
          '<p class="muted">No cubes here yet.</p>',
      ) +
      '</section><section class="bucket completed" data-zone="restore"><h2>✓ Completed <span class=count>' +
      done.length +
      '</span></h2>' +
      grid(done.map((t) => cube(t, 'restore')).join('')) +
      '<div class="buddy"><span class="aloWrap"><img class="alo" alt="ALO"></span><b id="quip"></b></div></section></div></div>'
    $('.board').scrollTop = bs || 0
    animateAlo()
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
    '"> min</label></div><button id="clock" class="flat" data-act="now"></button></div><div class="cols"><div class="stack"><section class="panel focus"><div class="row"><div class="orbit"><span class="aloWrap"><img class="alo" alt="ALO"></span></div><div><div class="label accent">' +
    (a ? 'Time left' : 'With ALO') +
    '</div><div id="timer">00:00</div><b class="ell">' +
    esc(title) +
    '</b></div></div><div class="actions">' +
    (a
      ? btn('more', '＋15 min', 'on', a.id) +
        btn('done', '✓ Complete', 'good', a.id)
      : btn('choose', 'Choose cubes', 'on')) +
    '</div></section><section class="panel library"><div class="between"><h2>' +
    icon('cube') +
    'Today’s cubes <span class="count">' +
    free.length +
    '</span></h2>' +
    zoomBar() +
    '</div><p class="muted">Drag a cube to a time or use Auto arrange. Drag a block back here to unplan it.</p><div class="scroll"><div class="grid">' +
    free.map((t) => cube(t, t.days ? 'edit' : 'remove')).join('') +
    '</div>' +
    (!free.length ? btn('choose', 'Choose from Tasks', 'wide') : '') +
    '</div></section></div><section class="panel agenda"><div class="between bar"><h2>' +
    icon('calendar') +
    'Day timeline</h2><div class="row">' +
    btn('start', 'Move to Now', 'primary', selected || '') +
    btn('auto', icon('magic') + 'Auto arrange', 'on') +
    '</div></div><div id="lane"><div id="track" style="height:' +
    (s.end - s.start) * 2 +
    'px">' +
    timeline() +
    '</div></div><div class="between strip"><span>Drag to move · Shift-drag to swap · Bottom edge to resize</span><span>15 min</span></div></section><aside class="stack"><section class="panel" id="details">' +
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
  animateAlo()
  $('#lane').scrollTop = scroll ?? Math.max(0, (minute() - s.start) * 2)
  $('.library .scroll').scrollTop = lib || 0
  $('aside').scrollTop = side || 0
  tick()
}
function form(title, html, save, extra = '') {
  modal.classList.toggle(
    'editor',
    title === 'New cube' || title === 'Edit cube',
  )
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
const durationLabels = ['15 min', '30 min', '1 hr', '2 hrs', '4 hrs']
function durationOptions(current) {
  const options = durationPresets.map((v, i) => [v, durationLabels[i]])
  // Keep exact durations of older tasks when editing unrelated fields.
  if (!durationPresets.includes(current))
    options.unshift([current, dur(current) + ' (current)'])
  return options
    .map(
      ([v, label]) =>
        `<option value="${v}" ${current === v ? 'selected' : ''}>${label}</option>`,
    )
    .join('')
}
function grow(input) {
  input.style.height = 'auto'
  input.style.height = input.scrollHeight + 4 + 'px'
}
window.addEventListener('resize', () => {
  if (modal.open) modal.querySelectorAll('textarea').forEach(grow)
})
function readSteps() {
  return Array.from(document.querySelectorAll('#steps .step'), (row) => ({
    text: row.querySelector('textarea').value.trim(),
    checked: row.querySelector('input').checked,
  }))
}
function addStep(text = '', checked = false, after = null) {
  const row = document.createElement('div')
  row.className = 'row step'
  row.innerHTML =
    '<input type="checkbox" aria-label="Complete step"><textarea rows="1" aria-label="Checklist step" placeholder="Type a step"></textarea><button type="button" aria-label="Remove step" title="Remove step">×</button>'
  if (after) after.after(row)
  else $('#steps').append(row)
  const box = row.querySelector('input'),
    field = row.querySelector('textarea')
  field.value = text
  box.checked = checked
  box.disabled = !text.trim()
  grow(field)
  field.oninput = () => {
    grow(field)
    box.disabled = !field.value.trim()
    if (box.disabled) box.checked = false
  }
  box.onchange = () => {
    const steps = readSteps().filter((x) => x.text)
    if (
      steps.length &&
      steps.every((x) => x.checked) &&
      !$('form .primary').disabled
    )
      $('form').requestSubmit()
  }
  row.querySelector('button').onclick = () => {
    row.remove()
    if (!$('#steps').children.length) addStep()
  }
  return row
}
function bindEditor(task) {
  const title = $('[name=title]')
  title.oninput = () => grow(title)
  grow(title)
  const steps = stepsOf(task)
  steps.forEach((line, i) => addStep(line, checksOf(task).includes(i)))
  if (!steps.length) addStep()
  $('#addStep').onclick = () => addStep().querySelector('textarea').focus()
  const picker = $('#projects'),
    value = $('[name=project]'),
    input = $('#newProject')
  function chooseName(name) {
    value.value = name
    picker.querySelector('summary').textContent = name
    picker.open = false
  }
  function refresh() {
    const list = $('#projectChoices')
    list.replaceChildren()
    for (const name of projectNames(s)) {
      const row = document.createElement('div')
      row.className = 'row'
      const option = document.createElement('button')
      option.type = 'button'
      option.textContent = name
      option.onclick = () => chooseName(name)
      row.append(option)
      if (name !== 'Personal') {
        const del = document.createElement('button')
        del.type = 'button'
        del.textContent = '×'
        del.title = 'Delete project ' + name
        del.setAttribute('aria-label', del.title)
        del.onclick = () => confirmProject(name)
        row.append(del)
      }
      list.append(row)
    }
  }
  function confirmProject(name) {
    const tasks = s.tasks.filter((t) => t.project === name)
    const dialog = document.createElement('dialog')
    dialog.id = 'deleteProject'
    dialog.innerHTML =
      '<h2>Delete project?</h2><p></p><div class="choices"><button type="button" id="keepTasks" class="on">Move tasks to Personal</button><button type="button" class="danger" id="deleteTasks">Delete project and tasks</button><button type="button" id="cancelProject">Cancel</button></div>'
    dialog.querySelector('p').textContent =
      `“${name}” has ${tasks.length} task(s), including any completed and repeating cubes. Delete all its tasks too?`
    document.body.append(dialog)
    dialog.onclose = () => dialog.remove()
    dialog.querySelector('#cancelProject').onclick = () => dialog.close()
    for (const remove of [false, true]) {
      const b = dialog.querySelector(remove ? '#deleteTasks' : '#keepTasks')
      if (!tasks.length) {
        if (remove) b.hidden = true
        else b.textContent = 'Delete empty project'
      }
      b.onclick = () => {
        dialog.close()
        if (
          !commit(
            (n) => deleteProject(n, name, remove),
            'Project removed · Undo to restore',
          )
        )
          return
        if (project === name) {
          project = ''
          render()
        }
        if (remove && tasks.some((t) => t.id === task.id)) {
          modal.close()
          return
        }
        if (value.value === name) chooseName('Personal')
        refresh()
      }
    }
    dialog.showModal()
    dialog.querySelector('#cancelProject').focus()
  }
  $('#createProject').onclick = () => {
    const name = input.value.trim()
    if (!name) {
      input.focus()
      return
    }
    const match = projectNames(s).find(
      (p) => p.toLowerCase() === name.toLowerCase(),
    )
    if (
      !match &&
      !commit((n) => {
        n.projects = [...projectNames(n), name]
      })
    )
      return
    chooseName(match || name)
    input.value = ''
    refresh()
  }
  input.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      $('#createProject').click()
    }
  }
  chooseName(value.value)
  refresh()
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
    '<label>Task<div class="row"><textarea autofocus required name="title" rows="2" placeholder="What needs doing?">' +
      esc(t.title) +
      '</textarea>' +
      btn('voice', icon('mic')) +
      '</div></label><div class="row"><label>Duration<select name="duration">' +
      durationOptions(t.duration) +
      '</select></label><label>Priority<select name="priority">' +
      priorities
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
      '</select></label></div><div class="row fields"><div class="projectPicker">Project<input type="hidden" name="project" value="' +
      esc(t.project || 'Personal') +
      '"><details id="projects"><summary></summary><div id="projectChoices"></div><div class="row"><input id="newProject" placeholder="New project name" aria-label="New project name" maxlength="80"><button type="button" id="createProject">Add</button></div></details></div><label>Due date<input type="date" name="due" value="' +
      esc(t.due) +
      '"></label></div><div class="between"><b>Checklist</b><button type="button" id="addStep">＋ Add step</button></div><div id="steps"></div><small class="muted">Enter and paste keep line breaks. Use Add step for another item. Checking the last step saves and completes this cube.</small>' +
      '<label>Thumbnail<img id="preview" ' +
      (image ? 'src="' + esc(image) + '"' : 'hidden') +
      '><input type="file" accept="image/png,image/jpeg,image/webp" id="file"></label><label class="row"><input type="checkbox" name="repeat" ' +
      (t.days ? 'checked' : '') +
      '><b class="repeatTitle">REPEAT</b></label><div id="rule" ' +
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
    (f) => {
      let completed = false
      const saved = commit((n) => {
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

          image,
          days: repeat ? f.getAll('days').map(Number) : null,
          fixed: repeat && f.has('fixed'),
          at: repeat ? toMinute(f.get('at')) : null,
          sample: false,
          icon: t.icon || suggest(title),
        }
        const ruleChanged =
          JSON.stringify(t.days ?? null) !== JSON.stringify(update.days) ||
          (repeat && (t.at !== update.at || !!t.fixed !== update.fixed))
        if (ruleChanged) {
          for (const [k, d] of Object.entries(n.days))
            if (k >= dateKey()) d.items = d.items.filter((x) => x.id !== id)
        } else if (t.duration !== duration)
          for (const d of Object.values(n.days))
            for (const x of d.items) if (x.id === id) x.duration = duration
        n.tasks = n.tasks.filter((x) => x.id !== id)
        n.tasks.unshift(update)
        n.projects = projectNames(n)
        completed = saveSteps(n, update, readSteps())
        return completed
          ? 'Completed · Undo to restore'
          : id
            ? 'Cube updated'
            : 'Cube created'
      })
      if (saved && completed) celebrate()
      return saved
    },
    id
      ? btn('delete', 'Delete cube', 'danger', id)
      : '<small>Saved on this device</small>',
  )
  bindEditor(t)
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
      $('#preview').src = image
      $('#preview').hidden = false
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
    '<b>Priority colors</b><div class="row palette">' +
      priorities
        .map(
          (label, i) =>
            `<label>${label}<input type="color" name="priorityColor" value="${priorityColor(i)}" title="Choose the color for all ${label.toLowerCase()} priority cubes"></label>`,
        )
        .join('') +
      '</div><p class="muted">Each color applies to every cube at that priority. Longer tasks make bigger cubes.</p><b>Cube width by duration</b><div class="sizing">' +
      durationPresets
        .map(
          (v, i) =>
            `<label>${durationLabels[i]}<input type="number" name="cubeWidth" min="140" max="360" required value="${(s.cubeWidths || defaultWidths)[i]}"></label>`,
        )
        .join('') +
      '</div><small>Use increasing widths from 140 to 360 pixels. Height adjusts automatically.</small><label class=row><input type=checkbox name=music ' +
      (s.music !== false ? 'checked' : '') +
      '>Celebration music</label><p class="muted">Auto arrange uses these weights to choose the next available cube. Short tasks take up to 30 minutes. Long tasks take at least an hour.</p><div class="stats">' +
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
      (s.alerts !== false ? 'checked' : '') +
      '>Start and end alarms with a ten-second countdown</label><label>Advance warning in minutes · 0 turns it off<input type="number" min="0" max="60" required name="warn" value="' +
      (s.warn ?? 0) +
      '"></label><p class="muted">Keep the app open for alerts. Microphone support depends on your device and browser.</p>',
    (f) => {
      const mix = f.getAll('mix').map(Number)
      if (mix.reduce((a, b) => a + b, 0) !== 100)
        throw Error('Weights must total 100%.')
      if (f.has('alerts')) {
        if (window.Notification && Notification.permission === 'default')
          Notification.requestPermission()
      }
      return commit((n) => {
        const widths = f.getAll('cubeWidth').map(Number)
        if (widths.some((w, i) => i && w <= widths[i - 1]))
          throw Error('Choose a larger width for each longer duration.')
        n.cubeWidths = widths
        n.priorityColors = f.getAll('priorityColor')
        Object.assign(n, {
          music: f.has('music'),
          mix,
          alerts: f.has('alerts'),
          warn: +f.get('warn'),
        })
      }, 'Settings saved')
    },
    btn('backup', 'Export JSON'),
  )
}
function beep(type) {
  try {
    audio ??= new AudioContext()
    audio.resume()
    const melody = {
      start: [523, 784, 1047],
      end: [988, 784, 523, 392],
      count: [660],
      warning: [784, 659],
    }[type]
    melody.forEach((frequency, i) => {
      const oscillator = audio.createOscillator(),
        gain = audio.createGain()
      const start = audio.currentTime + i * 0.155,
        length = type === 'count' ? 0.075 : 0.32
      oscillator.frequency.value = frequency
      oscillator.type = type === 'end' ? 'triangle' : 'sine'
      oscillator.connect(gain).connect(audio.destination)
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(
        type === 'count' ? 0.035 : 0.14,
        start + 0.012,
      )
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
      oscillator.start(start)
      oscillator.stop(start + length)
    })
  } catch {}
}
function showAlarm(event, title) {
  let panel = $('#taskAlarm')
  if (!panel) {
    panel = document.createElement('div')
    panel.id = 'taskAlarm'
    panel.setAttribute('role', 'status')
    panel.innerHTML = `<div class="alarmAlo"><img alt="ALO holding an alarm clock" src="mascot-01-hello.png"><svg viewBox="0 0 64 64" aria-hidden="true" stroke="#201c3c" stroke-width="3" stroke-linecap="round"><path d="M17 51l-5 8m35-8 5 8M32 7v9M26 6h12"/><path fill="#ff704f" d="M5 22Q1 2 23 6ZM59 22Q63 2 41 6Z"/><circle cx="32" cy="34" r="24" fill="#ff704f"/><circle cx="32" cy="34" r="19" fill="#fff7dc"/><path d="M32 21v13l10 6" fill="none"/><circle cx="32" cy="34" r="2"/></svg></div><div><b></b><div class="ell"></div></div>`
    document.body.append(panel)
  }
  const text = {
    start: 'Starting now',
    end: 'Time’s up',
    count: event.left + ' seconds left',
    warning: Math.ceil(event.left / 60) + ' min left',
  }[event.type]
  panel.querySelector('b').textContent = text
  panel.querySelector('.ell').textContent = title
  panel.dataset.type = event.type
  panel.dataset.task = event.id
  clearTimeout(alarmTimeout)
  alarmTimeout = setTimeout(
    () => panel.remove(),
    event.type === 'count' ? 1400 : 4500,
  )
  if (
    event.type !== 'count' &&
    window.Notification &&
    Notification.permission === 'granted'
  ) {
    try {
      new Notification(text, { body: title, silent: true })
    } catch {}
  }
}
function checkAlarms(second) {
  const today = dateKey()
  if (alarmDay !== today) {
    alarmDay = today
    alerted.clear()
    lastAlarmSecond = undefined
  }
  const previous =
    lastAlarmSecond == null || second < lastAlarmSecond
      ? second - 1
      : Math.max(lastAlarmSecond, second - 15)
  lastAlarmSecond = second
  if (s.alerts === false || previous === second) return
  for (const event of alarmEvents(
    segs(),
    s.tasks,
    previous,
    second,
    s.warn || 0,
  )) {
    triggerAlarm(event)
  }
}
function triggerAlarm(event) {
  const key = [dateKey(), event.type, event.id, event.at].join('/')
  if (alerted.has(key) || sessionStorage.getItem('lastCubeAlarm') === key)
    return
  sessionStorage.setItem('lastCubeAlarm', key)
  alerted.add(key)
  beep(event.type)
  const next =
    event.type === 'end' &&
    segs().find(
      (x) =>
        x.start * 60 === event.at &&
        x.kind !== 'break' &&
        get(s, x.id).sound !== false,
    )
  showAlarm(
    event,
    get(s, event.id).title +
      (next ? ' · Next up — ' + get(s, next.id).title : ''),
  )
}
function tick() {
  const now = new Date(),
    m = minute(),
    sec = now.getSeconds(),
    a = active()
  checkAlarms(m * 60 + sec)
  if (
    lastSec !== undefined &&
    (lastSec !== m || shownDay !== dateKey()) &&
    !drag
  ) {
    shownDay = dateKey()
    lastSec = m
    render()
    if (!board && Math.abs($('#lane').scrollTop - (m - s.start) * 2) < 6)
      $('#lane').scrollTop = Math.max(0, (m - s.start) * 2)
    return
  }
  lastSec = m
  if (!board) {
    if ($('#clock').textContent !== fmt(m))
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
}
function jump(id) {
  const el = id ? $('[data-block="' + id + '"]') : $('#now')
  if (el && !el.hidden)
    el.scrollIntoView({ block: 'center', behavior: 'smooth' })
  else if (!id) toast('Current time is outside working hours.')
}
function choose(n, id) {
  const t = get(n, id),
    d = day(n)
  if (t.days) {
    d.skip = d.skip.filter((v) => v !== id)
    if (t.fixed && !t.days.includes(new Date().getDay()))
      throw Error('Edit the locked repeat to add today.')
    if (!day(n).items.some((x) => x.id === id))
      d.items.push({
        id,
        duration: t.duration,
        repeat: true,
        at: Math.max(minute(), t.at),
        fixed: t.fixed,
      })
    return
  }
  const tom = n.days[dateKey(1)]
  if (tom) tom.items = tom.items.filter((x) => x.id !== id)
  queueToday(n, id)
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
  const item = day(s).items.find((x) => x.id === id)
  if (item?.fixed && ['more', 'less', 'start', 'time', 'remove'].includes(a))
    return toast('Locked. Edit the repeat time or uncheck Time sensitive.')
  switch (a) {
    case 'sound':
      return apply((n) => {
        const task = get(n, id)
        task.sound = task.sound === false
        return task.sound ? 'Task alarms on' : 'Task alarms muted'
      })
    case 'filter':
      filter = id
      render()
      return
    case 'choose':
      board = true
      render()
      return
    case 'go':
      board = false
      render()
      return
    case 'empty':
      return apply((n, d) => {
        d.skip.push(...d.items.filter((x) => x.repeat).map((x) => x.id))
        d.items = []
      }, 'Today cleared. Repeat rules are saved.')

    case 'close':
      return modal.close()
    case 'new':
      return editor()
    case 'edit':
      return editor(id)
    case 'voice': {
      $('[name=title]').focus()
      if (window.desktop?.dictate && window.desktop.windows) {
        window.desktop.dictate()
        $('#error').textContent = 'Speak into Windows voice typing, then save.'
        return
      }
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
          grow($('[name=title]'))
          $('#error').textContent = 'Review the title, then save.'
        }
      }
      r.onerror = () => {
        if (modal.open && $('form') === target)
          $('#error').textContent =
            'Speech unavailable. Press Win + H on Windows or use system Dictation on Mac.'
      }
      r.start()
      $('#error').textContent = 'Listening… Speak your task title.'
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
      return apply((n) => arrange(n) + ' cubes arranged from now')
    case 'add':
      selected = id
      if (apply((n) => choose(n, id), 'Added to today') && !board) jump(id)
      return
    case 'remove':
      return apply((n, d, x) => {
        d.items = d.items.filter((y) => y !== x)
        if (x.repeat) d.skip.push(id)
      }, 'Removed from today')
    case 'restore':
      return apply((n) => {
        delete get(n, id).done
        get(n, id).checked = []
        for (const d of Object.values(n.days))
          d.done = d.done.filter((v) => v !== id)
      })
    case 'done':
      if (apply((n) => finish(n, id), 'Completed · Undo to restore'))
        celebrate()
      return
    case 'more':
    case 'less':
      return apply((n, d, x) => {
        x.duration = Math.max(1, x.duration + (a === 'more' ? 15 : -15))
      })
    case 'time':
      return form(
        'Set start time',
        '<label>Start<input name="at" required type="time" value="' +
          formatMinute(
            segs().find((x) => x.id === id)?.start ??
              Math.max(s.start, Math.min(minute(), s.end - 1)),
          ) +
          '"></label>',
        (f) => apply((n) => move(n, id, toMinute(f.get('at')))),
      )
    case 'start':
      if (!item) return toast('Select a cube first.')
      if (apply((n) => startNow(n, id), 'Started now'))
        $('#lane').scrollTop = Math.max(0, (minute() - s.start) * 2)
      return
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
    case 'fontup':
    case 'fontdown':
      fontSize = Math.max(
        10,
        Math.min(24, fontSize + (a === 'fontup' ? 1 : -1)),
      )
      localStorage.setItem('cubeFont', fontSize)
      break
    case 'zoomin':
    case 'zoomout':
      zoom = Math.min(1.7, Math.max(0.65, zoom + (a === 'zoomin' ? 0.1 : -0.1)))
      localStorage.setItem('cubeZoom', zoom)
      break
  }
  render()
}
let lastTap, tapTime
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
  g.reason = null
  const ghost = $('#ghost'),
    over = document.elementFromPoint(e.clientX, e.clientY)
  if (board) {
    if (!g.copy) {
      const rect = g.source.getBoundingClientRect()
      g.copy = g.source.cloneNode(true)
      g.copy.removeAttribute('data-cube')
      g.copy.removeAttribute('tabindex')
      g.copy.classList.add('carried')
      g.copy.inert = true
      g.copy.style.zoom = zoom
      g.copy.style.width = rect.width / zoom + 'px'
      g.copy.style.height = rect.height / zoom + 'px'
      g.dx = g.x - rect.left
      g.dy = g.y - rect.top
      document.body.append(g.copy)
      g.source.classList.add('lifting')
    }
    g.copy.style.left = (e.clientX - g.dx) / zoom + 'px'
    g.copy.style.top = (e.clientY - g.dy) / zoom + 'px'
  }
  ghost.hidden = false
  ghost.className = ''
  ghost.style.left =
    Math.max(4, Math.min(innerWidth - 260, e.clientX + 14)) + 'px'
  ghost.style.top = Math.min(innerHeight - 65, e.clientY + 18) + 'px'
  if (board) {
    const rect = g.copy.getBoundingClientRect()
    ghost.style.left = Math.max(4, Math.min(innerWidth - 180, rect.left)) + 'px'
    ghost.style.top =
      (rect.bottom + 58 < innerHeight
        ? rect.bottom + 10
        : Math.max(4, rect.top - 58)) + 'px'
  }
  ghost.textContent = board ? 'Drop in a bucket' : 'Release outside to cancel'
  const lane = $('#lane'),
    zone = over?.closest('[data-zone]')?.dataset.zone
  let fn
  if (board) {
    document.querySelectorAll('.aim').forEach((x) => x.classList.remove('aim'))
    if (zone === 'remove' && !g.item && !get(s, g.id).done)
      fn = (n) => choose(n, g.id)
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
    g.complete = zone === 'restore' && !!fn
    if (fn) {
      over.closest('[data-zone]').classList.add('aim')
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
      !g.item.fixed &&
      !g.item.kind
    ) {
      g.fn = (n) => unschedule(n, g.id)
      ghost.textContent = 'Return to Today’s cubes'
    }
    return
  }
  const delta = Math.round((dy + lane.scrollTop - g.scroll) / 30) * 15
  if (g.item?.fixed) {
    g.reason = ghost.textContent = 'Locked · Edit the repeat to change time'
    return
  }
  // Measure against the actual grid, including any scroll during the gesture.
  // A running block may start far above the visible lane. Grab it at the cursor.
  const gridY = e.clientY - $('#track').getBoundingClientRect().top - g.offset
  const at = s.start + snapMinute(gridY / 2)
  if (g.resize)
    fn = (n) => {
      const x = day(n).items.find((y) => y.id === g.id)
      x.duration = Math.max(15, x.duration + (g.upper ? -delta : delta))
    }
  else {
    const target = g.swap
      ? segs().find(
          (y) => !y.fixed && y.id !== g.id && y.start <= at && at < y.end,
        )
      : null
    fn = (n) => move(n, g.id, at, target?.id)
  }
  const token = [g.resize ? delta : at, g.cube, g.swap].join(',')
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
    g.reason = ghost.textContent = err.message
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
    source: el,
    cube: !!el.dataset.cube,
    resize: e.target.classList.contains('resize'),
    upper: e.target.classList.contains('upper'),
    swap: !el.dataset.cube && e.shiftKey,
    item,
    offset:
      el.dataset.cube ||
      el.getBoundingClientRect().top < $('#lane').getBoundingClientRect().top
        ? 0
        : e.clientY - el.getBoundingClientRect().top + 1,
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
  g.copy?.remove()
  g.source.classList.remove('lifting')
  $('#ghost').hidden = true
  if (main.hasPointerCapture(g.pointer)) main.releasePointerCapture(g.pointer)
  if (cancel) {
    render()
    return
  }
  suppress = Date.now() + 150
  if (!g.moving) {
    suppress = 0
    if (lastTap === g.id && Date.now() - tapTime < 450) {
      lastTap = null
      editor(g.id)
      return
    }
    lastTap = g.id
    tapTime = Date.now()
    if (g.cube) {
      selected = g.id
      render()
    } else {
      selected = g.id
      render()
      if (innerWidth < 701) $('#details').scrollIntoView({ behavior: 'smooth' })
    }
    return
  }
  if (g.fn) {
    selected = g.id
    if (commit(g.fn)) {
      if (g.complete) celebrate()
      return
    } else {
      render()
      return
    }
  }
  render()
  toast(g.reason || 'Drop cancelled · Schedule unchanged')
}
main.onpointerup = (e) => {
  if (drag?.pointer === e.pointerId) {
    preview(e)
    endDrag(false)
  }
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
      if (x.fixed) throw Error('Locked. Edit the repeat time first.')
      if (e.shiftKey) x.duration = Math.max(15, x.duration + delta)
      else move(n, id, segs().find((x) => x.id === id).start + delta)
    })
    $('[data-block="' + id + '"]')?.focus()
  }
}
main.onchange = (e) => {
  const { id, value } = e.target
  if (e.target.dataset.check) {
    let complete = false
    const ok = commit((n) => {
      const t = get(n, e.target.dataset.check)
      complete = saveSteps(
        n,
        t,
        stepsOf(t).map((text, i) => ({
          text,
          checked: i === +value ? e.target.checked : checksOf(t).includes(i),
        })),
      )
    })
    if (ok && complete) celebrate()
    if (!ok) render()
    return
  }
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
$('#add').onclick = () => {
  board = true
  render()
  editor()
}
$('#widthMode').onclick = () => {
  const narrow = document.body.classList.toggle('narrow')
  $('#widthMode').textContent = narrow ? 'Wide' : 'Narrow'
  window.desktop?.setWide?.(!narrow)
}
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
  if (
    s.alerts !== false &&
    window.AudioContext &&
    (!audio || audio.state === 'suspended')
  ) {
    audio ??= new AudioContext()
    audio.resume()
  }
})
const poses = [
  'mascot-01-hello.png',
  'mascot-08-thinking.png',
  'mascot-17-sleeping.png',
  'mascot-19-jetpack-flying.png',
  'mascot-03-celebrate.png',
]
function animateAlo() {
  const a = active(),
    i =
      a && a.end - minute() <= 5
        ? 3
        : !a
          ? 2
          : Math.floor(Date.now() / 8000) % 2
  const img = $('.alo')
  if (!img) return
  const line = [
    'You’ve got this!',
    'One cube at a time.',
    'Wake me for the next one.',
    'Final stretch!',
  ][i]
  img.src = poses[i]
  img.title = line
  img.className = 'alo pose' + i
  if ($('#quip')) $('#quip').textContent = line
}
setInterval(animateAlo, 8000)
function celebrate() {
  const el = document.createElement('div')
  el.className = 'party'
  el.innerHTML =
    '<img src="' + poses[4] + '" alt="ALO celebrates"><b>Cube complete!</b>'
  document.body.append(el)
  for (let i = 0; i < 36; i++) {
    const f = document.createElement('i'),
      angle = i * 2.4,
      r = 25 + Math.random() * 48
    f.style.cssText =
      'position:absolute;left:' +
      [22, 50, 78][i % 3] +
      '%;top:' +
      (i % 3 === 1 ? 23 : 42) +
      '%;width:4px;height:4px;border-radius:50%;background:' +
      ['#ff5a36', '#ffd23f', '#12d6f5', '#7b3fe4'][i % 4]
    el.append(f)
    f.animate(
      [
        { transform: 'scale(0)' },
        {
          transform:
            'translate(' +
            r * Math.cos(angle) +
            'px,' +
            r * Math.sin(angle) +
            'px) rotate(300deg)',
        },
        {
          transform:
            'translate(' +
            1.3 * r * Math.cos(angle) +
            'px,' +
            (38 + r * Math.sin(angle)) +
            'px) rotate(650deg)',
          opacity: 0,
        },
      ],
      { duration: 850, delay: (i % 3) * 115, fill: 'both' },
    )
  }
  setTimeout(() => el.remove(), 1450)
  if (s.music !== false)
    try {
      audio ??= new AudioContext()
      audio.resume()
      ;[523, 659, 784, 1047, 784, 1175, 1047].forEach((hz, i) => {
        const o = audio.createOscillator(),
          g = audio.createGain(),
          t = audio.currentTime + i * 0.135
        o.frequency.value = hz
        o.connect(g).connect(audio.destination)
        g.gain.setValueAtTime(0.075, t)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42)
        o.start(t)
        o.stop(t + 0.45)
      })
    } catch {}
}
const hints = {
  empty:
    'Return all cubes to Tasks and skip today’s repeats. Future repeats stay saved.',
  start: 'Start the selected cube now and shift flexible work around it.',
  voice: 'Dictate a task title with your microphone',
  new: 'Create a new task cube',
  fontup: 'Increase cube text size',
  fontdown: 'Decrease cube text size',
  zoomout: 'Make cubes smaller',
  zoomin: 'Make cubes larger',
  add: 'Add this cube to today from the current time',
  remove: 'Remove from today',
  done: 'Complete this task and celebrate',
  delete: 'Delete this task and its entire schedule',
  auto: 'Arrange only today’s selected work from now onward',
  more: 'Add 15 minutes',
  less: 'Shorten by 15 minutes',
  gap: 'Insert a 15-minute break after this cube',
  restore: 'Return this cube to the bucket',
  close: 'Close without saving',
  now: 'Scroll to the current time',
  tasks: 'Choose today’s cubes',
  plan: 'Organize today’s cubes on the timeline',
  filter: 'Filter the task bucket',
  view: 'Switch between cubes and a list',
}
function tips() {
  document.querySelectorAll('button:not([title])').forEach((b) => {
    b.title = hints[b.dataset.act || b.id] || b.textContent.trim()
    if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', b.title)
  })
  for (const el of document.querySelectorAll('input,select,textarea')) {
    const l = el.closest('label')
    const msg =
      {
        fixed:
          'Locked at this time. Other tasks split around it. Edit its time here to move it.',
        repeat: 'Repeat on the weekdays you select, at your chosen time.',
        gap: 'Minutes between flexible tasks',
        from: 'Start of working hours',
        to: 'End of working hours',
        days: 'Include this weekday',
        at: 'Preferred start time',
        project: 'Choose a project',
        sort: 'Sort the bucket',
      }[el.name || el.id] || l?.innerText.trim()
    if (msg) {
      el.title = msg
      if (l) l.title = msg
    }
  }
}
new MutationObserver(tips).observe(document.body, {
  childList: true,
  subtree: true,
})
tips()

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
