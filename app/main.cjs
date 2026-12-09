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
      backgroundColor: '#fff6ea',
      icon: join(__dirname, 'build/icon.png'),
      webPreferences: {
        backgroundThrottling: false,
        autoplayPolicy: 'no-user-gesture-required',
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
          'https://www.transformaiton.net/tools/tnet-cubetasks',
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
    // Use the monitor's work area while keeping the standard window controls.
    win.maximize()
    ipcMain.on('cube:width', (e, wide) => {
      if (e.sender !== win.webContents || typeof wide !== 'boolean') return
      if (wide) win.maximize()
      else {
        win.unmaximize()
        const { width, height } = require('electron').screen.getDisplayMatching(
          win.getBounds(),
        ).workAreaSize
        win.setSize(
          Math.min(1450, Math.floor(width * 0.88)),
          Math.min(940, Math.floor(height * 0.9)),
        )
        win.center()
      }
    })
    win.loadFile(join(__dirname, 'index.html'))
  })
}
// Windows voice typing (Win + H). Keep keyboard focus on the task title.
ipcMain.on('dictate', (e) => {
  if (
    process.platform !== 'win32' ||
    e.sender !== win?.webContents ||
    !win.isFocused()
  )
    return
  const script = `Add-Type -Name Keys -Namespace Cube -MemberDefinition '[System.Runtime.InteropServices.DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, System.UIntPtr extra); [System.Runtime.InteropServices.DllImport("user32.dll")] public static extern System.IntPtr GetForegroundWindow();'
 if ([Cube.Keys]::GetForegroundWindow().ToInt64() -eq ${win.getNativeWindowHandle().readUInt32LE(0)}) {
 foreach($k in 91,72){[Cube.Keys]::keybd_event($k,0,0,[UIntPtr]::Zero)}
 foreach($k in 72,91){[Cube.Keys]::keybd_event($k,0,2,[UIntPtr]::Zero)}
 }`
  require('node:child_process').execFile(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-Command', script],
    { windowsHide: true },
    () => {},
  )
})

require('./updater.cjs').install(
  () => win,
  () => false,
)
