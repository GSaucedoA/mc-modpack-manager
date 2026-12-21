# MCModPackManager

A lightweight, open-source Minecraft: Java Edition launcher built to keep a **private modpack in sync between a small group of friends** who play on the same server.

> NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.

*Versión en español más abajo.*

## What it does

**For players**

- Checks the pack version when the app opens. If there is a new version, the **Play** button becomes **Update** until it is installed. If the check fails, the app says so. A second check right before launching is planned.
- Updates only the mods that changed, verified by hash, after making a backup of the instance.
- Downloads mods from **Modrinth** and **CurseForge**. Mods whose authors disallow third-party downloads are never redistributed: the player is sent to the official CurseForge page to download them manually.
- Installs Minecraft, the mod loader (NeoForge) and the matching Java runtime from Mojang automatically, then launches the game.

**For the pack creator**

- Admin panel to add, update and pin mods, pick the Minecraft and loader version, and publish new pack versions as GitHub Releases.
- Migrations between versions (for example, moving JourneyMap waypoints when the server address changes).

## Accounts and ownership

MCModPackManager only launches the game for players who sign in with their own Microsoft account **and** own Minecraft: Java Edition. There is no offline mode, no local or custom usernames and no development shortcut that skips this check.

Sign-in flow:

1. The player clicks **Sign in** in Settings. The app opens Microsoft's own sign-in page (`login.microsoftonline.com`) in the system browser, using OAuth 2.0 authorization code with PKCE and the app's own registered Azure application ID. The app never sees or asks for the password, and has no client secret.
2. Microsoft redirects back to a temporary local address on `127.0.0.1`. The app checks the `state` value and exchanges the code for tokens.
3. The app exchanges the Microsoft token for Xbox Live and XSTS tokens, then for a Minecraft Services token (`api.minecraftservices.com`).
4. The app requests the player's Minecraft: Java Edition profile. If the account has no profile (it does not own the game), sign-in fails and nothing is saved.
5. Every time the token is renewed, steps 3 and 4 run again, so ownership is checked again. Ownership is also checked before any game files are downloaded and before every launch.

Account data:

- Tokens are encrypted with the operating system's keychain (Electron `safeStorage`) and stored only on the player's computer. If the system has no keychain, tokens are kept in memory only and are never written in plain text.
- Tokens are only sent to Microsoft, Xbox Live and Minecraft Services, and to the game when it starts.
- The app does not collect passwords, cookies, recovery information or verification codes, and has no analytics.

What the app does not do:

- No alternative authentication services, authlib-injector or borrowed application IDs.
- No capes or cosmetics of any kind: the app does not sell, distribute or enable capes. The game shows only what the player's official Minecraft profile has.
- No redistribution of Minecraft: game files and the Java runtime are downloaded directly from Mojang's servers on the player's computer.
- No cheats, server attacks or ways around server or account security. Mods come from Modrinth and CurseForge, and mods whose authors disallow third-party downloads are never redistributed.

## GitHub connection

Players don't need a GitHub account when the pack's repository is public. If it is private, GitHub only shows it to accounts with access, so those players must connect theirs in Settings. First-run setup can only join public repositories for now.

The pack creator connects GitHub to create the pack's repository and publish versions as GitHub Releases.

- Sign-in uses GitHub's device flow: the app shows a short code and opens `github.com/login/device`, where the user enters it while signed in to GitHub. The app only uses its public OAuth App client ID and contains no client secret.
- The app asks for the `repo` scope, because it creates the pack's repository as private and publishes releases there. GitHub OAuth Apps have no narrower scope that covers private repositories.
- The token is only sent to `api.github.com`.

## Status

Work in progress. Implemented: pack sync and updates, Modrinth/CurseForge sources, creator panel, version selector, game installation and launch, and Microsoft sign-in. Microsoft sign-in needs the app's ID to be on the Minecraft Services allow list; until it is approved, sign-in shows an error and the game cannot be launched from the app.

## Independent third-party app

MCModPackManager is an independent, community-made application. It is not an official Minecraft product and is not approved by or associated with Mojang Studios or Microsoft. Minecraft is a trademark of Mojang Studios.

## Contact

Questions and reports: open an issue in this repository.

## License

[MIT](LICENSE)

## Tech stack

Electron, React, TypeScript, Zustand, Tailwind CSS, pnpm workspaces, Vitest. Game installation and launch use [`@xmcl/installer`](https://github.com/Voxelum/minecraft-launcher-core-node) and [`@xmcl/core`](https://github.com/Voxelum/minecraft-launcher-core-node).

## Development

Requirements: Node.js 20+ and pnpm 9+.

```bash
pnpm install
pnpm dev     # run the app
pnpm test    # run the tests
pnpm build   # production build
```

API keys go in `packages/app/.env.local` (never committed). The CurseForge key is only needed by the pack creator; players don't need one. In development, `GITHUB_CLIENT_ID` in `.env.local` can point the GitHub sign-in to another OAuth App of your own (with "Enable Device Flow" turned on); packaged builds always use the client ID in `electron/ipc/github.ipc.ts`. No GitHub client secret is used.

---

## Español

**MCModPackManager** es un launcher ligero y de código abierto para Minecraft: Java Edition, pensado para mantener un **modpack privado sincronizado entre un grupo de amigos** que juegan en el mismo servidor.

- Comprueba la versión del pack al abrir la app. Si hay una nueva, el botón **Jugar** cambia a **Actualizar** hasta instalarla. Si no se pudo comprobar, lo avisa. Está prevista otra comprobación justo antes de jugar.
- Descarga solo los mods que cambiaron, verificados por hash, con respaldo previo.
- Instala Minecraft, NeoForge y el Java correcto desde los servidores de Mojang.
- Panel para el creador del pack: mods, versión del juego, migraciones y publicación de versiones en GitHub Releases.

**Cuentas:** solo se puede jugar iniciando sesión con la cuenta de Microsoft de cada jugador, en la página de Microsoft y en el navegador del sistema (OAuth 2.0 con PKCE, sin secreto de cliente). La app comprueba con Minecraft Services que la cuenta tenga Minecraft: Java Edition al iniciar sesión, cada vez que renueva el token, antes de descargar el juego y antes de cada partida. No hay modo sin conexión, ni nombres de usuario locales, ni atajos de desarrollo. Los tokens se guardan cifrados con el llavero del sistema y solo en el equipo del jugador.

**GitHub:** los jugadores no necesitan cuenta si el repositorio del pack es público. Si es privado, deben conectar en Ajustes una cuenta con acceso; por ahora, la configuración inicial solo permite unirse a repositorios públicos. El creador conecta GitHub con el inicio de sesión por código de GitHub (device flow): la app muestra un código, abre `github.com/login/device` y el creador lo escribe ahí con su sesión. La app solo usa el Client ID público de su OAuth App y no lleva ningún secreto de cliente. Pide el permiso `repo` porque crea el repositorio del pack como privado y publica ahí las versiones.

**No hace:** servicios de autenticación alternativos, authlib-injector, IDs de aplicación prestados, capas de ningún tipo, redistribución de archivos de Minecraft, ni trampas.

MCModPackManager es una aplicación independiente hecha por la comunidad. No es un producto oficial de Minecraft ni está aprobada por Mojang Studios o Microsoft, ni asociada con ellos.

Licencia: [MIT](LICENSE).
