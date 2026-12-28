// Reinicia la base local aislada que usa Playwright (QBITE_DATA_FILE=.data/e2e.json).
import fs from 'node:fs';
import path from 'node:path';

const file = path.join(process.cwd(), '.data', 'e2e.json');
for (const f of [file, `${file}.tmp`]) {
  try {
    fs.rmSync(f, { force: true });
  } catch {
    // ignorar
  }
}
if (fs.existsSync(path.join(process.cwd(), '.data'))) {
  for (const name of fs.readdirSync(path.join(process.cwd(), '.data'))) {
    if (name.startsWith('e2e.json.') && name.endsWith('.tmp')) {
      fs.rmSync(path.join(process.cwd(), '.data', name), { force: true });
    }
  }
}
console.log('[e2e] base local reiniciada:', file);
