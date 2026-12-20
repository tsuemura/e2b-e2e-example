import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { Sandbox } from 'e2b';

if (!process.versions.bun) throw new Error('Run this script with Bun');
console.log('Host runtime: Bun ' + process.versions.bun);
const mode = process.argv[2];
if (mode !== 'gateway' && mode !== 'codex') {
  throw new Error('使い方: bun run run-explore.mts gateway または codex');
}
if (mode === 'gateway' && !process.env.AI_GATEWAY_API_KEY) {
  throw new Error('.env に AI_GATEWAY_API_KEY を設定してください');
}
const sandbox = await Sandbox.create('e2e-todomvc-bun', { timeoutMs: 25 * 60 * 1000 });
console.log(`Sandbox: ${sandbox.sandboxId}`);
const directory = `artifacts/${mode}-${Date.now()}`;
try {
  await mkdir(directory, { recursive: true });
  const before = await sandbox.commands.run('if command -v node; then exit 1; fi; bun --version', { user: 'root' });
  console.log('No Node.js executable before install; Bun ' + before.stdout.trim());
  const server = await sandbox.commands.run('cd /app && bun --bun run preview --host 127.0.0.1 --port 4173 --strictPort', { user: 'root', background: true, timeoutMs: 0 });
  await server.disconnect();
  const response = await sandbox.commands.run(`bun -e '
    for (let i = 0; i < 50; i++) {
      const r = await fetch("http://127.0.0.1:4173").catch(() => null);
      if (r?.ok) { console.log(r.status); console.log((await r.text()).includes("TodoMVC")); process.exit(0); }
      await Bun.sleep(200);
    }
    throw new Error("App did not start");
  '`, { user: 'root' });
  console.log(response.stdout);
  if (mode === 'codex') {
    await sandbox.commands.run('cd /app && bun add --dev --exact @e2e-dev/acp@0.1.5 @agentclientprotocol/codex-acp@2.16.1 @openai/codex@0.179.0', { user: 'root', timeoutMs: 180000 });
  } else {
    await sandbox.commands.run('cd /app && bun add --dev --exact ai@7.1.14', { user: 'root', timeoutMs: 180000 });
  }
  await sandbox.files.write('/app/e2e.config.ts', await readFile(new URL(`./e2e.${mode}.config.ts`, import.meta.url), 'utf8'), { user: 'root' });
  const envs = { CODEX_HOME: '/root/.codex', OPENAI_API_KEY: '', CODEX_API_KEY: '', AI_GATEWAY_API_KEY: mode === 'gateway' ? process.env.AI_GATEWAY_API_KEY! : '', E2E_MODEL: process.env.E2E_MODEL ?? 'openai/gpt-6-luna-fast', CI: '1', DO_NOT_TRACK: '1' };
  if (mode === 'codex') {
    await sandbox.commands.run('mkdir -p /root/.codex && chmod 700 /root/.codex', { user: 'root' });
    console.log('E2B内でCodexにログインします。表示されたURLを開き、コードを入力してください。');
    await sandbox.commands.run('cd /app && bun ./node_modules/@openai/codex/bin/codex.js login --device-auth', {
      user: 'root', envs, timeoutMs: 600000,
      onStdout: data => { process.stdout.write(data); },
      onStderr: data => { process.stderr.write(data); },
    });
    const status = await sandbox.commands.run('cd /app && bun ./node_modules/@openai/codex/bin/codex.js login status', { user: 'root', envs });
    console.log((status.stdout + status.stderr).trim());
  }
  await sandbox.commands.run('if command -v node; then exit 1; fi', { user: 'root' });
  console.log('No Node.js executable after install');
  console.log(`Running e2e explore: ${mode}`);
  await sandbox.commands.run(`
    cd /app || exit 2
    mkdir -p artifacts
    bunx --bun e2e explore 'タスクの追加・編集・完了・削除と、未完了・完了の絞り込みを確認し、不具合があれば報告して' \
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
