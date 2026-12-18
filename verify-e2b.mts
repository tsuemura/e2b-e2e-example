import 'dotenv/config';
import { Sandbox } from 'e2b';
if (!process.env.E2B_API_KEY?.startsWith('e2b_')) {
  throw new Error('.envにE2B_API_KEY（e2b_で始まるキー）を設定してください');
}
const sandbox = await Sandbox.create({ timeoutMs: 120_000 });
try {
  console.log(`Sandbox: ${sandbox.sandboxId}`);
  const result = await sandbox.commands.run('echo "hello from e2b"');
  console.log(result.stdout.trim());
  if (result.exitCode !== 0) throw new Error('E2B verification failed');
} finally {
  await sandbox.kill();
  console.log('Sandbox terminated');
}
