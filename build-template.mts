import 'dotenv/config';
import { Template, defaultBuildLogger } from 'e2b';

const template = Template()
  .fromImage('node:24-bookworm')
  .setUser('root')
  .runCmd('mkdir -p /app')
  .copy('./demo/package.json', '/app/package.json')
  .copy('./demo/package-lock.json', '/app/package-lock.json')
  .copy('./demo/index.html', '/app/index.html')
  .copy('./demo/e2e.config.ts', '/app/e2e.config.ts')
  .runCmd('cd /app && npm ci')
  .runCmd('cd /app && npx e2e-web install --with-deps chromium')
  .runCmd('cd /app && npm run build');

await Template.build(template, 'e2e-explore-demo', {
  cpuCount: 2,
  memoryMB: 4096,
  onBuildLogs: defaultBuildLogger(),
});
