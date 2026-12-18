import { Template, defaultBuildLogger } from 'e2b';

const template = Template()
  .fromImage('oven/bun:1.4.5-debian')
  .setUser('root')
  .runCmd('if command -v node; then echo Node.js-unexpected; exit 1; fi; bun --version')
  .runCmd('mkdir -p /app')
  .copy('./demo/package.json', '/app/package.json')
  .copy('./demo/bun.lock', '/app/bun.lock')
  .copy('./demo/index.html', '/app/index.html')
  .copy('./demo/e2e.config.ts', '/app/e2e.config.ts')
  .runCmd('cd /app && bun install --frozen-lockfile')
  .runCmd('cd /app && bunx --bun e2e-web install --with-deps chromium')
  .runCmd('cd /app && bun --bun run build')
  .runCmd('if command -v node; then echo Node.js-unexpected; exit 1; fi');

await Template.build(template, 'e2e-explore-bun-only', {
  cpuCount: 2,
  memoryMB: 4096,
  onBuildLogs: defaultBuildLogger(),
});
