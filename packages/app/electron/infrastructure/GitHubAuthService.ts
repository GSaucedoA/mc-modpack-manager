import { randomBytes } from 'crypto'
import { createServer } from 'http'
import type { IncomingMessage, ServerResponse } from 'http'
import { shell } from 'electron'
import axios from 'axios'

export interface OAuthConfig {
  clientId: string
  clientSecret: string
  port: number
}

export class GitHubAuthService {
  private config: OAuthConfig

  constructor(config: OAuthConfig) {
    this.config = config
  }

  async login(): Promise<string> {
    const { clientId, clientSecret, port } = this.config
    const redirectUri = `http://localhost:${port}/callback`
    // state aleatorio: solo se acepta la respuesta del login que abrió esta app
    const state = randomBytes(16).toString('hex')
    const authUrl = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=repo&state=${state}`

    return new Promise((resolve, reject) => {
      const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
        const url = new URL(req.url || '', `http://localhost:${port}`)

        if (url.pathname === '/callback') {
          const code = url.searchParams.get('code')

          if (url.searchParams.get('state') !== state) {
            this.sendResponse(res, 'Error: la respuesta de GitHub no corresponde a este inicio de sesión.', false)
            reject(new Error('Parámetro state inválido.'))
            return
          }

          if (!code) {
            this.sendResponse(res, 'Error: No se recibió el código de autorización.', false)
            reject(new Error('Código de autorización no encontrado.'))
            return
          }

          try {
            // Intercambiar código por token
            const tokenResponse = await axios.post(
              'https://github.com/login/oauth/access_token',
              {
                client_id: clientId,
                client_secret: clientSecret,
                code: code,
                redirect_uri: redirectUri,
              },
              {
                headers: {
                  Accept: 'application/json',
                },
              }
            )

            const accessToken = tokenResponse.data.access_token

            if (accessToken) {
              this.sendResponse(res, '¡Autenticación exitosa! Ya puedes cerrar esta ventana y volver a la aplicación.', true)
              resolve(accessToken)
            } else {
              this.sendResponse(res, 'Error al obtener el token de acceso.', false)
              reject(new Error('Token de acceso no recibido de GitHub.'))
            }
          } catch (error) {
            this.sendResponse(res, 'Error durante el intercambio de tokens.', false)
            reject(error)
          } finally {
            // Cerrar el servidor después de procesar el callback
            setTimeout(() => server.close(), 2000)
          }
        } else {
          res.statusCode = 404
          res.end('Not Found')
        }
      })

      server.listen(port, '127.0.0.1', () => {
        console.log(`Servidor de autenticación escuchando en el puerto ${port}`)
        shell.openExternal(authUrl)
      })

      server.on('error', (err) => {
        reject(err)
      })
    })
  }

  private sendResponse(res: ServerResponse, message: string, isSuccess: boolean): void {
    const color = isSuccess ? '#4ade80' : '#f87171'
    const html = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <title>Autenticación - MCModPackManager</title>
        <style>
          body { font-family: sans-serif; background: #0d1117; color: white; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
          .card { background: #161b22; padding: 2rem; border-radius: 1rem; border: 1px solid #30363d; text-align: center; max-width: 400px; }
          h1 { color: ${color}; }
          p { color: #8b949e; line-height: 1.5; }
        </style>
      </head>
      <body>
        <div class="card">
          <h1>${isSuccess ? '¡Conectado!' : 'Error'}</h1>
          <p>${message}</p>
        </div>
      </body>
      </html>
    `
    res.setHeader('Content-Type', 'text/html')
    res.end(html)
  }
}
