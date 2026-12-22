import type { StepExecutor } from 'e2e';
import config from './e2e.config.js';

function withScreenshots(executor: StepExecutor): StepExecutor {
  return {
    ...executor,
    cache: 'off',
    async runStep(context) {
      const verdict = await executor.runStep(context);
      const { pixels } = await context.observe({ pixels: true });
      if (!pixels) throw new Error('Screenshot capture returned no pixels');
      await context.attachScreenshot(pixels, 'after-step');
      return verdict;
    },
    ...(executor.extend ? {
      extend: extension => withScreenshots(executor.extend!(extension)),
    } : {}),
  };
}

export default {
  ...config,
  agents: { default: { executor: withScreenshots(config.agents.default.executor) } },
  trace: 'on',
} satisfies import('e2e').E2EConfig;
