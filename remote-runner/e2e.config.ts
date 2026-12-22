import type { E2EConfig } from 'e2e';
import { web } from '@e2e-dev/web';
import { codex } from '@e2e-dev/acp';

export default {
  targets: [{ name: 'web', engine: web(), app: { url: 'https://todomvc.com/examples/vue/dist/' } }],
  agents: { default: { executor: codex({ env: {
    CODEX_HOME: '/root/.codex', OPENAI_API_KEY: '', CODEX_API_KEY: '', AI_GATEWAY_API_KEY: '',
  } }) } },
  workers: 1,
  reporters: ['list', 'markdown'],
} satisfies E2EConfig;
