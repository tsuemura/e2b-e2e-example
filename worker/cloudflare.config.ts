import { bindings, defineConfig, triggers } from 'cf/config';
import * as entrypoint from './src/index.ts' with { type: 'cf-worker' };

export default defineConfig({
  worker: {
    name: 'e2e-slack',
    compatibilityDate: '2026-12-18',
    entrypoint,
    env: {
      JOBS: bindings.queue({ name: 'e2e-explore-jobs' }),
      RESULTS: bindings.r2({ name: 'e2e-explore-results' }),
      E2B_API_KEY: bindings.secret(),
      AI_GATEWAY_API_KEY: bindings.secret(),
      SLACK_SIGNING_SECRET: bindings.secret(),
      ALLOWED_TEAM: bindings.text('Txxxxxxxx'),
      ALLOWED_USER: bindings.text('Uxxxxxxxx'),
      E2E_MODEL: bindings.text('openai/gpt-6-luna-fast'),
    },
    triggers: [triggers.queue({
      name: 'e2e-explore-jobs',
      maxBatchSize: 1,
      maxConcurrency: 1,
      maxRetries: 0,
    })],
  },
});
