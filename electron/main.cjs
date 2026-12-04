const {
  app,
  BrowserWindow,
  Menu,
  desktopCapturer,
  globalShortcut,
  session,
  shell,
} = require('electron')
const path = require('node:path')
const fs = require('node:fs')
const http = require('node:http')
const os = require('node:os')

// Windows 11 22H2+ can draw a real system material behind the window (mica).
// Older builds keep the flat dark fallback, so nothing depends on it.
const supportsMica =
  process.platform === 'win32' && Number(os.release().split('.')[2] ?? 0) >= 22000

/**
 * Serves the built studio on loopback so media capture gets a secure context.
 * The port stays fixed between launches: localStorage is keyed by origin, so a
 * random port would drop the license, EQ curves and snapshots on every start.
 */
const PORT = 41920
const TYPES = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' }

function sendIndex(res) {
  fs.readFile(path.join(app.getAppPath(), 'dist', 'index.html'), (error, html) => {
    if (error) {
      res.writeHead(404).end('not found')
      return
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(html)
  })
}

function send(res, file) {
  fs.readFile(file, (error, data) => {
    if (error) {
      sendIndex(res)
      return
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'text/html; charset=utf-8' })
    res.end(data)
  })
}

function listen(server, port) {
  return new Promise((resolve, reject) => {
    const onListening = () => {
      server.off('error', onError)
      resolve(true)
    }
    const onError = (error) => {
      server.off('listening', onListening)
      if (error.code === 'EADDRINUSE') resolve(false)
      else reject(error)
    }
    server.once('listening', onListening)
    server.once('error', onError)
    server.listen(port, '127.0.0.1')
  })
}

async function startServer() {
  const dist = path.join(app.getAppPath(), 'dist')
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname)
    const file = path.join(dist, pathname)
    // '/', unknown assets and anything escaping dist all get the app shell
    if (pathname.endsWith('/') || !file.startsWith(dist + path.sep)) sendIndex(res)
    else send(res, file)
  })
  // only another app squatting on the port forces a new origin
  if (!(await listen(server, PORT))) await listen(server, 0)
  return server.address().port
}

let mainWindow = null

// One instance only: a second window would bind the next free port and land on a
// different origin, which means empty localStorage (no license, no snapshots).
const primary = app.requestSingleInstanceLock()
if (!primary) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.show()
    mainWindow.focus()
  })
}

app.whenReady().then(async () => {
  if (!primary) return
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: 'Chorus',
        submenu: [
          { role: 'reload' },
          { role: 'toggleDevTools' },
          { type: 'separator' },
          { role: 'quit' },
        ],
      },
      {
        label: 'View',
        submenu: [
          { role: 'resetZoom' },
          { role: 'zoomIn' },
          { role: 'zoomOut' },
          { type: 'separator' },
          { role: 'togglefullscreen' },
        ],
      },
    ]),
  )

  const port = await startServer()
  const origin = `http://127.0.0.1:${port}`

  // microphone + loopback capture for the armed sources
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(['media', 'audioCapture', 'display-capture', 'speaker-selection'].includes(permission))
  })
  session.defaultSession.setPermissionCheckHandler((_wc, permission) =>
    ['media', 'audioCapture', 'display-capture', 'speaker-selection'].includes(permission),
  )

  if (session.defaultSession.setDisplayMediaRequestHandler) {
    session.defaultSession.setDisplayMediaRequestHandler(
      (_request, callback) => {
        desktopCapturer
          .getSources({ types: ['screen'] })
          .then((sources) => {
            callback({ video: sources[0], audio: 'loopback' })
          })
          .catch(() => callback({}))
      },
      { useSystemPicker: true },
    )
  }

  mainWindow = new BrowserWindow({
    width: 1460,
    height: 940,
    minWidth: 1080,
    minHeight: 720,
    backgroundColor: '#0e0c0a',
    roundedCorners: true,
    ...(supportsMica ? { backgroundMaterial: 'mica', visualEffectState: 'active' } : {}),
    title: 'Chorus Studio',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      backgroundThrottling: false,
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  })

  const smoke = process.argv.includes('--smoke-test')
  // ease the window in instead of snapping to full opacity
  mainWindow.once('ready-to-show', () => {
    if (smoke) return
    let step = 0
    mainWindow.setOpacity(0)
    mainWindow.show()
    const fade = setInterval(() => {
      if (!mainWindow || mainWindow.isDestroyed()) {
        clearInterval(fade)
        return
      }
      step += 1
      mainWindow.setOpacity(Math.min(1, step / 10))
      if (step >= 10) clearInterval(fade)
    }, 22)
  })
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  await mainWindow.loadURL(origin)
  // flags the desktop shell so the renderer can lean into the glass treatment
  await mainWindow.webContents
    .executeJavaScript("document.documentElement.classList.add('is-electron')")
    .catch(() => {})

  // transport and profile keys work while a game or another app has focus;
  // Ctrl+Alt is deliberate so typing in other apps is never intercepted
  const hotkeys = { 'Control+Alt+Space': 'space', 'Control+Alt+M': 'm' }
  for (let n = 1; n <= 5; n += 1) hotkeys[`Control+Alt+${n}`] = String(n)
  for (const [accelerator, key] of Object.entries(hotkeys)) {
    try {
      const registered = globalShortcut.register(accelerator, () => {
        if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('chorus:hotkey', key)
      })
      if (!registered) console.warn(`hotkey not available: ${accelerator}`)
    } catch (error) {
      console.warn(`hotkey failed: ${accelerator}`, error)
    }
  }

  if (smoke) {
    try {
      const probe = await mainWindow.webContents.executeJavaScript(`(async () => {
        const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
        const launch = [...document.querySelectorAll('button')].find((b) => /Launch Chorus Studio/.test(b.textContent));
        const landed = !!launch;
        launch?.click();
        await wait(2600);
        const msgs = [];
        return {
          title: document.title,
          landing: landed,
          buttons: document.querySelectorAll('button').length,
          studio: !!document.querySelector('main'),
          heading: document.querySelector('h1')?.textContent ?? null,
          desktop: document.documentElement.classList.contains('is-electron'),
          hotkeys: typeof window.chorus?.onHotkey === 'function',
          msgs,
        };
      })()`)
      fs.writeFileSync(
        path.join(require('node:os').tmpdir(), 'chorus-smoke.txt'),
        `ok title=${probe.title} landing=${probe.landing} studio=${probe.studio} heading=${probe.heading} desktop=${probe.desktop} hotkeys=${probe.hotkeys} buttons=${probe.buttons} port=${port}\n`,
      )
      app.exit(0)
    } catch (error) {
      fs.writeFileSync(
        path.join(require('node:os').tmpdir(), 'chorus-smoke.txt'),
        `fail ${String(error)}\n`,
      )
      app.exit(1)
    }
    return
  }
})

app.on('will-quit', () => globalShortcut.unregisterAll())

app.on('window-all-closed', () => app.quit())
