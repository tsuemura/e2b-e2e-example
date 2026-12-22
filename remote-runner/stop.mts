import { rm } from 'node:fs/promises';
import { sandbox } from './sandbox.mts';

await sandbox.kill();
await rm('.sandbox-id');
console.log('サンドボックスを終了しました');
