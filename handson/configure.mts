import { readFile } from 'node:fs/promises';
import { sandbox } from './sandbox.mts';

await sandbox.commands.run('cd /app && bun add --dev --exact @e2e-dev/acp@0.1.5 @agentclientprotocol/codex-acp@2.16.1', { user: 'root', timeoutMs: 180000 });
await sandbox.files.write('/app/e2e.config.ts', await readFile('e2e.config.ts', 'utf8'), { user: 'root' });
console.log('e2e.config.ts をE2Bへ転送しました');
