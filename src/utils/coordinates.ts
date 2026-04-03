/**
 * Coordinate utilities — DPI scaling and multi-monitor handling.
 */

import { powershellJSON } from "../platform/powershell.js"
import type { DisplayInfo } from "../platform/types.js"

/**
 * Get all display information via PowerShell.
 * Uses System.Windows.Forms.Screen for reliable multi-monitor support.
 */
export async function getDisplays(): Promise<DisplayInfo[]> {
  return powershellJSON<DisplayInfo[]>(`
Add-Type -AssemblyName System.Windows.Forms
$screens = [System.Windows.Forms.Screen]::AllScreens
$results = @()
foreach ($i in 0..($screens.Length - 1)) {
  $s = $screens[$i]
  $bounds = $s.Bounds
  $primary = $s.Primary
  # Get DPI scale factor
  $dpiX = 96
  try {
    $graphics = [System.Drawing.Graphics]::FromHwnd([IntPtr]::Zero)
    $dpiX = $graphics.DpiX
    $graphics.Dispose()
  } catch {}
  $scale = [math]::Round($dpiX / 96, 2)
  $results += @{
    id = $i
    name = $s.DeviceName
    width = $bounds.Width
    height = $bounds.Height
    scaleFactor = $scale
    isPrimary = [bool]$primary
    bounds = @{
      x = $bounds.X
      y = $bounds.Y
      width = $bounds.Width
      height = $bounds.Height
    }
  }
}
$results | ConvertTo-Json -Compress`)
}

/**
 * Get the primary display info.
 */
export async function getPrimaryDisplay(): Promise<DisplayInfo> {
  const displays = await getDisplays()
  return displays.find(d => d.isPrimary) ?? displays[0]!
}
