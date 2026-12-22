import { Template, defaultBuildLogger } from 'e2b';

const template = Template()
  .fromImage('oven/bun:1.4.5-debian')
  .setUser('root')
  .runCmd('mkdir -p /app && cd /app && bun init -y')
  .runCmd('cd /app && bun add --dev --exact e2e@0.26.1 @e2e-dev/web@0.17.2 @e2e-dev/acp@0.1.5 @agentclientprotocol/codex-acp@2.16.1 @openai/codex@0.179.0')
  .runCmd('cd /app && bunx --bun e2e-web install --with-deps chromium');

await Template.build(template, 'e2e-runner-bun', {
  cpuCount: 2,
  memoryMB: 4096,
  onBuildLogs: defaultBuildLogger(),
});
