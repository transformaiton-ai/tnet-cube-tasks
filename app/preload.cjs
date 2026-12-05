const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('desktop', {
  read: () => ipcRenderer.sendSync('read'),
  save: (data, revision) => ipcRenderer.sendSync('save', data, revision),
})
