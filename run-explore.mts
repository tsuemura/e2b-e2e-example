import 'dotenv/config';
import { mkdir, writeFile } from 'node:fs/promises';
import { Sandbox } from 'e2b';

if (!process.env.E2B_API_KEY?.startsWith('e2b_')) {
  throw new Error('.envにE2B_API_KEYを設定してください');
}
const apiKey = process.env.AI_GATEWAY_API_KEY;
if (!apiKey) throw new Error('AI_GATEWAY_API_KEYを設定してください');
const goal = process.argv[2]
  ?? '本の検索を操作し、空入力、日本語入力、該当なしの表示に不具合がないか調べて';

const sandbox = await Sandbox.create('e2e-explore-demo', {
  timeoutMs: 15 * 60 * 1000,
});

try {
  // 目標をシェルのコードに埋め込まず、ファイルとして渡す。
  await sandbox.files.write('/app/goal.txt', goal, { user: 'root' });
  const result = await sandbox.commands.run(`
    cd /app || exit 2
    mkdir -p artifacts
    npx e2e explore "$(cat goal.txt)" \
      --target web --max-steps 3 --timeout 300000 \
      --output artifacts/report > artifacts/console.log 2>&1
    code=$?
    printf '%s' "$code" > artifacts/exit-code.txt
    tar -czf /app/result.tgz artifacts
  `, {
    user: 'root',
    timeoutMs: 7 * 60 * 1000,
    envs: {
      AI_GATEWAY_API_KEY: apiKey,
      E2E_MODEL: process.env.E2E_MODEL ?? 'openai/gpt-6-luna-fast',
      CI: '1',
    },
  });
  if (result.exitCode !== 0) throw new Error('結果のアーカイブに失敗しました');

  const directory = `artifacts/${Date.now()}`;
  await mkdir(directory, { recursive: true });
  const archive = await sandbox.files.read('/app/result.tgz', {
    format: 'bytes', user: 'root',
  });
  await writeFile(`${directory}/result.tgz`, archive);
  const code = Number(await sandbox.files.read('/app/artifacts/exit-code.txt', {
    user: 'root',
  }));
  console.log(`exploreの終了コード: ${code}`);
  console.log(`保存先: ${directory}/result.tgz`);
  process.exitCode = code;
} finally {
  // 成功・失敗にかかわらず、結果回収後に終了する。
  await sandbox.kill();
}
