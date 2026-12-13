[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type @"
using System;
using System.Text;
using System.Runtime.InteropServices;
public class WinEnum {
  delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern int GetWindowTextW(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  public static string List() {
    var sb = new StringBuilder();
    EnumWindows((h, l) => {
      if (IsWindowVisible(h)) {
        var t = new StringBuilder(512);
        GetWindowTextW(h, t, 512);
        uint pid; GetWindowThreadProcessId(h, out pid);
        string pn = "";
        try { pn = System.Diagnostics.Process.GetProcessById((int)pid).ProcessName; } catch {}
        if (t.Length > 0) sb.AppendLine(pid + " [" + pn + "] " + t);
      }
      return true;
    }, IntPtr.Zero);
    return sb.ToString();
  }
}
"@
[WinEnum]::List()