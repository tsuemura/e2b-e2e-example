import { mkdir, writeFile } from 'node:fs/promises';
import { sandbox } from './sandbox.mts';

await sandbox.commands.run('cd /app && tar -czf /tmp/e2e-result.tgz artifacts', { user: 'root' });
const directory = `artifacts/${Date.now()}`;
await mkdir(directory, { recursive: true });
await writeFile(`${directory}/result.tgz`, await sandbox.files.read('/tmp/e2e-result.tgz', { format: 'bytes', user: 'root' }));
console.log(directory);
