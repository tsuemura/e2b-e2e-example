import { sandbox } from './sandbox.mts';

const envs = { CODEX_HOME: '/root/.codex', OPENAI_API_KEY: '', CODEX_API_KEY: '', AI_GATEWAY_API_KEY: '' };
await sandbox.commands.run('cd /app && bun add --dev --exact @openai/codex@0.179.0', { user: 'root', timeoutMs: 180000 });
await sandbox.commands.run('mkdir -p /root/.codex && chmod 700 /root/.codex', { user: 'root' });

await sandbox.commands.run('cd /app && bun ./node_modules/@openai/codex/bin/codex.js login --device-auth', {
  user: 'root', envs, timeoutMs: 600000,
  onStdout: data => { process.stdout.write(data); },
  onStderr: data => { process.stderr.write(data); },
});

const login = await sandbox.commands.run('cd /app && bun ./node_modules/@openai/codex/bin/codex.js login status', { user: 'root', envs });
console.log(login.stdout + login.stderr);
