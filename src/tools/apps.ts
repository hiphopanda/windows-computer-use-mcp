/**
 * Application management tools.
 */

import { powershell, powershellJSON } from "../platform/powershell.js"
import type { AppInfo } from "../platform/types.js"

interface RunningApp {
  name: string
  displayName: string
  pid: number
  hasWindow: boolean
}

/**
 * List all running applications with visible windows.
 */
export async function listRunningApplications(): Promise<RunningApp[]> {
  return powershellJSON<RunningApp[]>(`
Get-Process | Where-Object { \$_.MainWindowTitle -ne '' } |
  ForEach-Object {
    @{
      name = \$_.ProcessName
      displayName = \$_.MainWindowTitle
      pid = \$_.Id
      hasWindow = \$_.MainWindowHandle -ne 0
    }
  } | ConvertTo-Json -Compress`)
}

/**
 * Get the foreground (active) application.
 */
export async function getFrontmostApplication(): Promise<RunningApp | null> {
  const result = await powershellJSON<RunningApp | RunningApp[] | null>(`
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class Win {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
}
"@
\$hwnd = [Win]::GetForegroundWindow()
\$pid = 0
[Win]::GetWindowThreadProcessId(\$hwnd, [ref]\$pid) | Out-Null
\$proc = Get-Process -Id \$pid -ErrorAction SilentlyContinue
if (\$proc) {
  @{ name = \$proc.ProcessName; displayName = \$proc.MainWindowTitle; pid = \$proc.Id; hasWindow = \$proc.MainWindowHandle -ne 0 }
} else {
  \$null
} | ConvertTo-Json -Compat`)

  if (!result) return null
  if (Array.isArray(result)) return result[0] ?? null
  return result
}

/**
 * List installed applications by scanning Start Menu shortcuts.
 */
export async function listInstalledApplications(): Promise<AppInfo[]> {
  return powershellJSON<AppInfo[]>(`
\$shell = New-Object -ComObject WScript.Shell
\$paths = @(
  "\$env:APPDATA\\Microsoft\\Windows\\Start Menu\\Programs",
  "C:\\ProgramData\\Microsoft\\Windows\\Start Menu\\Programs"
)
\$apps = @()
foreach (\$root in \$paths) {
  if (-not (Test-Path \$root)) { continue }
  Get-ChildItem -Path \$root -Recurse -Filter *.lnk | ForEach-Object {
    try {
      \$lnk = \$shell.CreateShortcut(\$_.FullName)
      if (\$lnk.TargetPath -and \$lnk.TargetPath.EndsWith('.exe')) {
        \$name = [System.IO.Path]::GetFileNameWithoutExtension(\$lnk.TargetPath)
        \$apps += @{ name = \$name; displayName = \$_.BaseName; path = \$lnk.TargetPath; isRunning = \$false }
      }
    } catch {}
  }
}
\$apps | Sort-Object -Property displayName -Unique | ConvertTo-Json -Compress`)
}

/**
 * Open an application by name or path.
 */
export async function openApplication(application: string): Promise<string> {
  try {
    await powershell(`Start-Process '${application.replace(/'/g, "''")}'`)
    return `Opened ${application}`
  } catch {
    // Try searching for it in installed apps
    await powershell(`Start-Process '${application.replace(/'/g, "''")}' -ErrorAction Stop`)
    return `Opened ${application}`
  }
}
