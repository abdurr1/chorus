const { contextBridge, ipcRenderer } = require('electron')

/**
 * The only thing the renderer may ask of the shell: global shortcut events and
 * a flag for desktop-only styling. No filesystem, no Node.
 */
contextBridge.exposeInMainWorld('chorus', {
  isDesktop: true,
  platform: process.platform,
  onHotkey: (handler) => {
    if (typeof handler !== 'function') return () => {}
    const listener = (_event, key) => handler(key)
    ipcRenderer.on('chorus:hotkey', listener)
    return () => ipcRenderer.removeListener('chorus:hotkey', listener)
  },
})
