/**
 * Keyboard tools — key press, type text, hold key.
 */

import { powershell } from "../platform/powershell.js"
import { getVKCode, keyPress, keyDown, keyUp } from "../platform/user32.js"
import { sleep } from "../utils/sleep.js"

/** Key name aliases mapping to standard names */
const KEY_ALIASES: Record<string, string> = {
  cmd: "win", command: "win", meta: "win", super: "win",
  opt: "alt", option: "alt",
  return: "enter", cr: "enter",
  del: "delete",
  bs: "backspace",
  esc: "escape",
  pgup: "pageup", pgdn: "pagedown",
  prtscn: "printscreen", prtscreen: "printscreen",
}

function resolveKeyName(key: string): string {
  const lower = key.toLowerCase().trim()
  return KEY_ALIASES[lower] ?? lower
}

/**
 * Press a key combination like "ctrl+shift+a".
 * Handles modifier keys (ctrl, shift, alt, win) + final key.
 */
export async function keyCombo(combo: string): Promise<string> {
  const parts = combo.split("+").map(p => p.trim()).filter(Boolean)
  if (parts.length === 0) throw new Error("Empty key combo")

  // Resolve each key name
  const resolved = parts.map(resolveKeyName)

  // If single key, just press it
  if (resolved.length === 1) {
    const vk = getVKCode(resolved[0]!)
    if (vk === null) throw new Error(`Unknown key: ${parts[0]}`)
    await powershell(keyPress(vk))
    return `Pressed ${combo}`
  }

  // Multiple keys: hold modifiers, press final key, release modifiers
  const modifierNames = new Set(["ctrl", "shift", "alt", "win"])
  const modifiers: string[] = []
  const finalKeys: string[] = []

  for (const key of resolved) {
    if (modifierNames.has(key)) {
      modifiers.push(key)
    } else {
      finalKeys.push(key)
    }
  }

  // Press modifiers
  for (const mod of modifiers) {
    const vk = getVKCode(mod)
    if (vk === null) continue
    await powershell(keyDown(vk))
    await sleep(10)
  }

  // Press final keys
  for (const key of finalKeys) {
    const vk = getVKCode(key)
    if (vk === null) throw new Error(`Unknown key: ${key}`)
    await powershell(keyPress(vk))
    await sleep(10)
  }

  // Release modifiers in reverse
  for (const mod of modifiers.reverse()) {
    const vk = getVKCode(mod)
    if (vk === null) continue
    await powershell(keyUp(vk))
    await sleep(10)
  }

  return `Pressed ${combo}`
}

/**
 * Type a string of text character by character.
 */
export async function typeText(text: string): Promise<string> {
  // Use PowerShell SendKeys for reliable text input
  // Escape special SendKeys characters: + ^ % { } ( ) ~
  const escaped = text
    .replace(/\{/g, "{{")
    .replace(/\}/g, "}}")
    .replace(/\+/g, "{+}")
    .replace(/\^/g, "{^}")
    .replace(/%/g, "{%}")
    .replace(/\(/g, "{(}")
    .replace(/\)/g, "{)}")
    .replace(/~/g, "{~}")

  await powershell(`
Add-Type -AssemblyName System.Windows.Forms
[System.Windows.Forms.SendKeys]::SendWait('${escaped}')
`)
  return `Typed ${text.length} characters`
}

/**
 * Hold a key for a specified duration.
 */
export async function holdKey(key: string, durationMs: number): Promise<string> {
  const resolved = resolveKeyName(key)
  const vk = getVKCode(resolved)
  if (vk === null) throw new Error(`Unknown key: ${key}`)

  await powershell(keyDown(vk))
  await sleep(durationMs)
  await powershell(keyUp(vk))
  return `Held ${key} for ${durationMs}ms`
}
