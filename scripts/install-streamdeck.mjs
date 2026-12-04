/* Installs (or updates) the Stream Deck plugin from tools/streamdeck and
   restarts the Stream Deck app so it loads it.
     node scripts/install-streamdeck.mjs            install + restart
     node scripts/install-streamdeck.mjs --no-restart
     node scripts/install-streamdeck.mjs --remove   uninstall + restart
     node scripts/install-streamdeck.mjs --profiles opens the ready-made profiles
                                                    (15-key and Stream Deck +) in
                                                    the Stream Deck app's import dialog */
import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { writeProfiles } from './build-streamdeck-profiles.mjs';

const ID = 'com.vimap.tracker.sdPlugin';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'tools', 'streamdeck', ID);
const appData = process.env.APPDATA;
if (process.platform !== 'win32' || !appData) { console.error('This installer is for Windows.'); process.exit(1); }
const dest = path.join(appData, 'Elgato', 'StreamDeck', 'Plugins', ID);
const exe = path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Elgato', 'StreamDeck', 'StreamDeck.exe');
const remove = process.argv.includes('--remove'), restart = !process.argv.includes('--no-restart');

/* --profiles: just open the profile files; the Stream Deck app asks before importing */
if (process.argv.includes('--profiles')) {
  const files = writeProfiles(path.join(dest, 'profiles'));
  for (const f of files) { spawn('cmd', ['/c', 'start', '', f], { detached: true, stdio: 'ignore' }).unref(); await new Promise((r) => setTimeout(r, 2500)); }
  console.log('Opened ' + files.map((f) => path.basename(f)).join(' and ') + ' – pick the device in the Stream Deck app.');
  process.exit(0);
}

function running() { try { return /StreamDeck\.exe/i.test(execSync('tasklist /FI "IMAGENAME eq StreamDeck.exe" /NH').toString()); } catch { return false; } }

if (restart && running()) { execSync('taskkill /IM StreamDeck.exe /F', { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1500)); }

fs.rmSync(dest, { recursive: true, force: true });          // only our own plugin folder
if (!remove) {
  fs.cpSync(src, dest, { recursive: true, filter: (p) => !/plugin\.log$/.test(p) });
  writeProfiles(path.join(dest, 'profiles'));         // ready-made layouts (manifest "Profiles")
  console.log('Installed to ' + dest);
} else console.log('Removed ' + dest);

if (restart) {
  if (fs.existsSync(exe)) { spawn(exe, [], { detached: true, stdio: 'ignore' }).unref(); console.log('Stream Deck restarted.'); }
  else console.log('Start the Stream Deck app yourself (not found at ' + exe + ').');
}
