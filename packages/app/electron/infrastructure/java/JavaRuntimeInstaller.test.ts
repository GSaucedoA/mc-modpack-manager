import { describe, it, expect, vi, beforeEach } from 'vitest'
import { join } from 'path'
import { existsSync } from 'fs'
import { writeFile } from 'fs/promises'
import { fetchJavaRuntimeManifest, installJavaRuntimeTask } from '@xmcl/installer'
import { JavaRuntimeInstaller, JavaRuntimeInstallError, javaExecutablePath } from './JavaRuntimeInstaller'

vi.mock('fs')
vi.mock('fs/promises')
vi.mock('@xmcl/installer')

describe('javaExecutablePath', () => {
  it('should use javaw.exe on Windows to avoid a console window', () => {
    expect(javaExecutablePath('/rt', 'win32')).toBe(join('/rt', 'bin', 'javaw.exe'))
  })

  it('should point inside the jre.bundle on macOS', () => {
    expect(javaExecutablePath('/rt', 'darwin')).toBe(join('/rt', 'jre.bundle', 'Contents', 'Home', 'bin', 'java'))
  })

  it('should use bin/java on Linux', () => {
    expect(javaExecutablePath('/rt', 'linux')).toBe(join('/rt', 'bin', 'java'))
  })
})

describe('JavaRuntimeInstaller', () => {
  const installer = new JavaRuntimeInstaller('/runtimes')
  const expectedExe = javaExecutablePath(join('/runtimes', 'java-runtime-delta'))

  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('should not download when the runtime is already installed', async () => {
    vi.mocked(existsSync).mockReturnValue(true)

    const exe = await installer.ensure('java-runtime-delta')

    expect(exe).toBe(expectedExe)
    expect(fetchJavaRuntimeManifest).not.toHaveBeenCalled()
  })

  it('should reinstall a runtime left half-downloaded (exe present, no marker)', async () => {
    vi.mocked(existsSync).mockImplementation(path => !String(path).endsWith('.mcmm-installed'))
    vi.mocked(fetchJavaRuntimeManifest).mockResolvedValue({ files: {} } as never)
    vi.mocked(installJavaRuntimeTask).mockReturnValue({ startAndWait: vi.fn().mockResolvedValue(undefined) } as never)

    await installer.ensure('java-runtime-delta')

    expect(installJavaRuntimeTask).toHaveBeenCalled()
    expect(writeFile).toHaveBeenCalledWith(join('/runtimes', 'java-runtime-delta', '.mcmm-installed'), expect.any(String), 'utf-8')
  })

  it('should download the Mojang runtime for the requested component', async () => {
    vi.mocked(existsSync).mockReturnValueOnce(false).mockReturnValueOnce(true)
    const manifest = { files: {} } as never
    vi.mocked(fetchJavaRuntimeManifest).mockResolvedValue(manifest)
    const startAndWait = vi.fn().mockResolvedValue(undefined)
    vi.mocked(installJavaRuntimeTask).mockReturnValue({ startAndWait } as never)

    const exe = await installer.ensure('java-runtime-delta')

    expect(fetchJavaRuntimeManifest).toHaveBeenCalledWith(expect.objectContaining({ target: 'java-runtime-delta' }))
    expect(installJavaRuntimeTask).toHaveBeenCalledWith(expect.objectContaining({
      destination: join('/runtimes', 'java-runtime-delta'),
      manifest,
    }))
    expect(exe).toBe(expectedExe)
  })

  it('should throw a typed error when the download fails', async () => {
    vi.mocked(existsSync).mockReturnValue(false)
    vi.mocked(fetchJavaRuntimeManifest).mockRejectedValue(new Error('offline'))

    await expect(installer.ensure('java-runtime-delta')).rejects.toBeInstanceOf(JavaRuntimeInstallError)
  })
})
