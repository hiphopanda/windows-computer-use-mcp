/**
 * Display information tool.
 */

import { powershellJSON } from "../platform/powershell.js"
import type { DisplayInfo } from "../platform/types.js"

/**
 * List all connected displays.
 */
export async function listDisplays(): Promise<DisplayInfo[]> {
  return powershellJSON<DisplayInfo[]>(`
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
\$screens = [System.Windows.Forms.Screen]::AllScreens
\$results = @()
foreach (\$i in 0..(\$screens.Length - 1)) {
  \$s = \$screens[\$i]
  \$bounds = \$s.Bounds
  \$dpiX = 96
  try {
    \$graphics = [System.Drawing.Graphics]::FromHwnd([IntPtr]::Zero)
    \$dpiX = \$graphics.DpiX
    \$graphics.Dispose()
  } catch {}
  \$scale = [math]::Round(\$dpiX / 96, 2)
  \$results += @{
    id = \$i
    name = \$s.DeviceName
    width = \$bounds.Width
    height = \$bounds.Height
    scaleFactor = \$scale
    isPrimary = [bool]\$s.Primary
    bounds = @{
      x = \$bounds.X
      y = \$bounds.Y
      width = \$bounds.Width
      height = \$bounds.Height
    }
  }
}
\$results | ConvertTo-Json -Compress`)
}
