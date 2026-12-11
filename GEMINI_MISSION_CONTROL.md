> **Documento histórico (abril de 2026), desactualizado.** Describe una etapa anterior en la que la app no lanzaba el juego ni manejaba cuentas. La descripción vigente de la app, su inicio de sesión con Microsoft y sus funciones está en el [README](README.md).

# GEMINI MISSION CONTROL
### Documento de transición — MCModPackManager
*Generado por Lead Software Architect tras 6 fases de desarrollo activo*

---

## 1. Project Essence

**MCModPackManager** es una aplicación de escritorio (Electron) open source para gestión y distribución de modpacks de Minecraft. Su propósito es mantener una instancia de modpack sincronizada en disco y delegar el lanzamiento al launcher configurado por el usuario.

**No es un launcher.** No lanza Minecraft directamente ni gestiona cuentas. Hace tres cosas:
1. Detecta si el modpack está desactualizado leyendo un `manifest.json` publicado en un GitHub Release privado o público.
2. Descarga solo los mods que cambiaron (delta por SHA256), hace backup previo y aplica migraciones de configuración.
3. Delega el inicio del juego al launcher instalado en el sistema (Oficial o SKLauncher).

El proyecto tiene dos roles de usuario: **jugador** (instala y juega) y **admin** (publica nuevas versiones del modpack desde la misma app).

**Objetivo final:** Una app distribuible (`.exe`, `.dmg`, `.AppImage`) que cualquier jugador descarga, conecta a un repo de GitHub donde el admin publica manifests, y mantiene su modpack siempre actualizado con un clic.

---

## 2. Tech Stack & Context

| Capa | Tecnología | Versión |
|------|-----------|---------|
| Runtime de escritorio | Electron | `^32.0.0` |
| Build tool | electron-vite | `^2.3.0` |
| UI | React | `^18.3.0` |
| Lenguaje | TypeScript | `^5.6.0` (strict mode) |
| Estilos | Tailwind CSS | `^3.4.0` |
| Estado global | Zustand | `^5.0.0` (con persist middleware) |
| Routing (renderer) | react-router-dom | `^6.28.0` — HashRouter |
| GitHub API | @octokit/rest | `^21.0.0` |
| HTTP cliente | axios | `^1.7.0` |
| Minecraft (futuro) | @xmcl/core + @xmcl/installer | `^2.15.0` / `^6.1.0` |
| Auto-update (futuro) | electron-updater | `^6.3.0` |
| Tests | Vitest | `^2.1.0` |
| Monorepo | pnpm workspaces | `>=9` |
| Node | node | `>=20` |

**APIs externas usadas:**
- **GitHub API v3** (Octokit REST): autenticación PAT, releases, assets, repos
- **Modrinth API v2**: búsqueda de mods con facets, resolución por versionId, sin clave de API
- **CurseForge API v1**: búsqueda y resolución, requiere `x-api-key` (el usuario la ingresa en Settings)

**Configuración TypeScript crítica:**
- `exactOptionalPropertyTypes: true` — NUNCA asignar `undefined` a un campo opcional. Usar spread condicional: `...(value ? { field: value } : {})`
- `noUncheckedIndexedAccess: true` — acceso por índice devuelve `T | undefined`
- Locale de i18n: archivo `.ts` con `as const`, NO `.json` (los proyectos TypeScript compuestos rechazan imports JSON)

---

## 3. Architecture Map

El proyecto sigue **Feature-Sliced Design en el renderer** y **Clean Architecture en el proceso main**. La regla de dependencia es:

```
Presentation (React) → Application (Use Cases) → Domain (Interfaces/Entities) ← Infrastructure (Implementaciones)
```

### Estructura de paquetes (pnpm workspaces)

```
mc-modpack-manager/
├── packages/
│   ├── shared/          ← Dominio puro: interfaces y entidades TypeScript. CERO dependencias externas.
│   └── app/             ← App Electron completa
│       ├── electron/    ← Proceso main (Node.js)
│       └── src/         ← Proceso renderer (React/Vite)
```

### Proceso main (`packages/app/electron/`)

```
electron/
├── main.ts                    ← Punto de entrada. Registra TODOS los IPC handlers.
├── preload.ts                 ← Puente tipado. Expone window.api al renderer con contextBridge.
├── ipc/
│   ├── types.ts               ← Fuente de verdad de todos los canales IPC y sus tipos.
│   ├── github.ipc.ts
│   ├── modpack.ipc.ts
│   ├── mod-sources.ipc.ts
│   ├── update-system.ipc.ts
│   └── launcher.ipc.ts
├── application/               ← Use cases. Solo dependen de interfaces (ports), nunca de implementaciones.
│   ├── CheckModpackUpdateUseCase.ts
│   ├── InstallModpackUseCase.ts
│   ├── ApplyMigrationsUseCase.ts
│   ├── DetectLaunchersUseCase.ts
│   ├── ResolveDependenciesUseCase.ts
│   └── CreateModpackRepoUseCase.ts
└── infrastructure/            ← Implementaciones concretas.
    ├── GitHubAdapter.ts
    ├── FileSystemAdapter.ts
    ├── mod-sources/           ← LocalModSource, ModrinthModSource, CurseForgeModSource
    ├── launcher-integrations/ ← OfficialLauncherIntegration, SKLauncherIntegration
    └── migrations/            ← JourneyMapMigration, GenericCopyMigration, GenericDeleteMigration
```

### Proceso renderer (`packages/app/src/`)

```
src/
├── App.tsx                    ← Root. I18nProvider + HashRouter. Condicional: onboarding o MainLayout.
├── env.d.ts                   ← Declaración global de Window.api. MANTENER SINCRONIZADO con ipc/types.ts.
├── pages/
│   ├── Home.tsx               ← Pantalla principal: estado del update + botón Jugar.
│   ├── Onboarding.tsx         ← Wizard de 6 pasos. STEP 4 (launcher) usa MOCK_LAUNCHERS, pendiente de conectar.
│   ├── Settings.tsx
│   └── Admin/                 ← Páginas de admin (UI placeholder, implementación en Fase 8)
├── features/
│   ├── modpack/
│   │   ├── store.ts           ← Estado principal: currentModpack, updateStatus (union discriminada de 7 estados), githubPat (NO persistido).
│   │   └── hooks/useModpackUpdate.ts ← Llama window.api.modpack.checkForUpdate al montar si state=idle.
│   └── launcher/
│       ├── store.ts           ← selectedLauncherId + activeProfileId (persistidos).
│       └── hooks/useLauncher.ts ← detect, setupProfile, launch.
└── shared/
    ├── components/            ← Button, Sidebar (con reset dev-only).
    └── i18n/                  ← useI18n() hook + locales/es.ts (idioma base).
```

### Patrón IPC (cómo comunicarse entre main y renderer)

1. Definir canal y tipos en `electron/ipc/types.ts`
2. Implementar handler en el archivo `*.ipc.ts` correspondiente
3. Registrar en `electron/main.ts` → `registerIpcHandlers()`
4. Exponer en `electron/preload.ts` bajo `window.api.*`
5. Declarar en `src/env.d.ts` para que el renderer tenga tipos
6. Consumir desde el renderer con `window.api.*`

---

## 4. The "Current Vibe" — Últimas 3 fases completadas

### Fase 6 — `feat/launcher-integration` (mergeada a `main`, commit `93796b5`)
**Qué se hizo:** Implementación completa de detección de launchers, creación de perfiles y lanzamiento. Botón Jugar en `Home.tsx` conectado al launcher real.

**Archivos más afectados:**
- `electron/infrastructure/launcher-integrations/OfficialLauncherIntegration.ts` — detect por OS, read/write `launcher_profiles.json`, launch vía ejecutable o `minecraft://`
- `electron/infrastructure/launcher-integrations/SKLauncherIntegration.ts` — mismo patrón para SKLauncher
- `electron/application/DetectLaunchersUseCase.ts` — detecta en paralelo, ignora errores
- `electron/ipc/launcher.ipc.ts` + `electron/ipc/types.ts`
- `src/features/launcher/store.ts` + `src/features/launcher/hooks/useLauncher.ts`
- `src/pages/Home.tsx` — botón Jugar ahora llama `launch()` del hook

**Deuda dejada:** El `StepLauncher` en `Onboarding.tsx` sigue usando `MOCK_LAUNCHERS` (hardcoded). Debe reemplazarse con la llamada real a `window.api.launcher.detect()`.

---

### Fase 5 — `feat/update-system` (mergeada, commit `d2a5730`)
**Qué se hizo:** Sistema completo de instalación por delta SHA256, backups automáticos y migraciones de archivos.

**Archivos más afectados:**
- `electron/infrastructure/FileSystemAdapter.ts` — operaciones FS completas (sha256, copyDir, downloadFile con Bearer token)
- `electron/application/InstallModpackUseCase.ts` — descarga delta, backup previo obligatorio, filtra side `server`
- `electron/application/ApplyMigrationsUseCase.ts` — ejecuta en orden, backup por migración, tolerante a fallos
- `electron/infrastructure/migrations/JourneyMapMigration.ts` — migra waypoints al cambiar IP, fallback UUID

---

### Fase 4 — `feat/mod-sources` (mergeada, commit `f5e183a`)
**Qué se hizo:** Tres fuentes de mods, resolución de dependencias transitivas y exposición vía IPC.

**Archivos más afectados:**
- `electron/infrastructure/mod-sources/ModrinthModSource.ts` — API v2, búsqueda + resolve + getLatestVersionForProject
- `electron/infrastructure/mod-sources/CurseForgeModSource.ts` — API v1 con API key
- `electron/application/ResolveDependenciesUseCase.ts` — BFS para deps `required` transitivas, deduplicación

---

## 5. Pending Backlog (de más urgente a más compleja)

### Deuda técnica inmediata (antes de continuar con nuevas fases)

**[URGENTE — Onboarding incompleto]**
El paso 4 del wizard (`StepLauncher` en `src/pages/Onboarding.tsx:343`) usa `MOCK_LAUNCHERS` hardcoded en lugar de llamar a `window.api.launcher.detect()`. Debe:
1. Llamar a `window.api.launcher.detect()` al montar el step
2. Mostrar los launchers detectados reales con su `installPath`
3. Ofrecer input manual si ninguno fue detectado
4. Al completar el onboarding, llamar a `window.api.launcher.createOrUpdateProfile()` con los datos del modpack recién configurado

**[URGENTE — Browse de instancia sin implementar]**
El botón "Browse" en `StepInstance` (`Onboarding.tsx:331`) no hace nada. Debe abrir un diálogo nativo de selección de carpeta con `dialog.showOpenDialog()` via IPC.

---

### Fases pendientes del plan original (en orden estricto)

**Fase 7 — `feat/mod-loader`**
Implementar `NeoForgeModLoader` con `@xmcl/installer`. El stub existe en `electron/infrastructure/mod-loaders/NeoForgeModLoader.ts`.
- `listVersions(gameVersion)` — consumir la API de NeoForge Maven
- `install(version, instancePath)` — usar `@xmcl/installer` para instalar el loader
- `isInstalled(version, instancePath)` — verificar si el perfil de versión existe
- Considerar: instalación de Java 21 embebido vs. detectar Java del sistema

**Fase 8 — `feat/admin-tools`**
Panel de administración completo. Los stubs están en `src/pages/Admin/` (ModList, ModEditor, Migrations, Publish, ServerConfig) y en el proceso main (`electron/ipc/admin.ipc.ts`, `PublishReleaseUseCase`, `GenerateServerModsUseCase`, `PelicanServerInteractor`).
- CRUD de mods (buscar en Modrinth/CurseForge/local, agregar al manifest)
- `PublishReleaseUseCase`: generar `manifest.json` y publicarlo como asset en GitHub Release
- `GenerateServerModsUseCase`: filtrar mods `server`+`both` y generar zip
- `PelicanServerInteractor`: subir zip al servidor vía Pelican/Pterodactyl API
- El modo admin se activa ingresando un PAT en Settings (ya existe `githubPat` en el store)
- **Nota crítica:** Al publicar, es aquí donde se computan los SHA256 reales para CurseForge/Modrinth (actualmente se almacena SHA1 de Modrinth como placeholder en el campo `sha256` de `ModVersion`)

**Fase 9 — `feat/app-updater`**
Auto-actualización de la propia app con `electron-updater`. El stub está en `electron/ipc/app-update.ipc.ts` y `electron/application/CheckAppUpdateUseCase.ts`.
- Verificar versión mínima requerida en el manifest (`minimumAppVersion`)
- Si está debajo: diálogo bloqueante que fuerza la actualización
- Si hay versión nueva (no mínima): notificación no bloqueante
- Sin internet: banner en `Home.tsx` con botón "Reintentar" (la UI ya existe, solo falta el IPC)

**Fase 10 — `feat/polish`**
- Soporte para múltiples modpacks (el store actual solo guarda uno)
- Configuración de instancia aislada vs. global en onboarding (la UI existe, falta el IPC para abrir dialog nativo de carpeta)
- Backup del `.minecraft` completo al usar instancia global en onboarding
- GitHub Actions: `.github/workflows/build.yml` (build + release) y `ci.yml` (lint + tests en PRs)

---

## 6. Technical Debt & Gotchas

### Reglas que NUNCA debes romper

1. **`exactOptionalPropertyTypes: true`** — El compilador TypeScript está en modo estricto. Nunca hagas `field: undefined` en un objeto con campos opcionales. La forma correcta es:
   ```typescript
   // MAL:
   { launcherId: selectedLauncher ?? undefined }
   // BIEN:
   { ...(selectedLauncher ? { launcherId: selectedLauncher } : {}) }
   ```

2. **Locale como TypeScript, no JSON** — El archivo de traducciones es `src/shared/i18n/locales/es.ts` (objeto TypeScript con `as const`). No renombrarlo a `.json` ni crear archivos `.json` para nuevos idiomas — usar el mismo patrón `.ts`.

3. **El PAT de GitHub nunca se persiste** — `modpackStore` usa `partialize` para excluir `githubPat` de localStorage. No cambiar esto por ningún motivo.

4. **Modrinth SHA256 es en realidad SHA1** — `ModVersion.sha256` almacena el SHA1 de Modrinth (la API solo provee SHA1/SHA512). El SHA256 real se computa al publicar el manifest (Fase 8). No cambiar la lógica de verificación de integridad en `InstallModpackUseCase` hasta que Fase 8 esté implementada.

5. **Downloads de assets privados de GitHub** — Usar la URL de la API (`manifestAssetUrl`), no `browser_download_url`. Con header `Authorization: Bearer <token>` y `Accept: application/octet-stream`. La clase `GitHubAdapter` ya maneja esto correctamente.

6. **Proceso main vs renderer** — Todo el código en `electron/` corre en Node.js (tiene acceso a `fs`, `path`, `child_process`, etc.). El código en `src/` corre en Chromium sin acceso a Node. La comunicación es exclusivamente por IPC a través de `window.api.*`.

### Bugs conocidos / funcionalidades incompletas

- **`StepLauncher` en Onboarding usa datos mock** (`MOCK_LAUNCHERS` hardcoded en `Onboarding.tsx:343`). Los launchers detectados no se usan en el wizard.
- **Botón "Browse" sin funcionar** en `StepInstance` — el input de ruta es manual pero no tiene selector de carpetas nativo.
- **`APP_VERSION` hardcodeado** en `src/features/modpack/hooks/useModpackUpdate.ts:4` como `'0.1.0'`. Debe leerse desde `app.getVersion()` en el proceso main y enviarse al renderer, no estar hardcodeado.
- **`CheckAppUpdateUseCase` es un stub vacío** — la clase existe pero no hace nada. Hasta que Fase 9 esté implementada, la app no se auto-actualiza.
- **Páginas de Admin son placeholders** — `src/pages/Admin/ModList.tsx`, `ModEditor.tsx`, `Migrations.tsx`, `Publish.tsx`, `ServerConfig.tsx` son stubs sin implementación real.
- **`NeoForgeModLoader` es stub** — `isInstalled()` siempre retorna `false`, `install()` lanza. La instalación del loader no funciona hasta Fase 7.
- **El onboarding no llama a `createOrUpdateProfile`** al finalizar — el perfil del launcher no se crea automáticamente cuando el usuario completa el wizard.

### Convenciones de código del proyecto

- Use cases reciben dependencias por constructor (inyección). Nunca instanciar implementaciones concretas dentro de un use case.
- Errores tipados explícitamente — cada módulo tiene su clase de error (ej. `LocalModSourceError`, `ModrinthError`).
- IPC: un archivo `*.ipc.ts` por feature. Todos se registran en `main.ts`.
- Tests: archivos `.test.ts` colocados junto al archivo que prueban. Mocks con `vi.mock()` y `vi.fn()`.
- Commits en español con formato: `feat(scope): descripción`.

---

## 7. Instructions for Gemini

Hola, Gemini. Estás tomando el relevo de un proyecto que tiene 6 de 10 fases completadas, con `main` en estado estable (95 tests verdes, type-check limpio en ambos procesos). Antes de escribir una sola línea de código, lee este documento completo y ejecuta `pnpm test` para confirmar que el entorno está sano.

La tarea más valiosa que puedes hacer ahora mismo es la **deuda de Onboarding**: el paso 4 del wizard todavía usa `MOCK_LAUNCHERS` en `src/pages/Onboarding.tsx:343`. Reemplázalo con una llamada real a `window.api.launcher.detect()` y conecta el resultado al store de launchers. Esto completa el flujo de usuario end-to-end de la Fase 6 que quedó pendiente.

Después de eso, sigue el **plan de fases en orden estricto** (Fase 7 → 8 → 9 → 10). No empieces una fase sin terminar la anterior. Cada fase debe: implementar el código, escribir tests, verificar `npx tsc --noEmit` en ambos `tsconfig.node.json` y `tsconfig.web.json`, y mergear a `main` con un commit descriptivo en español.

El TypeScript de este proyecto es estricto — `exactOptionalPropertyTypes` te va a morder si no tienes cuidado con los campos opcionales. Ante cualquier error de compilación relacionado con `undefined`, usa spread condicional en lugar de asignación directa. Ante cualquier duda arquitectural, la respuesta correcta siempre es "una interfaz en `packages/shared/src/domain/interfaces/` y una implementación en `packages/app/electron/infrastructure/`".
