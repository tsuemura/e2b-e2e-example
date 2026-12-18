import type { E2EConfig } from 'e2e';
import { web } from '@e2e-dev/web';
import { gateway } from 'ai';

export default {
  targets: [{
    name: 'web',
    engine: web(),
    app: {
      url: 'http://127.0.0.1:4173',
      command: {
        executable: 'npm',
        args: ['run', 'preview'],
        reuseExisting: false,
      },
    },
  }],
  agents: {
    default: {
      model: gateway(process.env.E2E_MODEL ?? 'openai/gpt-6-luna-fast'),
    },
  },
  workers: 1,
  reporters: ['list', 'markdown'],
} satisfies E2EConfig;
