import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { Sandbox } from 'e2b';

if (existsSync('.sandbox-id')) {
  throw new Error('.sandbox-id が存在します。先に stop.mts で終了してください');
}
const sandbox = await Sandbox.create('e2e-todomvc-bun', { timeoutMs: 30 * 60 * 1000 });
try {
  await writeFile('.sandbox-id', sandbox.sandboxId);
} catch (error) {
  await sandbox.kill();
  throw error;
}
console.log('Sandbox:', sandbox.sandboxId);
