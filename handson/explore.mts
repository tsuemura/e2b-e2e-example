import { sandbox } from './sandbox.mts';

const envs = { CODEX_HOME: '/root/.codex', OPENAI_API_KEY: '', CODEX_API_KEY: '', AI_GATEWAY_API_KEY: '', CI: '1' };
await sandbox.commands.run(`
  cd /app || exit 2
  mkdir -p artifacts
  bunx --bun e2e explore 'タスクの追加・編集・完了・削除と、未完了・完了の絞り込みを確認し、不具合があれば報告して' --target web --max-steps 3 --timeout 300000 --output artifacts/report > artifacts/console.log 2>&1
  code=$?
  printf '%s' "$code" > artifacts/exit-code.txt
`, { user: 'root', envs, timeoutMs: 420000 });
console.log(await sandbox.files.read('/app/artifacts/console.log', { user: 'root' }));
const code = Number(await sandbox.files.read('/app/artifacts/exit-code.txt', { user: 'root' }));
console.log('e2eの終了コード:', code);
process.exitCode = code;
