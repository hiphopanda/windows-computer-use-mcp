/**
 * PowerShell invocation wrapper.
 *
 * All Windows desktop operations are performed via PowerShell scripts
 * executed through Bun.spawn — symmetric with macOS's JXA/osascript pattern.
 */

/** Cache the PowerShell executable path */
let psCommand: string | null = null

function findPowerShell(): string {
  if (psCommand) return psCommand
  // pwsh (PowerShell 7+) preferred, fall back to Windows PowerShell
  try {
    const result = Bun.spawnSync(["pwsh", "--version"], { stdout: "pipe", stderr: "pipe" })
    if (result.exitCode === 0) {
      psCommand = "pwsh"
      return psCommand
    }
  } catch {}
  psCommand = "powershell"
  return psCommand
}

/**
 * Execute a PowerShell script and return stdout.
 * Throws on non-zero exit code.
 */
export async function powershell(script: string): Promise<string> {
  const ps = findPowerShell()
  const proc = Bun.spawn([ps, "-NoProfile", "-NonInteractive", "-Command", script], {
    stdout: "pipe",
    stderr: "pipe",
  })
  const stdout = await new Response(proc.stdout).text()
  const stderr = await new Response(proc.stderr).text()
  const exitCode = await proc.exited

  if (exitCode !== 0) {
    throw new Error(`PowerShell exited with code ${exitCode}: ${stderr.trim() || stdout.trim()}`)
  }
  return stdout.trim()
}

/**
 * Execute a PowerShell script synchronously.
 */
export function powershellSync(script: string): string {
  const ps = findPowerShell()
  const result = Bun.spawnSync([ps, "-NoProfile", "-NonInteractive", "-Command", script], {
    stdout: "pipe",
    stderr: "pipe",
  })
  const stdout = new TextDecoder().decode(result.stdout).trim()
  if (result.exitCode !== 0) {
    const stderr = new TextDecoder().decode(result.stderr).trim()
    throw new Error(`PowerShell exited with code ${result.exitCode}: ${stderr || stdout}`)
  }
  return stdout
}

/**
 * Execute a PowerShell script that produces JSON output, parse and return it.
 */
export async function powershellJSON<T>(script: string): Promise<T> {
  const raw = await powershell(script)
  return JSON.parse(raw) as T
}

/**
 * Execute a PowerShell script that writes binary output to a temp file,
 * then read and return the file buffer.
 */
export async function powershellToBuffer(
  script: string,
  tmpPath: string,
): Promise<{ buffer: Buffer; cleanup: () => void }> {
  await powershell(script)
  const file = Bun.file(tmpPath)
  const buffer = Buffer.from(await file.arrayBuffer())
  return {
    buffer,
    cleanup: () => {
      try {
        Bun.file(tmpPath).exists().then(exists => {
          if (exists) require("fs").unlinkSync(tmpPath)
        })
      } catch {}
    },
  }
}
