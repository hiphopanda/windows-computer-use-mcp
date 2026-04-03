#!/usr/bin/env node
/**
 * Windows Computer Use MCP Server
 *
 * An MCP server that provides desktop automation tools for Windows:
 * screenshot, mouse, keyboard, clipboard, display, and app management.
 *
 * Usage: Configure in your MCP client settings:
 *   { "mcpServers": { "computer-use": { "type": "stdio", "command": "windows-computer-use-mcp" } } }
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js"
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js"
import { ListToolsRequestSchema, CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js"
import { TOOL_DEFINITIONS } from "./tools/definitions.js"
import { captureScreen, captureRegion } from "./utils/image.js"
import * as mouse from "./tools/mouse.js"
import * as keyboard from "./tools/keyboard.js"
import * as cursorTools from "./tools/cursor.js"
import * as clipboardTools from "./tools/clipboard.js"
import * as appsTools from "./tools/apps.js"
import * as displayTools from "./tools/display.js"

// ── Server ──────────────────────────────────────────────────────────────────

const server = new Server(
  { name: "windows-computer-use", version: "0.1.0" },
  { capabilities: { tools: {} } },
)

// ── List Tools ──────────────────────────────────────────────────────────────

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: TOOL_DEFINITIONS.map(t => ({
    name: t.name,
    description: t.description,
    inputSchema: t.inputSchema,
  })),
}))

// ── Call Tool ───────────────────────────────────────────────────────────────

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params
  try {
    const result = await dispatchTool(name, args ?? {})

    // Image result → return as MCP image content block
    if (typeof result === "object" && result !== null && "_image" in (result as object)) {
      const img = (result as any)._image
      return {
        content: [
          { type: "image", data: img.base64, mimeType: img.mimeType || "image/png" },
          { type: "text", text: `Screenshot: ${img.width}x${img.height}` },
        ],
      }
    }

    return { content: [{ type: "text", text: String(result) }] }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return { content: [{ type: "text", text: `Error: ${message}` }], isError: true }
  }
})

// ── Tool Dispatcher ─────────────────────────────────────────────────────────

async function dispatchTool(name: string, params: Record<string, unknown>): Promise<string | object> {
  const coord = params.coordinate as { x: number; y: number } | undefined
  const startCoord = params.start_coordinate as { x: number; y: number } | undefined

  switch (name) {
    // ── Screenshot ──
    case "screenshot": {
      const displayId = (params.display_id as number) ?? 0
      const { base64, width, height } = await captureScreen(displayId)
      return { _image: { base64, width, height, mimeType: "image/png" } }
    }

    case "zoom": {
      const region = params.region as { x: number; y: number; width: number; height: number } | undefined
      if (!region) throw new Error("Missing region parameter")
      const { base64, width, height } = await captureRegion(region.x, region.y, region.width, region.height)
      return { _image: { base64, width, height, mimeType: "image/png" } }
    }

    // ── Mouse ──
    case "mouse_move":
      if (!coord) throw new Error("Missing coordinate")
      return mouse.mouseMove(coord.x, coord.y)

    case "left_click":
      return mouse.leftClick(coord?.x, coord?.y, (params.count as number) ?? 1)

    case "right_click":
      return mouse.rightClick(coord?.x, coord?.y)

    case "double_click":
      return mouse.doubleClick(coord?.x, coord?.y)

    case "left_click_drag":
      if (!coord) throw new Error("Missing coordinate (destination)")
      return mouse.leftClickDrag(startCoord?.x, startCoord?.y, coord.x, coord.y)

    case "scroll": {
      if (!coord) throw new Error("Missing coordinate")
      const direction = (params.scroll_direction as string) ?? "down"
      const amount = (params.scroll_amount as number) ?? 3
      return mouse.scroll(coord.x, coord.y, direction as "up" | "down" | "left" | "right", amount)
    }

    // ── Keyboard ──
    case "type": {
      const text = params.text as string
      if (!text) throw new Error("Missing text parameter")
      return keyboard.typeText(text)
    }

    case "key": {
      const text = params.text as string
      if (!text) throw new Error("Missing text parameter")
      return keyboard.keyCombo(text)
    }

    case "hold_key": {
      const text = params.text as string
      const duration = (params.duration as number) ?? 500
      if (!text) throw new Error("Missing text parameter")
      return keyboard.holdKey(text, duration)
    }

    // ── Cursor ──
    case "cursor_position": {
      const pos = await cursorTools.getCursorPosition()
      return JSON.stringify(pos)
    }

    // ── Clipboard ──
    case "read_clipboard":
      return await clipboardTools.readClipboard()

    case "write_clipboard": {
      const text = params.text as string
      if (!text) throw new Error("Missing text parameter")
      await clipboardTools.writeClipboard(text)
      return "Clipboard updated"
    }

    // ── Apps ──
    case "list_running_applications": {
      const list = await appsTools.listRunningApplications()
      return JSON.stringify(list, null, 2)
    }

    case "get_frontmost_application": {
      const app = await appsTools.getFrontmostApplication()
      return JSON.stringify(app)
    }

    case "open_application": {
      const app = params.application as string
      if (!app) throw new Error("Missing application parameter")
      return appsTools.openApplication(app)
    }

    // ── Display ──
    case "list_displays": {
      const displays = await displayTools.listDisplays()
      return JSON.stringify(displays, null, 2)
    }

    case "switch_display": {
      const displayId = params.display_id as number
      return `Display operations are display_id-indexed. Use display_id=${displayId ?? 0} in screenshot calls.`
    }

    default:
      throw new Error(`Unknown tool: ${name}`)
  }
}

// ── Start ───────────────────────────────────────────────────────────────────

async function main() {
  if (process.platform !== "win32") {
    console.error("Error: windows-computer-use-mcp only runs on Windows.")
    process.exit(1)
  }

  const transport = new StdioServerTransport()
  await server.connect(transport)
}

main().catch(err => {
  console.error("Fatal:", err)
  process.exit(1)
})
