import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { run, USAGE } from '../index.js';
import { parse } from '../lib/args.js';

const requests = [];
const originalFetch = globalThis.fetch;
const originalApiKey = process.env.MEMECOINAPI_KEY;
process.env.MEMECOINAPI_KEY = 'c2a_test';
globalThis.fetch = async (url, init = {}) => {
  requests.push({ url: String(url), init });
  return new Response(JSON.stringify({ data: { events: [] } }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
};
after(() => {
  globalThis.fetch = originalFetch;
  if (originalApiKey === undefined) delete process.env.MEMECOINAPI_KEY;
  else process.env.MEMECOINAPI_KEY = originalApiKey;
});

test('recent mode rejects invalid limits before making a request', async () => {
  for (const limit of ['0', '-1', '301', '1.5', 'abc', 'Infinity', 'NaN']) {
    requests.length = 0;
    await assert.rejects(
      run(parse(['recent', '--limit', limit])),
      (error) => error.message === USAGE,
      'limit ' + JSON.stringify(limit) + ' should throw the usage message',
    );
    assert.equal(requests.length, 0, 'limit ' + JSON.stringify(limit) + ' should not call the API');
  }

  requests.length = 0;
  await assert.rejects(
    run(parse(['recent', '--limit'])),
    (error) => error.message === USAGE,
    'a --limit flag without a value should throw the usage message',
  );
  assert.equal(requests.length, 0, 'a missing limit value should not call the API');
});

test('recent mode defaults to 20 when the limit is omitted', async () => {
  requests.length = 0;
  await run(parse(['recent']));
  assert.equal(requests.length, 1);
  assert.equal(new URL(requests[0].url).searchParams.get('limit'), '20');
});

test('recent mode passes valid limits through to the API', async () => {
  for (const limit of ['1', '5', '300']) {
    requests.length = 0;
    await run(parse(['recent', '--limit', limit]));
    assert.equal(requests.length, 1);
    assert.equal(new URL(requests[0].url).searchParams.get('limit'), limit);
  }
});
