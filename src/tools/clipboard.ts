/**
 * Clipboard tools — read and write.
 */

import { powershell } from "../platform/powershell.js"

export async function readClipboard(): Promise<string> {
  const text = await powershell("Get-Clipboard -Raw -ErrorAction Stop")
  return text || ""
}

export async function writeClipboard(text: string): Promise<void> {
  // Escape single quotes for PowerShell
  const escaped = text.replace(/'/g, "''")
  await powershell(`Set-Clipboard -Value '${escaped}'`)
}
