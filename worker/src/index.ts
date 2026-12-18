import { Sandbox } from 'e2b';

type Job = { id: string; goal: string; responseUrl: string };
interface Env {
  JOBS: Queue<Job>;
  RESULTS: R2Bucket;
  E2B_API_KEY: string;
  AI_GATEWAY_API_KEY: string;
  SLACK_SIGNING_SECRET: string;
  ALLOWED_TEAM: string;
  ALLOWED_USER: string;
  E2E_MODEL: string;
}

async function verified(request: Request, body: string, secret: string) {
  const timestamp = request.headers.get('x-slack-request-timestamp') ?? '';
  const signature = request.headers.get('x-slack-signature') ?? '';
  if (!/^\d+$/.test(timestamp)
    || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  if (!/^v0=[0-9a-f]{64}$/.test(signature)) return false;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const bytes = Uint8Array.from(signature.slice(3).match(/../g)!,
    hex => parseInt(hex, 16));
  return crypto.subtle.verify('HMAC', key, bytes,
    encoder.encode(`v0:${timestamp}:${body}`));
}

async function notify(url: string, text: string) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      response_type: 'ephemeral',
      replace_original: false,
      text: 'e2e探索結果',
      blocks: [{ type: 'section', text: {
        type: 'plain_text', text: text.slice(0, 2900),
      } }],
    }),
  });
  if (!response.ok) throw new Error('Slackへの結果通知に失敗しました');
}

async function explore(job: Job, env: Env) {
  const sandbox = await Sandbox.create('e2e-explore-demo', {
    apiKey: env.E2B_API_KEY,
    timeoutMs: 15 * 60 * 1000,
  });
  try {
    await sandbox.files.write('/app/goal.txt', job.goal, { user: 'root' });
    await sandbox.commands.run(`
      cd /app || exit 2
      mkdir -p artifacts
      npx e2e explore "$(cat goal.txt)" \
        --target web --max-steps 3 --timeout 300000 \
        --output artifacts/report > artifacts/console.log 2>&1
      code=$?
      printf '%s' "$code" > artifacts/exit-code.txt
      tar -czf /app/result.tgz artifacts
    `, {
      user: 'root', timeoutMs: 7 * 60 * 1000,
      envs: {
        AI_GATEWAY_API_KEY: env.AI_GATEWAY_API_KEY,
        E2E_MODEL: env.E2E_MODEL,
        CI: '1',
      },
    });
    const archive = await sandbox.files.read('/app/result.tgz', {
      format: 'bytes', user: 'root',
    });
    const key = `${job.id}/result.tgz`;
    await env.RESULTS.put(key, archive);
    const code = await sandbox.files.read('/app/artifacts/exit-code.txt', {
      user: 'root',
    });
    let summary = 'レポートがありません。保存したconsole.logを確認してください。';
    try {
      summary = await sandbox.files.read('/app/artifacts/report/summary.md', {
        user: 'root',
      });
    } catch { /* 起動失敗ではレポートが生成されない場合がある */ }
    await notify(job.responseUrl,
      `ジョブ: ${job.id}\n終了コード: ${code}\nR2保存先: ${key}\n\n${summary}`);
  } finally {
    await sandbox.kill();
  }
}

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);
    if (request.method !== 'POST' || url.pathname !== '/slack/commands') {
      return new Response('Not found', { status: 404 });
    }
    const body = await request.text();
    if (!await verified(request, body, env.SLACK_SIGNING_SECRET)) {
      return new Response('Unauthorized', { status: 401 });
    }
    const form = new URLSearchParams(body);
    if (form.get('team_id') !== env.ALLOWED_TEAM
      || form.get('user_id') !== env.ALLOWED_USER
      || form.get('command') !== '/e2e') {
      return new Response('Forbidden', { status: 403 });
    }
    const goal = form.get('text')?.trim() ?? '';
    if (!goal || goal.length > 2000) {
      return Response.json({ response_type: 'ephemeral',
        text: '探索する目標を1〜2000文字で指定してください。' });
    }
    const responseUrl = form.get('response_url');
    if (!responseUrl) return new Response('Missing response_url', { status: 400 });
    const id = crypto.randomUUID();
    await env.JOBS.send({ id, goal, responseUrl });
    return Response.json({ response_type: 'ephemeral',
      text: `探索を受け付けました。ジョブ: ${id}` });
  },
  async queue(batch: MessageBatch<Job>, env: Env) {
    for (const message of batch.messages) {
      try {
        await explore(message.body, env);
      } catch {
        await notify(message.body.responseUrl,
          `ジョブ ${message.body.id} の処理に失敗しました。E2BとWorkerのログを確認してください。`);
      }
      message.ack();
    }
  },
} satisfies ExportedHandler<Env, Job>;
