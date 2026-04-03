/**
 * Screenshot capture via System.Drawing.
 */

import { join } from "path"
import { tmpdir } from "os"
import { powershell } from "../platform/powershell.js"

/**
 * Capture the full screen and return as base64 PNG.
 */
export async function captureScreen(displayId = 0): Promise<{ base64: string; width: number; height: number }> {
  const tmpFile = join(tmpdir(), `cu-screenshot-${Date.now()}.png`)

  try {
    await powershell(`
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$screens = [System.Windows.Forms.Screen]::AllScreens
$screen = $screens[${displayId}]
$bounds = $screen.Bounds
$bmp = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
$graphics = [System.Drawing.Graphics]::FromImage($bmp)
$graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
$bmp.Save('${tmpFile.replace(/\\/g, "\\\\")}', [System.Drawing.Imaging.ImageFormat]::Png)
$graphics.Dispose()
$bmp.Dispose()
`)

    const file = Bun.file(tmpFile)
    const buf = Buffer.from(await file.arrayBuffer())
    // PNG dimensions: width at byte offset 16 (4 bytes BE), height at offset 20
    const width = buf.readUInt32BE(16)
    const height = buf.readUInt32BE(20)

    return { base64: buf.toString("base64"), width, height }
  } finally {
    try {
      await Bun.file(tmpFile).exists().then(exists => {
        if (exists) require("fs").unlinkSync(tmpFile)
      })
    } catch {}
  }
}

/**
 * Capture a specific region of the screen.
 */
export async function captureRegion(
  x: number,
  y: number,
  width: number,
  height: number,
  displayId = 0,
): Promise<{ base64: string; width: number; height: number }> {
  const tmpFile = join(tmpdir(), `cu-region-${Date.now()}.png`)

  try {
    await powershell(`
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$screens = [System.Windows.Forms.Screen]::AllScreens
$screen = $screens[${displayId}]
$bounds = $screen.Bounds
# Adjust region coordinates relative to the display
$absX = $bounds.X + ${x}
$absY = $bounds.Y + ${y}
$bmp = New-Object System.Drawing.Bitmap(${width}, ${height})
$graphics = [System.Drawing.Graphics]::FromImage($bmp)
$graphics.CopyFromScreen($absX, $absY, 0, 0, [System.Drawing.Size]::new(${width}, ${height}))
$bmp.Save('${tmpFile.replace(/\\/g, "\\\\")}', [System.Drawing.Imaging.ImageFormat]::Png)
$graphics.Dispose()
$bmp.Dispose()
`)

    const file = Bun.file(tmpFile)
    const buf = Buffer.from(await file.arrayBuffer())

    return { base64: buf.toString("base64"), width, height }
  } finally {
    try {
      await Bun.file(tmpFile).exists().then(exists => {
        if (exists) require("fs").unlinkSync(tmpFile)
      })
    } catch {}
  }
}
