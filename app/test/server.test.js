const test = require('node:test');
const assert = require('node:assert');
const server = require('../server');

test('healthz returns 200', async () => {
  await new Promise((resolve) => server.listen(0, resolve));
  const res = await fetch(`http://127.0.0.1:${server.address().port}/healthz`);
  assert.strictEqual(res.status, 200);
  server.close();
});