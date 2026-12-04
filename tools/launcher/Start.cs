// Start VI Map Tracker.exe – starts scripts/serve.mjs and opens the map in your browser.
// Build: tools\launcher\build.cmd   (uses the C# compiler that ships with Windows / .NET Framework 4)
using System;
using System.Diagnostics;
using System.IO;
using System.Net.Sockets;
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

        server.WaitForExit();
        return server.ExitCode;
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
