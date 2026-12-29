// Dijalankan selepas `npx cap add android`.
// Ganti ikon & splash default Capacitor dengan ikon Poket Harian.
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const RES = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');
const MY_RES = path.join(ROOT, 'android-res');
const MANIFEST = path.join(ROOT, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');

// Data app (termasuk API key AI) hanya boleh masuk sandaran awan Android yang disulitkan
// dengan kunci skrin pengguna. Android 12+: dataExtractionRules; Android 9-11: fullBackupContent.
const EXTRACTION_RULES = `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
    <cloud-backup disableIfNoEncryptionCapabilities="true">
        <include domain="root" path="." />
    </cloud-backup>
</data-extraction-rules>
`;
const BACKUP_CONTENT = `<?xml version="1.0" encoding="utf-8"?>
<full-backup-content>
    <include domain="root" path="." requireFlags="clientSideEncryption" />
</full-backup-content>
`;

async function limitCloudBackup() {
  await mkdir(path.join(RES, 'xml'), { recursive: true });
  await writeFile(path.join(RES, 'xml', 'data_extraction_rules.xml'), EXTRACTION_RULES);
  await writeFile(path.join(RES, 'xml', 'backup_content.xml'), BACKUP_CONTENT);
  const xml = await readFile(MANIFEST, 'utf8');
  if (/dataExtractionRules|fullBackupContent/.test(xml)) throw new Error('Manifest sudah ada peraturan sandaran; semak patch-android.mjs.');
  const out = xml.replace(/<application\b/, '<application\n        android:dataExtractionRules="@xml/data_extraction_rules"\n        android:fullBackupContent="@xml/backup_content"');
  if (out === xml) throw new Error('Tak jumpa <application> dalam AndroidManifest.xml');
  await writeFile(MANIFEST, out);
  console.log('Sandaran awan dihadkan kepada sandaran yang disulitkan.');
}

async function exists(p) { try { await stat(p); return true; } catch { return false; } }

async function main() {
  if (!(await exists(RES))) throw new Error('Folder android belum wujud. Jalankan `npx cap add android` dahulu.');

  // Buang splash.png Capacitor (drawable, drawable-land-*, drawable-port-*)
  for (const dir of await readdir(RES)) {
    if (!dir.startsWith('drawable')) continue;
    const f = path.join(RES, dir, 'splash.png');
    if (await exists(f)) await rm(f);
  }

  // Salin ikon launcher, warna latar adaptive icon & splash baharu
  await cp(MY_RES, RES, { recursive: true, force: true });
  console.log('Ikon & splash Poket Harian dipasang.');

  await limitCloudBackup();
}

main().catch((e) => { console.error(e); process.exit(1); });
