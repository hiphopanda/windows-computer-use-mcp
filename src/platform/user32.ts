/**
 * Pre-built PowerShell scripts for Win32 API calls via P/Invoke.
 *
 * These scripts use Add-Type to load user32.dll functions at runtime,
 * enabling low-level mouse/keyboard control without native modules.
 */

// ── Mouse ──────────────────────────────────────────────────────────────────

const MOUSEEVENTF_MOVE = 0x0001
const MOUSEEVENTF_LEFTDOWN = 0x0002
const MOUSEEVENTF_LEFTUP = 0x0004
const MOUSEEVENTF_RIGHTDOWN = 0x0008
const MOUSEEVENTF_RIGHTUP = 0x0010
const MOUSEEVENTF_MIDDLEDOWN = 0x0020
const MOUSEEVENTF_MIDDLEUP = 0x0040
const MOUSEEVENTF_WHEEL = 0x0800
const MOUSEEVENTF_HWHEEL = 0x01000
const MOUSEEVENTF_ABSOLUTE = 0x8000

const ADD_TYPE_MOUSE = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class Mouse {
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, int dx, int dy, uint dwData, IntPtr dwExtraInfo);
  [DllImport("user32.dll")] public static extern bool GetCursorPos(out POINT lpPoint);
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X; public int Y; }
}
"@
`

/** Move cursor to absolute screen coordinates */
export function setCursorPos(x: number, y: number): string {
  return `${ADD_TYPE_MOUSE}\n[Mouse]::SetCursorPos(${x}, ${y})`
}

/** Get current cursor position as JSON {x, y} */
export function getCursorPos(): string {
  return `${ADD_TYPE_MOUSE}\n$pt = New-Object Mouse+POINT; [Mouse]::GetCursorPos([ref]$pt) | Out-Null; Write-Output ('{\"x\":' + $pt.X + ',\"y\":' + $pt.Y + '}')`
}

/** Mouse button down */
export function mouseDown(button: "left" | "right" | "middle"): string {
  const flag =
    button === "left" ? MOUSEEVENTF_LEFTDOWN : button === "right" ? MOUSEEVENTF_RIGHTDOWN : MOUSEEVENTF_MIDDLEDOWN
  return `${ADD_TYPE_MOUSE}\n[Mouse]::mouse_event(${flag}, 0, 0, 0, [IntPtr]::Zero)`
}

/** Mouse button up */
export function mouseUp(button: "left" | "right" | "middle"): string {
  const flag =
    button === "left" ? MOUSEEVENTF_LEFTUP : button === "right" ? MOUSEEVENTF_RIGHTUP : MOUSEEVENTF_MIDDLEUP
  return `${ADD_TYPE_MOUSE}\n[Mouse]::mouse_event(${flag}, 0, 0, 0, [IntPtr]::Zero)`
}

/** Click (down + up) at current position */
export function mouseClick(button: "left" | "right" | "middle", count = 1): string {
  const down =
    button === "left" ? MOUSEEVENTF_LEFTDOWN : button === "right" ? MOUSEEVENTF_RIGHTDOWN : MOUSEEVENTF_MIDDLEDOWN
  const up =
    button === "left" ? MOUSEEVENTF_LEFTUP : button === "right" ? MOUSEEVENTF_RIGHTUP : MOUSEEVENTF_MIDDLEUP
  const clicks = Array.from({ length: count }, () => `[Mouse]::mouse_event(${down}, 0, 0, 0, [IntPtr]::Zero); Start-Sleep -Milliseconds 50; [Mouse]::mouse_event(${up}, 0, 0, 0, [IntPtr]::Zero); Start-Sleep -Milliseconds 50`).join(";\n")
  return `${ADD_TYPE_MOUSE}\n${clicks}`
}

/** Scroll wheel. Positive = up/forward, negative = down/backward. Amount in WHEEL_DELTA (120 = 1 notch) */
export function mouseScroll(amount: number, direction: "vertical" | "horizontal"): string {
  const flag = direction === "vertical" ? MOUSEEVENTF_WHEEL : MOUSEEVENTF_HWHEEL
  // WHEEL_DELTA = 120 per notch
  const dwData = amount * 120
  return `${ADD_TYPE_MOUSE}\n[Mouse]::mouse_event(${flag}, 0, 0, ${dwData}, [IntPtr]::Zero)`
}

// ── Keyboard ───────────────────────────────────────────────────────────────

const ADD_TYPE_KEYBOARD = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class Keyboard {
  [DllImport("user32.dll")] public static extern uint SendInput(uint nInputs, INPUT[] pInputs, int cbSize);
  [StructLayout(LayoutKind.Sequential)] public struct INPUT {
    public uint type;
    public InputUnion u;
  }
  [StructLayout(LayoutKind.Explicit)] public struct InputUnion {
    [FieldOffset(0)] public MOUSEINPUT mi;
    [FieldOffset(0)] public KEYBDINPUT ki;
  }
  [StructLayout(LayoutKind.Sequential)] public struct MOUSEINPUT {
    public int dx; public int dy; public uint mouseData; public uint dwFlags; public uint time; public IntPtr dwExtraInfo;
  }
  [StructLayout(LayoutKind.Sequential)] public struct KEYBDINPUT {
    public ushort wVk; public ushort wScan; public uint dwFlags; public uint time; public IntPtr dwExtraInfo;
  }
  public const int INPUT_KEYBOARD = 1;
  public const uint KEYEVENTF_KEYUP = 0x0002;
  public const uint KEYEVENTF_SCANCODE = 0x0008;
  public static readonly int InputStructSize = System.Runtime.InteropServices.Marshal.SizeOf(typeof(INPUT));
}
"@
`

/** Key virtual code mapping for common keys */
const VK_CODES: Record<string, number> = {
  backspace: 0x08, tab: 0x09, enter: 0x0d, return: 0x0d,
  shift: 0x10, ctrl: 0x11, control: 0x11, alt: 0x12, pause: 0x13,
  capslock: 0x14, escape: 0x1b, esc: 0x1b, space: 0x20,
  pageup: 0x21, pagedown: 0x22, end: 0x23, home: 0x24,
  left: 0x25, up: 0x26, right: 0x27, down: 0x28,
  insert: 0x2d, delete: 0x2e,
  f1: 0x70, f2: 0x71, f3: 0x72, f4: 0x73, f5: 0x74, f6: 0x75,
  f7: 0x76, f8: 0x77, f9: 0x78, f10: 0x79, f11: 0x7a, f12: 0x7b,
  numlock: 0x90, scrolllock: 0x91,
  win: 0x5b, super: 0x5b, command: 0x5b, meta: 0x5b,
  printscreen: 0x2c, prtscreen: 0x2c,
}

/** Get VK code for a key name */
export function getVKCode(key: string): number | null {
  const lower = key.toLowerCase()
  if (VK_CODES[lower]) return VK_CODES[lower]
  // Single character
  if (key.length === 1) return key.toUpperCase().charCodeAt(0)
  return null
}

/** Generate a key press script (press then release) */
export function keyPress(vkCode: number): string {
  return `${ADD_TYPE_KEYBOARD}
$inputs = @(
  (New-Object Keyboard+INPUT -Property @{ type = [Keyboard]::INPUT_KEYBOARD; u = (New-Object Keyboard+InputUnion -Property @{ ki = (New-Object Keyboard+KEYBDINPUT -Property @{ wVk = ${vkCode} }) }) }),
  (New-Object Keyboard+INPUT -Property @{ type = [Keyboard]::INPUT_KEYBOARD; u = (New-Object Keyboard+InputUnion -Property @{ ki = (New-Object Keyboard+KEYBDINPUT -Property @{ wVk = ${vkCode}; dwFlags = [Keyboard]::KEYEVENTF_KEYUP }) }) })
)
[Keyboard]::SendInput(2, $inputs, [Keyboard]::InputStructSize)`
}

/** Generate a key down script (press only, no release) */
export function keyDown(vkCode: number): string {
  return `${ADD_TYPE_KEYBOARD}
$inputs = @(
  (New-Object Keyboard+INPUT -Property @{ type = [Keyboard]::INPUT_KEYBOARD; u = (New-Object Keyboard+InputUnion -Property @{ ki = (New-Object Keyboard+KEYBDINPUT -Property @{ wVk = ${vkCode} }) }) })
)
[Keyboard]::SendInput(1, $inputs, [Keyboard]::InputStructSize)`
}

/** Generate a key up script (release only) */
export function keyUp(vkCode: number): string {
  return `${ADD_TYPE_KEYBOARD}
$inputs = @(
  (New-Object Keyboard+INPUT -Property @{ type = [Keyboard]::INPUT_KEYBOARD; u = (New-Object Keyboard+InputUnion -Property @{ ki = (New-Object Keyboard+KEYBDINPUT -Property @{ wVk = ${vkCode}; dwFlags = [Keyboard]::KEYEVENTF_KEYUP }) }) })
)
[Keyboard]::SendInput(1, $inputs, [Keyboard]::InputStructSize)`
}

// ── Window Management ──────────────────────────────────────────────────────

const SW_MINIMIZE = 6
const SW_RESTORE = 9
const SW_SHOW = 5

const ADD_TYPE_WINDOW = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class Win32 {
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(POINT Point);
  [DllImport("user32.dll", CharSet=CharSet.Auto)] public static extern int GetWindowText(IntPtr hWnd, System.Text.StringBuilder lpString, int nMaxCount);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X; public int Y; }
}
"@
`

/** Get the foreground (active) window's process ID */
export function getForegroundProcessId(): string {
  return `${ADD_TYPE_WINDOW}
$hwnd = [Win32]::GetForegroundWindow()
$pid = 0
[Win32]::GetWindowThreadProcessId($hwnd, [ref]$pid) | Out-Null
Write-Output $pid`
}

/** Minimize a window by process ID */
export function minimizeWindow(pid: number): string {
  return `${ADD_TYPE_WINDOW}
$proc = Get-Process -Id ${pid} -ErrorAction SilentlyContinue
if ($proc -and $proc.MainWindowHandle -ne [IntPtr]::Zero) {
  [Win32]::ShowWindow($proc.MainWindowHandle, ${SW_MINIMIZE}) | Out-Null
}`
}

/** Restore a window by process ID */
export function restoreWindow(pid: number): string {
  return `${ADD_TYPE_WINDOW}
$proc = Get-Process -Id ${pid} -ErrorAction SilentlyContinue
if ($proc -and $proc.MainWindowHandle -ne [IntPtr]::Zero) {
  [Win32]::ShowWindow($proc.MainWindowHandle, ${SW_RESTORE}) | Out-Null
}`
}
