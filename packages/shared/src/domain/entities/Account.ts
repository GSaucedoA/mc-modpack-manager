export type AccountType = 'microsoft' | 'offline'

export interface Account {
  id: string
  type: AccountType
  username: string
  /** UUID del perfil de Minecraft, sin guiones */
  uuid: string
  ownsGame: boolean
}

export interface AccountSession {
  account: Account
  /** Nunca debe salir del proceso main */
  accessToken: string
  /** Epoch en milisegundos */
  expiresAt: number
}
