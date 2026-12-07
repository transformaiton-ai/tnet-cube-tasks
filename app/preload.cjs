const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('desktop', {
  setWide: (wide) => ipcRenderer.send('cube:width', wide),
  windows: process.platform === 'win32',
  dictate: () => ipcRenderer.send('dictate'),
  read: () => ipcRenderer.sendSync('read'),
  save: (data, revision) => ipcRenderer.sendSync('save', data, revision),
})

// This isolated preload owns the button. Page scripts never supply a download URL.
window.addEventListener('DOMContentLoaded', () => {
  const footer = document.querySelector('footer.tnet,footer')
  if (!footer || footer.querySelector('#tnet-update')) return
  const button = document.createElement('button')
  button.id = 'tnet-update'
  button.type = 'button'
  const label = 'UPDATE TO LATEST'
  button.textContent = label
  button.title = 'Check GitHub for a newer version'
  button.style.cssText =
    'display:inline-flex;align-items:center;justify-content:center;flex:none;white-space:nowrap;cursor:pointer;app-region:no-drag;-webkit-app-region:no-drag;background:#8fe3f2;color:#1e1b3a;border:1px solid #1e1b3a;border-radius:7px;font:700 10px/1.2 system-ui;letter-spacing:.04em;padding:5px 10px;min-height:26px;width:auto;height:auto'
  footer.insertBefore(button, footer.lastElementChild)
  let checking = false
  async function check(manual) {
    if (checking) return
    checking = true
    const previous = button.textContent
    if (manual) {
      button.disabled = true
      button.textContent = 'Checking…'
    }
    try {
      const version = await ipcRenderer.invoke('tnet:update', manual)
      button.textContent = label
      button.title = version
        ? 'Install version ' + version
        : 'Check GitHub for a newer version'
      button.style.background = version ? '#ffd23f' : '#8fe3f2'
    } catch {
      button.textContent = previous
    } finally {
      button.disabled = false
      checking = false
    }
  }
  button.addEventListener('click', () => check(true))
  setTimeout(() => check(false), 12000)
  setInterval(() => check(false), 86400000)
})
