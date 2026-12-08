# MCModPackManager

A lightweight, open-source Minecraft: Java Edition launcher built to keep a **private modpack in sync between a small group of friends** who play on the same server.

> NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.

*Versión en español más abajo.*

## What it does

**For players**

- Checks the pack version when the app opens **and again right before launching**. Players can't join with an outdated pack.
- Updates only the mods that changed, verified by hash, after making a backup of the instance.
- Downloads mods from **Modrinth** and **CurseForge**. Mods whose authors disallow third-party downloads are never redistributed: the player is sent to the official CurseForge page to download them manually.
- Installs Minecraft, the mod loader (NeoForge) and the matching Java runtime from Mojang automatically, then launches the game.

**For the pack creator**

- Admin panel to add, update and pin mods, pick the Minecraft and loader version, and publish new pack versions as GitHub Releases.
- Migrations between versions (for example, moving JourneyMap waypoints when the server address changes).

## Accounts and ownership

- Players sign in with their **own Microsoft account** through Microsoft's official sign-in page in the system browser. The launcher never sees or stores passwords.
- The game is only launched for accounts that **own Minecraft: Java Edition**. Offline mode is only available after a successful sign-in with an account that owns the game.
- Tokens are stored encrypted on the player's own machine and are never sent anywhere else.
- The app is free, has no ads, and does not sell or gate access to the game.

## Status

Work in progress. Implemented: pack sync and updates, Modrinth/CurseForge sources, creator panel, version selector, game installation and launch. **Microsoft sign-in is in development** and pending approval for the Minecraft Services API; until then, launching only works in development builds.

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

API keys go in `packages/app/.env.local` (never committed). The CurseForge key is only needed by the pack creator; players don't need one.

---

## Español

**MCModPackManager** es un launcher ligero y de código abierto para Minecraft: Java Edition, pensado para mantener un **modpack privado sincronizado entre un grupo de amigos** que juegan en el mismo servidor.

- Comprueba la versión del pack al abrir la app y otra vez antes de jugar; no deja entrar con una versión vieja.
- Descarga solo los mods que cambiaron (verificados por hash), con respaldo previo.
- Instala Minecraft, NeoForge y el Java correcto de forma automática.
- El inicio de sesión es con la cuenta de Microsoft de cada jugador, en la página oficial de Microsoft. Solo se puede jugar con cuentas que tengan el juego comprado.
- Panel para el creador del pack: mods, versión del juego, migraciones y publicación de versiones en GitHub Releases.

No es un producto oficial de Minecraft ni está aprobado por Mojang o Microsoft, ni asociado con ellos.
