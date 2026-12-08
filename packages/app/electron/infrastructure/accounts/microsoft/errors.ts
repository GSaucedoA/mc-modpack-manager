export type MinecraftAuthErrorCode =
  | 'cancelled'
  | 'no-xbox-account'
  | 'child-account'
  | 'xbox-region-blocked'
  | 'app-not-approved'
  | 'not-owned'
  | 'session-expired'
  | 'unknown'

const MESSAGES: Record<MinecraftAuthErrorCode, string> = {
  cancelled: 'Se canceló el inicio de sesión.',
  'no-xbox-account': 'Esta cuenta de Microsoft no tiene perfil de Xbox. Entra una vez a xbox.com para crearlo y vuelve a intentar.',
  'child-account': 'Es una cuenta de menor de edad: un adulto debe agregarla a una familia de Microsoft para poder jugar.',
  'xbox-region-blocked': 'Xbox Live no está disponible en el país de esta cuenta.',
  'app-not-approved': 'Mojang todavía no aprueba esta app para usar la API de Minecraft. Hasta entonces no se puede iniciar sesión.',
  'not-owned': 'Esta cuenta no tiene Minecraft: Java Edition.',
  'session-expired': 'La sesión expiró. Vuelve a iniciar sesión con Microsoft.',
  unknown: 'No se pudo iniciar sesión con Microsoft.',
}

export class MinecraftAuthError extends Error {
  constructor(
    readonly code: MinecraftAuthErrorCode,
    detail?: string,
  ) {
    super(detail ? `${MESSAGES[code]} (${detail})` : MESSAGES[code])
    this.name = 'MinecraftAuthError'
  }
}
