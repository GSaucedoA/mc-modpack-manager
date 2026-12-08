import { existsSync } from 'fs'
import { MinecraftFolder, Version } from '@xmcl/core'
import { getVersionList, installDependencies, installVersion } from '@xmcl/installer'
import { downloadDispatcher } from '../net/download-dispatcher'

export class UnknownGameVersionError extends Error {
  constructor(readonly gameVersion: string) {
    super(`Mojang no publica la versión de Minecraft ${gameVersion}`)
    this.name = 'UnknownGameVersionError'
  }
}

export interface VanillaRequirements {
  /** Runtime de Java que pide Mojang, ej. "java-runtime-delta" */
  javaComponent: string
  javaMajor: number
}

/**
 * Instala en una carpeta raíz compartida (versions/, libraries/, assets/) lo que necesita
 * cualquier instancia: así dos packs con la misma versión no descargan todo dos veces.
 */
export class XmclGameInstaller {
  private readonly folder: MinecraftFolder

  constructor(readonly minecraftRoot: string) {
    this.folder = MinecraftFolder.from(minecraftRoot)
  }

  async ensureVanilla(gameVersion: string): Promise<VanillaRequirements> {
    if (!this.isVanillaInstalled(gameVersion)) {
      const list = await getVersionList()
      const meta = list.versions.find(v => v.id === gameVersion)
      if (!meta) throw new UnknownGameVersionError(gameVersion)
      await installVersion(meta, this.minecraftRoot, { dispatcher: downloadDispatcher })
    }

    const resolved = await Version.parse(this.minecraftRoot, gameVersion)
    return {
      javaComponent: resolved.javaVersion.component,
      javaMajor: resolved.javaVersion.majorVersion,
    }
  }

  /** Librerías y assets de la versión final (incluye las heredadas de vanilla). */
  async ensureDependencies(versionId: string): Promise<void> {
    const resolved = await Version.parse(this.minecraftRoot, versionId)
    await installDependencies(resolved, { dispatcher: downloadDispatcher })
  }

  private isVanillaInstalled(gameVersion: string): boolean {
    return existsSync(this.folder.getVersionJson(gameVersion)) && existsSync(this.folder.getVersionJar(gameVersion))
  }
}
