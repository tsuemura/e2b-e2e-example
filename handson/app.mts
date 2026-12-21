import { sandbox } from './sandbox.mts';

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
