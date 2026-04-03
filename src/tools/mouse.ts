/**
 * Mouse tools — move, click, drag, scroll.
 */

import { powershell } from "../platform/powershell.js"
import { setCursorPos, mouseClick, mouseScroll as psScroll } from "../platform/user32.js"
import { sleep } from "../utils/sleep.js"

const MOVE_SETTLE_MS = 50

async function moveAndSettle(x: number, y: number): Promise<void> {
  await powershell(setCursorPos(x, y))
  await sleep(MOVE_SETTLE_MS)
}

export async function mouseMove(x: number, y: number): Promise<string> {
  await moveAndSettle(x, y)
  return `Mouse moved to (${x}, ${y})`
}

export async function leftClick(x?: number, y?: number, count = 1): Promise<string> {
  if (x !== undefined && y !== undefined) {
    await moveAndSettle(x, y)
  }
  await powershell(mouseClick("left", count))
  return `Left clicked ${count > 1 ? `${count}x` : ""} at (${x ?? "current"}, ${y ?? "current"})`
}

export async function rightClick(x?: number, y?: number): Promise<string> {
  if (x !== undefined && y !== undefined) {
    await moveAndSettle(x, y)
  }
  await powershell(mouseClick("right", 1))
  return `Right clicked at (${x ?? "current"}, ${y ?? "current"})`
}

export async function doubleClick(x?: number, y?: number): Promise<string> {
  if (x !== undefined && y !== undefined) {
    await moveAndSettle(x, y)
  }
  await powershell(mouseClick("left", 2))
  return `Double clicked at (${x ?? "current"}, ${y ?? "current"})`
}

export async function leftClickDrag(
  fromX: number | undefined,
  fromY: number | undefined,
  toX: number,
  toY: number,
): Promise<string> {
  const { mouseDown, mouseUp } = await import("../platform/user32.js")

  if (fromX !== undefined && fromY !== undefined) {
    await moveAndSettle(fromX, fromY)
  }
  await powershell(mouseDown("left"))
  await sleep(MOVE_SETTLE_MS)
  try {
    await moveAndSettle(toX, toY)
  } finally {
    await powershell(mouseUp("left"))
  }
  return `Dragged from (${fromX ?? "current"}, ${fromY ?? "current"}) to (${toX}, ${toY})`
}

export async function scroll(
  x: number,
  y: number,
  direction: "up" | "down" | "left" | "right",
  amount = 3,
): Promise<string> {
  await moveAndSettle(x, y)
  const dir = direction === "left" || direction === "right" ? "horizontal" : "vertical"
  const signed = direction === "down" || direction === "right" ? -amount : amount
  await powershell(psScroll(signed, dir))
  return `Scrolled ${direction} by ${amount} at (${x}, ${y})`
}
