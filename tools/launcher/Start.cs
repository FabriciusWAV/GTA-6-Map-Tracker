// Start VI Map Tracker.exe – starts scripts/serve.mjs and opens the map in your browser.
// Build: tools\launcher\build.cmd   (uses the C# compiler that ships with Windows / .NET Framework 4)
// While it runs, F9 / F10 work in every program (also in a game window):
//   F9  = mark the current task found      F10 = undo the last change
// They call POST http://127.0.0.1:5173/api/hotkey?action=found|undo, which the open tracker tabs act on.
using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Threading;

class Start
{
    const int Port = 5173;
    static readonly string Url = "http://localhost:" + Port + "/";

    static int Main()
    {
        Console.Title = "VI Map Tracker – server";
        string root = AppDomain.CurrentDomain.BaseDirectory;
        string script = Path.Combine(root, "scripts", "serve.mjs");
        if (!File.Exists(script)) return Fail("Could not find scripts\\serve.mjs.\nKeep this exe in the map folder (next to index.html).");

        if (Listening())
        {
            Console.WriteLine("The server is already running – opening the map.");
            Open();
            Thread.Sleep(1500);
            return 0;
        }

        string node = FindNode();
        if (node == null) return Fail("Node.js was not found.\nInstall it from https://nodejs.org (LTS) and try again.");

        var psi = new ProcessStartInfo(node, "\"" + script + "\" " + Port) { WorkingDirectory = root, UseShellExecute = false };
        Process server;
        try { server = Process.Start(psi); }
        catch (Exception e) { return Fail("Could not start Node.js: " + e.Message); }

        Console.WriteLine("VI Map Tracker is running on " + Url);
        Console.WriteLine("Close this window (or press Ctrl+C) to stop the server.\n");

        for (int i = 0; i < 50 && !server.HasExited && !Listening(); i++) Thread.Sleep(200);
        if (server.HasExited) return Fail("The server stopped right away (exit code " + server.ExitCode + "). See the messages above.");
        Open();
        StartHotkeys();

        server.WaitForExit();
        return server.ExitCode;
    }

    /* ---------- global hotkeys ---------- */
    [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr hWnd, int id, uint mods, uint vk);
    [DllImport("user32.dll")] static extern int GetMessage(out MSG msg, IntPtr hWnd, uint min, uint max);
    [StructLayout(LayoutKind.Sequential)] struct MSG { public IntPtr hwnd; public uint message; public IntPtr wParam; public IntPtr lParam; public uint time; public int x, y; }
    const uint WM_HOTKEY = 0x0312, MOD_NOREPEAT = 0x4000, VK_F9 = 0x78, VK_F10 = 0x79;

    static void StartHotkeys()
    {
        var t = new Thread(() =>
        {
            bool f9 = RegisterHotKey(IntPtr.Zero, 1, MOD_NOREPEAT, VK_F9), f10 = RegisterHotKey(IntPtr.Zero, 2, MOD_NOREPEAT, VK_F10);
            Console.WriteLine("Hotkeys: " + (f9 ? "F9 = mark current task found" : "F9 is used by another program") + " · " +
                                            (f10 ? "F10 = undo" : "F10 is used by another program"));
            MSG m;
            while (GetMessage(out m, IntPtr.Zero, 0, 0) > 0)
                if (m.message == WM_HOTKEY) { var action = m.wParam.ToInt32() == 1 ? "found" : "undo"; ThreadPool.QueueUserWorkItem(_ => Hotkey(action)); }
        });
        t.IsBackground = true;
        t.Start();
    }

    static void Hotkey(string action)
    {
        try
        {
            var req = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + Port + "/api/hotkey?action=" + action);
            req.Method = "POST"; req.ContentLength = 0; req.Timeout = 3000;
            using (var r = (HttpWebResponse)req.GetResponse())
            using (var rd = new StreamReader(r.GetResponseStream()))
            {
                var body = rd.ReadToEnd();
                Console.WriteLine(DateTime.Now.ToString("HH:mm:ss") + "  " + (action == "found" ? "F9 found" : "F10 undo") + (body.Contains("\"tabs\":0") ? " – no tracker tab is open" : ""));
            }
        }
        catch (Exception e) { Console.WriteLine("Hotkey failed: " + e.Message); }
    }

    static bool Listening()
    {
        try { using (var c = new TcpClient()) { var r = c.BeginConnect("127.0.0.1", Port, null, null); return r.AsyncWaitHandle.WaitOne(300) && c.Connected; } }
        catch { return false; }
    }

    static string FindNode()
    {
        foreach (var dir in (Environment.GetEnvironmentVariable("PATH") ?? "").Split(';'))
        {
            try { var p = Path.Combine(dir.Trim().Trim('"'), "node.exe"); if (File.Exists(p)) return p; } catch { }
        }
        foreach (var p in new[] {
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "nodejs", "node.exe"),
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "nodejs", "node.exe") })
            if (File.Exists(p)) return p;
        return null;
    }

    static void Open()
    {
        try { Process.Start(new ProcessStartInfo(Url) { UseShellExecute = true }); }
        catch { Console.WriteLine("Open " + Url + " in your browser."); }
    }

    static int Fail(string msg)
    {
        Console.ForegroundColor = ConsoleColor.Red;
        Console.WriteLine(msg);
        Console.ResetColor();
        Console.WriteLine("\nPress any key to close.");
        try { Console.ReadKey(true); } catch { }
        return 1;
    }
}
