/** @jest-environment node */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

test('activation removes the old runtime cache that could contain opaque failures', async () => {
  const handlers = {};
  const caches = {
    keys: jest.fn().mockResolvedValue(['travel-runtime-v1', 'travel-runtime-v2', 'travel-site-current', 'unrelated']),
    delete: jest.fn().mockResolvedValue(true),
  };
  const self = {
    PRECACHE_VERSION: 'current',
    addEventListener: (type, handler) => { handlers[type] = handler; },
    clients: { claim: jest.fn().mockResolvedValue() },
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../sw.js'), 'utf8'), {
    self, caches, importScripts: () => {},
  });
  let activation;
  handlers.activate({ waitUntil: (promise) => { activation = promise; } });
  await activation;
  expect(caches.delete).toHaveBeenCalledTimes(1);
  expect(caches.delete).toHaveBeenCalledWith('travel-runtime-v1');
  expect(self.clients.claim).toHaveBeenCalled();
});

test('a runtime cache write failure does not prevent returning the network response', async () => {
  const handlers = {};
  const response = { ok: true, clone: jest.fn().mockReturnValue('response copy') };
  const cache = {
    match: jest.fn().mockResolvedValue(undefined),
    put: jest.fn().mockRejectedValue(new Error('quota exceeded')),
  };
  const self = {
    PRECACHE_VERSION: 'current',
    location: { origin: 'https://travel.example' },
    addEventListener: (type, handler) => { handlers[type] = handler; },
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../sw.js'), 'utf8'), {
    self,
    caches: { open: jest.fn().mockResolvedValue(cache) },
    fetch: jest.fn().mockResolvedValue(response),
    URL,
    importScripts: () => {},
  });

  let fetchResponse;
  handlers.fetch({
    request: { method: 'GET', url: 'https://cdn.plot.ly/plotly.js' },
    respondWith: (promise) => { fetchResponse = promise; },
  });

  await expect(fetchResponse).resolves.toBe(response);
  expect(cache.put).toHaveBeenCalledWith(
    { method: 'GET', url: 'https://cdn.plot.ly/plotly.js' },
    'response copy',
  );
});
