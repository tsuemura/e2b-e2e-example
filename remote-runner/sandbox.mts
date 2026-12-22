import { readFile } from 'node:fs/promises';
import { Sandbox } from 'e2b';

const sandboxId = (await readFile('.sandbox-id', 'utf8')).trim();
export const sandbox = await Sandbox.connect(sandboxId);
