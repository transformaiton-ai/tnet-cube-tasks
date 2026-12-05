const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os')
const root = path.join(os.homedir(), '.tnet-cube-tasks')
const file = path.join(root, 'tasks.json')
function read() {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (e) {
    if (e.code === 'ENOENT') return null
    throw e
  }
}
function save(data, revision) {
  fs.mkdirSync(root, { recursive: true, mode: 0o700 })
  const lock = file + '.lock',
    tmp = file + '.' + process.pid + '.tmp'
  const fd = fs.openSync(lock, 'wx', 0o600)
  try {
    if ((read()?.revision ?? 0) !== revision || data.revision !== revision + 1)
      return false
    fs.writeFileSync(tmp, JSON.stringify(data), { mode: 0o600 })
    fs.renameSync(tmp, file)
    return true
  } finally {
    fs.closeSync(fd)
    fs.unlinkSync(lock)
  }
}
module.exports = { read, save }
