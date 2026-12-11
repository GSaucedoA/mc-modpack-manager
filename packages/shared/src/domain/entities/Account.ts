/**
 * Solo existen cuentas de Microsoft. No hay perfiles offline ni con nombre local:
 * para jugar hace falta iniciar sesión y que Minecraft Services confirme que la cuenta tiene el juego.
 */
export type AccountType = 'microsoft'

export interface Account {
  id: string
  type: AccountType
  username: string
  /** UUID del perfil de Minecraft, sin guiones */
  uuid: string
  /** true solo cuando Minecraft Services devolvió el perfil de Java Edition de la cuenta */
  ownsGame: boolean
}

export interface AccountSession {
  account: Account
  /** Nunca debe salir del proceso main */
  accessToken: string
  /** Epoch en milisegundos */
  expiresAt: number
}
