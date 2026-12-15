import assert from 'node:assert/strict';
import test from 'node:test';
import { build, createLogger } from 'vite';

test('production build completes without Vite or Rollup warnings', async () => {
  const logger = createLogger('warn');
  await build({ customLogger: logger, build: { write: false } });
  assert.equal(logger.hasWarned, false, 'Check the build warnings above');
});
