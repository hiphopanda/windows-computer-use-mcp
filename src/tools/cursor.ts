/**
 * Cursor position tool.
 */

import { powershellJSON } from "../platform/powershell.js"

interface Point {
  x: number
  y: number
}

export async function getCursorPosition(): Promise<Point> {
  const result = await powershellJSON<Point>(`
Add-Type -AssemblyName System.Windows.Forms
\$pos = [System.Windows.Forms.Cursor]::Position
@{ x = \$pos.X; y = \$pos.Y } | ConvertTo-Json -Compress`)
  return result
}
