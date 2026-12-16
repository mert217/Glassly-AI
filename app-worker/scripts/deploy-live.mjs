import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const uuid = process.env.GLASSLY_D1_DATABASE_ID || '';
if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(uuid) || !/[1-9a-f]/i.test(uuid)) {
  console.error('Missing existing production D1 binding. No deployment was attempted.');
  process.exit(1);
}
const config = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'));
config.d1_databases[0].database_id = uuid;
const path = '.wrangler.glassly-live.json';
writeFileSync(path, JSON.stringify(config), {mode: 0o600, flag: 'wx'});
try {
  const result = spawnSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js','deploy','--config',path], {stdio:'inherit'});
  process.exitCode = result.status ?? 1;
} finally {
  rmSync(path, {force:true});
}
