import type { E2EConfig } from 'e2e';
import { web } from '@e2e-dev/web';
import { e2bBrowsers } from '@e2e-dev/e2b/web';
import { codex } from '@e2e-dev/acp';

export default {
  targets: [{
    name: 'e2b-web',
    engine: web({ browser: e2bBrowsers() }),
    app: { url: 'https://todomvc.com/examples/vue/dist/' },
  }],
  agents: { default: { executor: codex({ env: {
    OPENAI_API_KEY: '', CODEX_API_KEY: '',
  } }) } },
  workers: 1,
  reporters: ['list', 'markdown'],
} satisfies E2EConfig;
