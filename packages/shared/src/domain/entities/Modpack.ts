export interface Modpack {
  id: string
  name: string
  /** Dueño del repo en GitHub (usuario u organización) */
  repoOwner: string
  /** Nombre del repo en GitHub */
  repoName: string
  instancePath: string
  currentPackVersion: string
  /** ID del launcher seleccionado por el usuario */
  launcherId?: string
  /** Ruta personalizada de los datos del launcher (ej. .minecraft) */
  launcherDataPath?: string
  /** ID del perfil en el launcher */
  launcherProfileId?: string
}
