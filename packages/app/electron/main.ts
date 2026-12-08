import * as dotenv from 'dotenv'
import { join } from 'path'

// Cargar variables de entorno lo antes posible
// .env.local (claves de desarrollo, nunca se sube) tiene prioridad sobre .env
dotenv.config({ path: join(__dirname, '../../.env.local') })
dotenv.config({ path: join(__dirname, '../../.env') })

import { app, BrowserWindow, Menu } from 'electron'
import { GitHubAdapter } from './infrastructure/GitHubAdapter'
import { FileSystemAdapter } from './infrastructure/FileSystemAdapter'
import { LoggerService } from './infrastructure/LoggerService'
import { registerGithubIpcHandlers } from './ipc/github.ipc'
import { registerModpackIpcHandlers } from './ipc/modpack.ipc'
import { registerModSourceIpcHandlers } from './ipc/mod-sources.ipc'
import { registerUpdateSystemIpcHandlers } from './ipc/update-system.ipc'
import { registerLauncherIpcHandlers } from './ipc/launcher.ipc'
import { registerSystemIpcHandlers } from './ipc/system.ipc'
import { registerAdminIpcHandlers } from './ipc/admin.ipc'
import { registerAppUpdateIpcHandlers } from './ipc/app-update.ipc'
import { registerGameIpcHandlers } from './ipc/game.ipc'
import { registerVersionsIpcHandlers } from './ipc/versions.ipc'
import { registerAccountIpcHandlers } from './ipc/account.ipc'

// Instancias compartidas de los adaptadores para toda la vida de la app
const githubAdapter = new GitHubAdapter()
const fileSystemAdapter = new FileSystemAdapter()
const logger = new LoggerService(app.getPath('userData'))

function registerIpcHandlers(): void {
  registerGithubIpcHandlers(githubAdapter)
  registerModpackIpcHandlers(githubAdapter, fileSystemAdapter)
  registerModSourceIpcHandlers()
  registerUpdateSystemIpcHandlers()
  registerLauncherIpcHandlers()
  registerSystemIpcHandlers(logger, fileSystemAdapter)
  registerAdminIpcHandlers(githubAdapter, fileSystemAdapter)
  registerAppUpdateIpcHandlers()
  registerGameIpcHandlers()
  registerVersionsIpcHandlers()
  registerAccountIpcHandlers()
}

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1024,
    height: 700,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: join(__dirname, '../preload/preload.js'),
      sandbox: false,
      contextIsolation: true,
    },
    show: false,
    backgroundColor: '#0d1117',
    titleBarStyle: 'default',
  })

  if (!process.env['ELECTRON_RENDERER_URL']) {
    Menu.setApplicationMenu(null)
  }

  win.once('ready-to-show', () => win.show())

  if (process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  registerIpcHandlers()
  createWindow()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})
