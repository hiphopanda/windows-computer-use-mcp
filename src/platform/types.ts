/**
 * Windows Computer Use MCP — Type definitions
 */

export interface DisplayInfo {
  id: number
  name: string
  width: number
  height: number
  scaleFactor: number
  isPrimary: boolean
  bounds: { x: number; y: number; width: number; height: number }
}

export interface AppInfo {
  name: string
  displayName: string
  path: string
  isRunning: boolean
}

export interface ScreenshotResult {
  base64: string
  width: number
  height: number
  mimeType: string
}

export interface Coordinate {
  x: number
  y: number
}

export type ScrollDirection = "up" | "down" | "left" | "right"

export type MouseButton = "left" | "right" | "middle"

export interface ToolInput {
  [key: string]: unknown
}
