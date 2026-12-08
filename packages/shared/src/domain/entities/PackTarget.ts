/** Combinación de versión de Minecraft y loader para la que se resuelve e instala un pack. */
export interface PackTarget {
  gameVersion: string
  loader: {
    /** "neoforge" | "forge" | "fabric" | "quilt" | "vanilla" */
    id: string
    version: string
  }
}
