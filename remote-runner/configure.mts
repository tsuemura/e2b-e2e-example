import { readFile } from 'node:fs/promises';
import { sandbox } from './sandbox.mts';

await sandbox.files.write('/app/e2e.config.ts', await readFile('e2e.config.ts', 'utf8'), { user: 'root' });
console.log('e2e.config.ts をE2Bへ転送しました');
