import type { ModLoader, ModLoaderVersion } from '@mc-modpack-manager/shared'

export interface GameVersionInfo {
  id: string
  /** 'old' agrupa old_beta y old_alpha */
  type: 'release' | 'snapshot' | 'old'
  releaseTime: string
}

export interface GameVersionSourcePort {
  /** Más recientes primero, como las publica Mojang */
  list(): Promise<GameVersionInfo[]>
}

export interface LoaderInfo {
  id: string
  displayName: string
}

export const VANILLA_LOADER: LoaderInfo = { id: 'vanilla', displayName: 'Vanilla (sin loader)' }

export class UnknownLoaderError extends Error {
  constructor(readonly loaderId: string) {
    super(`Loader desconocido: ${loaderId}`)
    this.name = 'UnknownLoaderError'
  }
}

export interface ListGameVersionsParams {
  loaderId: string
  includeSnapshots: boolean
}

export class ListVersionsUseCase {
  constructor(
    private readonly gameVersions: GameVersionSourcePort,
    private readonly loaders: ModLoader[],
  ) {}

  listLoaders(): LoaderInfo[] {
    return [VANILLA_LOADER, ...this.loaders.map(l => ({ id: l.id, displayName: l.displayName }))]
  }

  /** Versiones de Minecraft que se pueden elegir con ese loader. */
  async listGameVersions(params: ListGameVersionsParams): Promise<GameVersionInfo[]> {
    const all = await this.gameVersions.list()
    const visible = all.filter(v => v.type === 'release' || (params.includeSnapshots && v.type === 'snapshot'))
    if (params.loaderId === VANILLA_LOADER.id) return visible

    const supported = new Set(await this.findLoader(params.loaderId).listSupportedGameVersions())
    return visible.filter(v => supported.has(v.id))
  }

  async listLoaderVersions(loaderId: string, gameVersion: string): Promise<ModLoaderVersion[]> {
    if (loaderId === VANILLA_LOADER.id) return []
    return this.findLoader(loaderId).listVersions(gameVersion)
  }

  private findLoader(loaderId: string): ModLoader {
    const loader = this.loaders.find(l => l.id === loaderId)
    if (!loader) throw new UnknownLoaderError(loaderId)
    return loader
  }
}
