import test from 'node:test';
import assert from 'node:assert/strict';
import { run, USAGE } from '../index.js';

test('run rejects unknown positional modes before networking (#3)', async () => {
  const originalWS = globalThis.WebSocket;
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.MEMECOINAPI_KEY;
  let requests = 0;
  let sockets = 0;
  process.env.MEMECOINAPI_KEY = 'c2a_test';
  globalThis.fetch = async () => {
    requests++;
    throw new Error('unexpected HTTP request');
  };
  try {
    for (const WebSocketImpl of [undefined, class {
      constructor() { sockets++; throw new Error('unexpected WebSocket connection'); }
    }]) {
      globalThis.WebSocket = WebSocketImpl;
      for (const mode of ['launch', 'unknown']) {
        await assert.rejects(run({ _: [mode] }), (error) =>
          error.message.includes(mode) && error.message.includes(USAGE));
      }
    }
    assert.equal(requests, 0);
    assert.equal(sockets, 0);
  } finally {
    globalThis.WebSocket = originalWS;
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.MEMECOINAPI_KEY;
    else process.env.MEMECOINAPI_KEY = originalKey;
  }
});
