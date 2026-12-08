export type JavaMode = 'auto' | 'system'

export type AfterLaunchAction = 'minimize' | 'close' | 'none'

export interface LaunchResolution {
  width: number
  height: number
  fullscreen: boolean
}

export interface LaunchSettings {
  minMemoryMb: number
  maxMemoryMb: number
  /** Argumentos JVM extra; se agregan después de los recomendados. */
  jvmArgs: string[]
  resolution?: LaunchResolution
  /** 'auto' descarga el runtime de Mojang adecuado para la versión de Minecraft. */
  javaMode: JavaMode
  /** Ejecutable de Java a usar cuando javaMode es 'system'. Si falta, se usa `java` del PATH. */
  systemJavaPath?: string
  afterLaunch: AfterLaunchAction
}

export const DEFAULT_LAUNCH_SETTINGS: LaunchSettings = {
  minMemoryMb: 1024,
  maxMemoryMb: 6144,
  jvmArgs: [],
  javaMode: 'auto',
  afterLaunch: 'minimize',
}
