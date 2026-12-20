import { Template, defaultBuildLogger } from 'e2b';

const template = Template()
  .fromImage('oven/bun:1.4.5-debian')
  .setUser('root')
  .runCmd('mkdir -p /app')
  .copy('./todomvc/examples/vue', '/app')
  .runCmd('cd /app && bun install')
  .runCmd('cd /app && bun add --dev --exact e2e@0.26.1 @e2e-dev/web@0.17.2')
  .runCmd('cd /app && bunx --bun e2e-web install --with-deps chromium')
  .runCmd('cd /app && bun --bun run build');

await Template.build(template, 'e2e-todomvc-bun', {
  cpuCount: 2,
  memoryMB: 4096,
  onBuildLogs: defaultBuildLogger(),
});
