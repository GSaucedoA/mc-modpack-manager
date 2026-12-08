import { app, BrowserWindow, ipcMain, type WebContents } from 'electron'
import { join } from 'path'
import type { GameProcess } from '@mc-modpack-manager/shared'
import { LaunchGameError, LaunchGameUseCase, type SessionPort } from '../application/LaunchGameUseCase'
import { AccountError } from '../application/ManageAccountsUseCase'
import { MinecraftAuthError } from '../infrastructure/accounts/microsoft/errors'
import { accountsUseCase } from './account.ipc'
import { InstalledPackStore } from '../infrastructure/instance/InstalledPackStore'
import { XmclGameInstaller } from '../infrastructure/game-launcher/XmclGameInstaller'
import { XmclGameLauncher } from '../infrastructure/game-launcher/XmclGameLauncher'
import { JavaRuntimeInstaller, JavaRuntimeInstallError } from '../infrastructure/java/JavaRuntimeInstaller'
import { modLoaders } from '../infrastructure/mod-loaders/registry'
import { OfflineAccountProvider } from '../infrastructure/accounts/OfflineAccountProvider'
import { IPC } from './types'
import type { GameExitEvent, GameLogEvent, GameStageEvent, LaunchGameIpcParams, LaunchGameIpcResult } from './types'

const LOG_FLUSH_MS = 250
const CRASH_TAIL_LINES = 60

// Carpeta compartida por todas las instancias: versions/, libraries/, assets/
const minecraftRoot = (): string => join(app.getPath('userData'), 'minecraft')
const runtimesRoot = (): string => join(app.getPath('userData'), 'runtimes')

const running = new Map<string, number>()

type SessionSource = { provider: SessionPort; accountId: string }

/**
 * La cuenta activa de Ajustes. Sin cuentas, en desarrollo se usa una offline "Dev"
 * (MCMM_DEV_USERNAME) para poder probar sin login; en la app empaquetada hay que iniciar sesión.
 */
async function resolveAccount(): Promise<SessionSource | null> {
  const { activeAccountId } = await accountsUseCase().overview()
  if (activeAccountId) return { provider: accountsUseCase(), accountId: activeAccountId }
  if (app.isPackaged) return null

  const provider = new OfflineAccountProvider(process.env['MCMM_DEV_USERNAME'] ?? 'Dev')
  const account = await provider.login()
  return { provider, accountId: account.id }
}

function buildUseCase(accounts: SessionPort): LaunchGameUseCase {
  const root = minecraftRoot()
  return new LaunchGameUseCase(
    new InstalledPackStore(),
    new XmclGameInstaller(root),
    new JavaRuntimeInstaller(runtimesRoot()),
    modLoaders,
    accounts,
    new XmclGameLauncher(root),
  )
}

function toErrorResult(error: unknown): LaunchGameIpcResult {
  if (error instanceof LaunchGameError) return { ok: false, code: error.code, message: error.message }
  if (error instanceof JavaRuntimeInstallError) return { ok: false, code: 'java-unavailable', message: error.message }
  if (error instanceof MinecraftAuthError || error instanceof AccountError) {
    return { ok: false, code: 'account-error', message: error.message }
  }
  return { ok: false, code: 'unknown', message: error instanceof Error ? error.message : String(error) }
}

/** Reenvía el log al renderer en lotes y guarda las últimas líneas para explicar un crash. */
function forwardGameOutput(game: GameProcess, instancePath: string, sender: WebContents, window: BrowserWindow | null): void {
  const tail: string[] = []
  let pending: string[] = []

  const flush = (): void => {
    if (pending.length === 0 || sender.isDestroyed()) return
    const event: GameLogEvent = { instancePath, lines: pending }
    sender.send(IPC.GAME.LOG, event)
    pending = []
  }
  const timer = setInterval(flush, LOG_FLUSH_MS)

  game.onLog(line => {
    pending.push(line)
    tail.push(line)
    if (tail.length > CRASH_TAIL_LINES) tail.shift()
  })

  game.onExit(code => {
    clearInterval(timer)
    flush()
    running.delete(instancePath)
    if (window && !window.isDestroyed() && window.isMinimized()) window.restore()
    if (!sender.isDestroyed()) {
      const event: GameExitEvent = { instancePath, code, lastLines: tail }
      sender.send(IPC.GAME.EXIT, event)
    }
  })
}

function applyAfterLaunch(action: LaunchGameIpcParams['settings']['afterLaunch'], window: BrowserWindow | null): void {
  if (action === 'minimize') window?.minimize()
  if (action === 'close') app.quit()
}

export function registerGameIpcHandlers(): void {
  ipcMain.handle(IPC.GAME.LAUNCH, async (event, params: LaunchGameIpcParams): Promise<LaunchGameIpcResult> => {
    const { instancePath, settings } = params
    if (running.has(instancePath)) {
      return { ok: false, code: 'already-running', message: 'Minecraft ya se está ejecutando con este pack.' }
    }

    const account = await resolveAccount()
    if (!account) {
      return { ok: false, code: 'account-required', message: 'Para jugar, inicia sesión con tu cuenta de Microsoft en Ajustes › Cuentas de Minecraft.' }
    }

    const sender = event.sender
    const window = BrowserWindow.fromWebContents(sender)
    try {
      const game = await buildUseCase(account.provider).execute({
        instancePath,
        accountId: account.accountId,
        settings,
        joinServer: params.joinServer,
        detached: settings.afterLaunch === 'close',
        onStage: stage => {
          const stageEvent: GameStageEvent = { instancePath, stage }
          if (!sender.isDestroyed()) sender.send(IPC.GAME.STAGE, stageEvent)
        },
      })
      running.set(instancePath, game.pid)
      forwardGameOutput(game, instancePath, sender, window)
      applyAfterLaunch(settings.afterLaunch, window)
      return { ok: true, pid: game.pid }
    } catch (error) {
      console.error('Error al lanzar Minecraft:', error)
      return toErrorResult(error)
    }
  })
}
