import { Template, defaultBuildLogger } from 'e2b';

const template = Template()
  .fromImage('node:24-bookworm')
  .setUser('root')
  .runCmd('npm install -g bun@1.4.5 --no-audit --no-fund')
  .runCmd('mkdir -p /app')
  .copy('./demo/package.json', '/app/package.json')
  .copy('./demo/bun.lock', '/app/bun.lock')
  .copy('./demo/index.html', '/app/index.html')
  .copy('./demo/e2e.config.ts', '/app/e2e.config.ts')
  .runCmd('cd /app && bun install --frozen-lockfile')
  .runCmd('cd /app && bunx --bun e2e-web install --with-deps chromium')
  .runCmd('cd /app && bun --bun run build');

await Template.build(template, 'e2e-explore-bun', {
  cpuCount: 2,
  memoryMB: 4096,
  onBuildLogs: defaultBuildLogger(),
});
