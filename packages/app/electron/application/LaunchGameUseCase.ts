import type {
  AccountProvider,
  GameLauncher,
  GameProcess,
  LaunchSettings,
  ModLoader,
  ModLoaderVersion,
  PackTarget,
} from '@mc-modpack-manager/shared'

// ─── Puertos ──────────────────────────────────────────────────────────────────

export interface InstalledPackPort {
  read(instancePath: string): Promise<{ target: PackTarget; serverAddress: string } | null>
}

export interface GameInstallerPort {
  readonly minecraftRoot: string
  ensureVanilla(gameVersion: string): Promise<{ javaComponent: string; javaMajor: number }>
  ensureDependencies(versionId: string): Promise<void>
}

/** Cualquier AccountProvider sirve; solo hace falta poder pedir una sesión */
export type SessionPort = Pick<AccountProvider, 'getSession'>

export interface JavaRuntimePort {
  ensure(component: string): Promise<string>
}

// ─── Tipos ────────────────────────────────────────────────────────────────────

export type LaunchStage = 'minecraft' | 'java' | 'loader' | 'libraries' | 'account' | 'launching'

export interface LaunchGameParams {
  instancePath: string
  accountId: string
  settings: LaunchSettings
  /** Entrar directo al servidor del pack al terminar de cargar */
  joinServer: boolean
  /** El proceso del juego debe sobrevivir si la app se cierra */
  detached?: boolean
  onStage?: (stage: LaunchStage) => void
}

export type LaunchGameErrorCode = 'pack-not-installed' | 'loader-unsupported' | 'account-not-verified'

export class LaunchGameError extends Error {
  constructor(
    readonly code: LaunchGameErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'LaunchGameError'
  }
}

const VANILLA_LOADER_ID = 'vanilla'

// ─── Use case ─────────────────────────────────────────────────────────────────

export class LaunchGameUseCase {
  constructor(
    private readonly installedPacks: InstalledPackPort,
    private readonly installer: GameInstallerPort,
    private readonly javaRuntime: JavaRuntimePort,
    private readonly loaders: ModLoader[],
    private readonly accounts: SessionPort,
    private readonly gameLauncher: GameLauncher,
  ) {}

  async execute(params: LaunchGameParams): Promise<GameProcess> {
    const { instancePath, settings, onStage } = params

    const installed = await this.installedPacks.read(instancePath)
    if (!installed) {
      throw new LaunchGameError('pack-not-installed', 'El pack no está instalado en esta instancia. Actualízalo antes de jugar.')
    }
    const { target } = installed

    // La compra se comprueba antes de descargar o lanzar nada del juego
    onStage?.('account')
    const session = await this.accounts.getSession(params.accountId)
    if (session.account.type !== 'microsoft' || !session.account.ownsGame) {
      throw new LaunchGameError('account-not-verified', 'Para jugar hace falta una cuenta de Microsoft con Minecraft: Java Edition.')
    }

    onStage?.('minecraft')
    const vanilla = await this.installer.ensureVanilla(target.gameVersion)

    onStage?.('java')
    const javaPath = await this.resolveJava(settings, vanilla.javaComponent)

    const versionId = await this.ensureLoader(target, javaPath, onStage)

    onStage?.('libraries')
    await this.installer.ensureDependencies(versionId)

    onStage?.('launching')
    return this.gameLauncher.launch({
      instancePath,
      versionId,
      session,
      javaPath,
      settings,
      ...(params.joinServer && installed.serverAddress ? { quickPlayServer: installed.serverAddress } : {}),
      ...(params.detached ? { detached: true } : {}),
    })
  }

  private async resolveJava(settings: LaunchSettings, javaComponent: string): Promise<string> {
    if (settings.javaMode === 'system') return settings.systemJavaPath ?? 'java'
    return this.javaRuntime.ensure(javaComponent)
  }

  /** Instala el loader si falta y devuelve el id de versión que hay que lanzar. */
  private async ensureLoader(
    target: PackTarget,
    javaPath: string,
    onStage?: (stage: LaunchStage) => void,
  ): Promise<string> {
    if (target.loader.id === VANILLA_LOADER_ID) return target.gameVersion

    const loader = this.loaders.find(l => l.id === target.loader.id)
    if (!loader) {
      throw new LaunchGameError('loader-unsupported', `El loader "${target.loader.id}" todavía no está soportado.`)
    }

    const version: ModLoaderVersion = {
      id: `${loader.id}-${target.loader.version}`,
      loaderVersion: target.loader.version,
      gameVersion: target.gameVersion,
      stable: true,
    }
    if (!(await loader.isInstalled(version, this.installer.minecraftRoot))) {
      onStage?.('loader')
      await loader.install(version, this.installer.minecraftRoot, undefined, { javaPath })
    }
    return loader.getVersionId(version)
  }
}
