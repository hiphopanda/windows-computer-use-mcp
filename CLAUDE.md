# Windows Computer Use MCP Server

An MCP server that provides desktop automation tools for Windows via the Model Context Protocol.

## Architecture

- **Runtime**: Bun (>=1.3.11), TypeScript
- **Transport**: stdio (MCP protocol)
- **Platform layer**: All desktop operations go through PowerShell scripts executed via `Bun.spawn`. Low-level input uses Win32 P/Invoke (`user32.dll`) loaded at runtime via `Add-Type`.
- **No native modules** — everything is PowerShell + Win32 API via P/Invoke.

## Source Structure

```
src/
├── index.ts              # MCP server entry, tool dispatcher
├── tools/
│   ├── definitions.ts    # Tool schemas (MCP tool definitions)
│   ├── mouse.ts          # Mouse move, click, drag, scroll
│   ├── keyboard.ts       # Type text, key combos, hold key
│   ├── cursor.ts         # Get cursor position
│   ├── clipboard.ts      # Read/write clipboard
│   ├── apps.ts           # List/get/open applications
│   └── display.ts        # List connected displays
├── platform/
│   ├── powershell.ts     # PowerShell execution wrapper
│   ├── user32.ts         # Win32 API P/Invoke scripts (mouse, keyboard, window)
│   └── types.ts          # Shared TypeScript types
└── utils/
    ├── coordinates.ts    # DPI scaling, multi-monitor helpers
    ├── image.ts          # Screenshot capture via System.Drawing
    └── sleep.ts          # Async sleep utility
```

## Commands

- `bun run dev` — run in dev mode
- `bun run build` — build to dist/
- `bun run start` — run built version

## Tools Provided

`screenshot`, `zoom`, `mouse_move`, `left_click`, `right_click`, `double_click`, `left_click_drag`, `scroll`, `type`, `key`, `hold_key`, `cursor_position`, `list_running_applications`, `get_frontmost_application`, `open_application`, `list_displays`, `switch_display`, `read_clipboard`, `write_clipboard`

## Key Design Decisions

- PowerShell is the execution layer (like JXA/osascript on macOS). Each tool builds a PowerShell script string and executes it.
- `user32.ts` generates inline C# P/Invoke definitions that PowerShell compiles at runtime — no precompiled binaries needed.
- Screenshots go through `System.Drawing` → save to temp file → read as base64 → cleanup.
- Coordinate system: pixels, origin at top-left of the specified display.
