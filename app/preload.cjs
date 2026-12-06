const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('desktop', {
  windows: process.platform === 'win32',
  dictate: () => ipcRenderer.send('dictate'),
  read: () => ipcRenderer.sendSync('read'),
  save: (data, revision) => ipcRenderer.sendSync('save', data, revision),
})
