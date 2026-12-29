// Baca blok app-release-info dalam web/index.html.
// Cetak APP_VERSION=x.y.z (untuk GITHUB_ENV) dan tulis nota release ke NOTES_FILE.
import { readFile, writeFile } from 'node:fs/promises';

const html = await readFile('web/index.html', 'utf8');
const m = html.match(/<script id="app-release-info" type="application\/json">([\s\S]*?)<\/script>/);
if (!m) throw new Error('Tak jumpa app-release-info dalam web/index.html');
const info = JSON.parse(m[1]);
if (!/^\d+\.\d+\.\d+$/.test(info.version)) throw new Error('Nombor versi tidak sah: ' + info.version);
const entry = info.changes.find((c) => c.version === info.version);
if (!entry) throw new Error('Tiada nota "changes" untuk versi ' + info.version);

await writeFile(process.env.NOTES_FILE, entry.notes.map((n) => '• ' + n).join('\n') + '\n');
console.log('APP_VERSION=' + info.version);
