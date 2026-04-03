/**
 * Tool definitions for the Windows Computer Use MCP Server.
 *
 * References the original Claude Code Computer Use tool schema structure.
 * Each tool has a name, description, and JSON Schema inputSchema.
 */

export interface ToolDefinition {
  name: string
  description: string
  inputSchema: {
    type: "object"
    properties: Record<string, unknown>
    required?: string[]
  }
}

export const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    name: "screenshot",
    description:
      "Take a screenshot of the current screen. Returns a base64-encoded PNG image. " +
      "Use this to see what's on screen before taking actions.",
    inputSchema: {
      type: "object",
      properties: {
        display_id: {
          type: "number",
          description: "Display index (0-based). Defaults to primary display.",
        },
      },
    },
  },
  {
    name: "mouse_move",
    description:
      "Move the mouse cursor to the specified screen coordinates. " +
      "Coordinates are in pixels with origin at top-left of the primary display.",
    inputSchema: {
      type: "object",
      properties: {
        coordinate: {
          type: "object",
          properties: {
            x: { type: "number", description: "X coordinate in pixels" },
            y: { type: "number", description: "Y coordinate in pixels" },
          },
          required: ["x", "y"],
        },
      },
      required: ["coordinate"],
    },
  },
  {
    name: "left_click",
    description:
      "Left-click at the specified coordinates. If coordinate is omitted, clicks at current cursor position.",
    inputSchema: {
      type: "object",
      properties: {
        coordinate: {
          type: "object",
          properties: {
            x: { type: "number" },
            y: { type: "number" },
          },
        },
        count: {
          type: "number",
          description: "Number of clicks (1=single, 2=double, 3=triple). Default: 1",
        },
      },
    },
  },
  {
    name: "right_click",
    description: "Right-click at the specified coordinates.",
    inputSchema: {
      type: "object",
      properties: {
        coordinate: {
          type: "object",
          properties: {
            x: { type: "number" },
            y: { type: "number" },
          },
        },
      },
    },
  },
  {
    name: "double_click",
    description: "Double-click at the specified coordinates.",
    inputSchema: {
      type: "object",
      properties: {
        coordinate: {
          type: "object",
          properties: {
            x: { type: "number" },
            y: { type: "number" },
          },
        },
      },
    },
  },
  {
    name: "left_click_drag",
    description:
      "Click and drag from start_coordinate to coordinate. If start_coordinate is omitted, drags from current cursor position.",
    inputSchema: {
      type: "object",
      properties: {
        start_coordinate: {
          type: "object",
          properties: {
            x: { type: "number" },
            y: { type: "number" },
          },
        },
        coordinate: {
          type: "object",
          properties: {
            x: { type: "number" },
            y: { type: "number" },
          },
        },
      },
      required: ["coordinate"],
    },
  },
  {
    name: "scroll",
    description:
      "Scroll the mouse wheel at the specified coordinates. " +
      "scroll_amount is in 'clicks' (1 click ≈ 1 notch). Positive = up, negative = down.",
    inputSchema: {
      type: "object",
      properties: {
        coordinate: {
          type: "object",
          properties: {
            x: { type: "number" },
            y: { type: "number" },
          },
        },
        scroll_direction: {
          type: "string",
          enum: ["up", "down", "left", "right"],
          description: "Direction to scroll",
        },
        scroll_amount: {
          type: "number",
          description: "Number of scroll clicks (positive integer). Default: 3",
        },
      },
      required: ["coordinate", "scroll_direction", "scroll_amount"],
    },
  },
  {
    name: "type",
    description:
      "Type a string of text at the current cursor position. " +
      "The text is typed character by character using the keyboard.",
    inputSchema: {
      type: "object",
      properties: {
        text: {
          type: "string",
          description: "The text to type",
        },
      },
      required: ["text"],
    },
  },
  {
    name: "key",
    description:
      "Press a key or key combination. Keys are joined with '+', e.g. 'ctrl+c', 'alt+f4', 'ctrl+shift+a'. " +
      "Common key names: enter, tab, escape, backspace, delete, home, end, pageup, pagedown, " +
      "left, right, up, down, f1-f12, space, capslock, win.",
    inputSchema: {
      type: "object",
      properties: {
        text: {
          type: "string",
          description: "Key combination, e.g. 'ctrl+c' or 'alt+f4'",
        },
      },
      required: ["text"],
    },
  },
  {
    name: "hold_key",
    description:
      "Hold a key for a specified duration in milliseconds.",
    inputSchema: {
      type: "object",
      properties: {
        text: {
          type: "string",
          description: "Key name, e.g. 'shift', 'ctrl', 'alt'",
        },
        duration: {
          type: "number",
          description: "Duration to hold the key in milliseconds",
        },
      },
      required: ["text", "duration"],
    },
  },
  {
    name: "cursor_position",
    description: "Get the current cursor position as {x, y} coordinates.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "list_running_applications",
    description: "List all running applications with visible windows.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "get_frontmost_application",
    description: "Get the currently focused (foreground) application.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "open_application",
    description: "Open an application by name or path.",
    inputSchema: {
      type: "object",
      properties: {
        application: {
          type: "string",
          description: "Application name (e.g. 'notepad') or full path (e.g. 'C:\\Program Files\\...')",
        },
      },
      required: ["application"],
    },
  },
  {
    name: "list_displays",
    description: "List all connected displays with their dimensions and positions.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "read_clipboard",
    description: "Read the current text content of the clipboard.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "write_clipboard",
    description: "Write text to the clipboard.",
    inputSchema: {
      type: "object",
      properties: {
        text: {
          type: "string",
          description: "The text to write to the clipboard",
        },
      },
      required: ["text"],
    },
  },
  {
    name: "zoom",
    description: "Take a screenshot of a specific region of the screen.",
    inputSchema: {
      type: "object",
      properties: {
        region: {
          type: "object",
          properties: {
            x: { type: "number", description: "Left edge in pixels" },
            y: { type: "number", description: "Top edge in pixels" },
            width: { type: "number", description: "Width in pixels" },
            height: { type: "number", description: "Height in pixels" },
          },
          required: ["x", "y", "width", "height"],
        },
      },
      required: ["region"],
    },
  },
]
