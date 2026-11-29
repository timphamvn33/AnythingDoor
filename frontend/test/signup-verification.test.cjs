const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

test('signup requests verification without creating a session', async t => {
  const { createServer } = await import('vite');
  const server = await createServer({
    configFile: false,
    resolve: { alias: { '@': path.resolve('src') } },
    logLevel: 'silent',
    server: { middlewareMode: true },
    appType: 'custom',
  });
  const previousStorage = global.localStorage;
  const storage = new Map();
  global.localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: key => storage.delete(key),
  };
  t.after(async () => {
    global.localStorage = previousStorage;
    await server.close();
  });
  const { default: api } = await server.ssrLoadModule('/src/api/axios.ts');
  const auth = await server.ssrLoadModule('/src/services/auth.service.ts');
  const requests = [];
  api.defaults.adapter = async config => {
    requests.push({ url: config.url, data: JSON.parse(config.data) });
    return { data: { message: 'Success' }, status: 200, statusText: 'OK', headers: {}, config };
  };
  const details = { email: 'test@example.com', name: 'Test', password: 'password', phone: '1234567890', role: ['buyer'] };
  assert.equal(await auth.signup(details), 'Success');
  assert.equal(storage.size, 0);
  assert.equal(await auth.verifyEmail('token', 'password'), 'Success');
  assert.equal(storage.size, 0);
  assert.deepEqual(requests, [
    { url: '/auth/signup', data: details },
    { url: '/auth/verify-email', data: { token: 'token', password: 'password' } },
  ]);
});
