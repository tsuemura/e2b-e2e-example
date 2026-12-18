import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { Sandbox } from 'e2b';

if (!process.versions.bun) throw new Error('Run this script with Bun');
console.log('Host runtime: Bun ' + process.versions.bun);
const authPath = join(process.env.CODEX_HOME ?? join(homedir(), '.codex'), 'auth.json');
const auth = await readFile(authPath, 'utf8');
if (JSON.parse(auth).auth_mode !== 'chatgpt') throw new Error('ChatGPT認証のCodexログインが必要です');
const sandbox = await Sandbox.create('e2e-explore-bun-only', { timeoutMs: 15 * 60 * 1000 });
console.log(`Sandbox: ${sandbox.sandboxId}`);
const directory = `artifacts/bun-only-subscription-${Date.now()}`;
try {
  await mkdir(directory, { recursive: true });
  const before = await sandbox.commands.run('if command -v node; then exit 1; fi; bun --version', { user: 'root' });
  console.log('No Node.js executable before install; Bun ' + before.stdout.trim());
  console.log('Installing Codex and ACP inside E2B');
  await sandbox.commands.run('cd /app && bun add --dev --exact @e2e-dev/acp@0.1.5 @agentclientprotocol/codex-acp@2.16.1 @openai/codex@0.179.0', { user: 'root', timeoutMs: 180000 });
  await sandbox.commands.run('mkdir -p /root/.codex && chmod 700 /root/.codex', { user: 'root' });
  await sandbox.files.write('/root/.codex/auth.json', auth, { user: 'root' });
  await sandbox.commands.run('chmod 600 /root/.codex/auth.json', { user: 'root' });
  await sandbox.files.write('/app/e2e.config.ts', `
import type { E2EConfig } from 'e2e';
import { web } from '@e2e-dev/web';
import { codex } from '@e2e-dev/acp';
console.log('e2e runtime: ' + (process.versions.bun ? 'Bun ' + process.versions.bun : 'Node ' + process.version));
export default {
  targets: [{ name: 'web', engine: web(), app: {
    url: 'http://127.0.0.1:4173',
    command: { executable: 'bun', args: ['--bun', 'run', 'preview'], reuseExisting: false },
  }}],
  agents: { default: { executor: codex({ env: {
    CODEX_HOME: '/root/.codex', OPENAI_API_KEY: '', CODEX_API_KEY: '', AI_GATEWAY_API_KEY: '',
  }}) } },
  workers: 1, reporters: ['list', 'markdown'],
} satisfies E2EConfig;
`, { user: 'root' });
  const envs = { CODEX_HOME: '/root/.codex', OPENAI_API_KEY: '', CODEX_API_KEY: '', AI_GATEWAY_API_KEY: '', CI: '1', DO_NOT_TRACK: '1' };
  const status = await sandbox.commands.run('cd /app && bun ./node_modules/@openai/codex/bin/codex.js login status', { user: 'root', envs });
  console.log((status.stdout + status.stderr).trim());
  await sandbox.commands.run('if command -v node; then exit 1; fi', { user: 'root' });
  console.log('No Node.js executable after install');
  console.log('Running e2e explore with Codex subscription');
  await sandbox.commands.run(`
    cd /app || exit 2
    mkdir -p artifacts
    bunx --bun e2e explore '本の検索を操作し、空入力、日本語入力、該当なしの表示を確認し、不具合があれば報告して' \
      --target web --max-steps 3 --timeout 300000 --output artifacts/report \
      > artifacts/console.log 2>&1
    code=$?
    printf '%s' "$code" > artifacts/exit-code.txt
    tar -czf /app/result.tgz artifacts
  `, { user: 'root', timeoutMs: 420000, envs });
  await writeFile(`${directory}/result.tgz`, await sandbox.files.read('/app/result.tgz', { format: 'bytes', user: 'root' }));
  const code = Number(await sandbox.files.read('/app/artifacts/exit-code.txt', { user: 'root' }));
  console.log(`Exit code: ${code}`);
  console.log(`Artifacts: ${directory}/result.tgz`);
  process.exitCode = code;
} finally {
  await sandbox.kill();
  console.log('Sandbox terminated');
}
