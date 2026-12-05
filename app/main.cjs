const { app, BrowserWindow, ipcMain, shell } = require('electron')
const { join } = require('node:path'),
  store = require('./store.cjs')
let win
if (
  process.argv.includes('--tnet-uninstall') ||
  (!process.argv.includes('--ozone-platform=headless') &&
    !app.requestSingleInstanceLock())
)
  app.quit()
else {
  app.on('second-instance', () => {
    win?.restore()
    win?.focus()
  })
  app.on('window-all-closed', () => app.quit())
  app.whenReady().then(() => {
    win = new BrowserWindow({
      width: 1450,
      height: 940,
      minWidth: 950,
      minHeight: 680,
      autoHideMenuBar: true,
      backgroundColor: '#070d19',
      icon: join(__dirname, 'build/icon.png'),
      webPreferences: {
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
        preload: join(__dirname, 'preload.cjs'),
      },
    })
    win.webContents.setWindowOpenHandler(({ url }) => {
      if (
        [
          'https://www.transformaiton.net/',
          'https://www.transformaiton.net/tools',
        ].includes(url)
      )
        shell.openExternal(url)
      return { action: 'deny' }
    })
    win.webContents.on('will-navigate', (e) => e.preventDefault())
    ipcMain.on('read', (e) => {
      e.returnValue = store.read()
    })
    ipcMain.on('save', (e, n, r) => {
      try {
        e.returnValue = store.save(n, r)
      } catch {
        e.returnValue = false
      }
    })
    win.loadFile(join(__dirname, 'index.html'))
  })
}
