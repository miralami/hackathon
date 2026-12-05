# Tutup dialog modal REAPER ("Save unsaved project?", dsb.) dengan menekan tombol No.
# Dipakai karena REAPER memblokir bridge MCP selama dialog terbuka.
$code = @'
using System;
using System.Text;
using System.Runtime.InteropServices;
public class Rw {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumChildWindows(IntPtr p, EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool IsWindowEnabled(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, uint msg, IntPtr w, IntPtr l);
  public static IntPtr FindDialog(uint pid) {
    IntPtr found = IntPtr.Zero;
    EnumWindows((h, l) => {
      uint p; GetWindowThreadProcessId(h, out p);
      if (p != pid) return true;
      var c = new StringBuilder(64); GetClassName(h, c, 64);
      var t = new StringBuilder(256); GetWindowText(h, t, 256);
      if (c.ToString() == "#32770" && t.ToString() == "REAPER Query") { found = h; return false; }
      return true;
    }, IntPtr.Zero);
    return found;
  }
  public static bool ClickNo(IntPtr dlg) {
    bool done = false;
    EnumChildWindows(dlg, (h, l) => {
      var t = new StringBuilder(64); GetWindowText(h, t, 64);
      if (t.ToString().Replace("&", "") == "No") { SendMessage(h, 0x00F5, IntPtr.Zero, IntPtr.Zero); done = true; return false; }
      return true;
    }, IntPtr.Zero);
    return done;
  }
}
'@
Add-Type -TypeDefinition $code -ErrorAction SilentlyContinue
$p = Get-Process reaper -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $p) { "reaper not running"; exit 1 }
$dlg = [Rw]::FindDialog([uint32]$p.Id)
if ($dlg -eq [IntPtr]::Zero) { "no modal dialog" ; exit 0 }
$ok = [Rw]::ClickNo($dlg)
"dialog $dlg -> clicked No: $ok"
