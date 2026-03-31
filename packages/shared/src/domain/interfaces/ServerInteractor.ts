export interface ServerStatus {
  online: boolean
  players?: number
  maxPlayers?: number
}

export interface ServerInteractor {
  readonly id: string
  readonly displayName: string

  getStatus(): Promise<ServerStatus>
  uploadServerMods(zipPath: string, onProgress?: (pct: number) => void): Promise<void>
  updateModLoader(loaderId: string, version: string): Promise<void>
  restart(): Promise<void>
}
