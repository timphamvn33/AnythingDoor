const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const jwt = exp =>
  `${Buffer.from('{}').toString('base64url')}.${Buffer.from(JSON.stringify({ exp })).toString('base64url')}.signature`;

test('session refresh coordinates requests and preserves the current session', { timeout: 10000 }, async t => {
  const { createServer } = await import('vite');
  const server = await createServer({
    configFile: false,
    resolve: { alias: { '@': path.resolve('src') } },
    logLevel: 'silent',
    server: { middlewareMode: true },
    appType: 'custom',
  });
  const previousWindow = global.window;
  const previousStorage = global.localStorage;
  global.window = new EventTarget();
  const storage = new Map();
  global.localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: key => storage.delete(key),
  };
  t.after(async () => {
    global.window = previousWindow;
    global.localStorage = previousStorage;
    await server.close();
  });

  const { default: api } = await server.ssrLoadModule('/src/api/axios.ts');
  const auth = await server.ssrLoadModule('/src/services/auth.service.ts');
  const tokens = await server.ssrLoadModule('/src/utils/token.ts');
  const { startSessionRefresh } = await server.ssrLoadModule('/src/services/auto-logout.ts');
  const oldToken = jwt(Math.floor(Date.now() / 1000) - 10);
  const newToken = jwt(Math.floor(Date.now() / 1000) + 3600);

  await t.test('concurrent refreshes share one request and notify listeners', async () => {
    tokens.saveTokens(oldToken, 'refresh-old');
    let calls = 0;
    let release;
    const response = new Promise(resolve => { release = resolve; });
    api.defaults.adapter = async config => {
      calls++;
      await response;
      return { data: { accessToken: newToken, refreshToken: 'refresh-new', user: { id: 'user' } }, status: 200, statusText: 'OK', headers: {}, config };
    };
    let changes = 0;
    const listener = () => { changes++; };
    window.addEventListener(tokens.TOKENS_CHANGED_EVENT, listener);
    const first = auth.refreshToken();
    const second = auth.refreshToken();
    release();
    await Promise.all([first, second]);
    window.removeEventListener(tokens.TOKENS_CHANGED_EVENT, listener);
    assert.equal(calls, 1);
    assert.equal(tokens.getAccessToken(), newToken);
    assert.equal(changes, 1);
  });

  await t.test('a refresh response cannot restore a session after logout', async () => {
    tokens.saveTokens(oldToken, 'refresh-old');
    let release;
    const response = new Promise(resolve => { release = resolve; });
    api.defaults.adapter = async config => {
      await response;
      return { data: { accessToken: newToken, refreshToken: 'refresh-new', user: { id: 'user' } }, status: 200, statusText: 'OK', headers: {}, config };
    };
    const pending = auth.refreshToken();
    tokens.clearTokens();
    release();
    await assert.rejects(pending, /Session changed/);
    assert.equal(tokens.getAccessToken(), null);
    assert.equal(localStorage.getItem('user'), null);
  });

  await t.test('an expired access token is refreshed without logging out', async () => {
    tokens.saveTokens(oldToken, 'refresh-old');
    api.defaults.adapter = async config => ({
      data: { accessToken: newToken, refreshToken: 'refresh-new', user: { id: 'user' } },
      status: 200, statusText: 'OK', headers: {}, config,
    });
    const refreshed = new Promise(resolve => {
      window.addEventListener(tokens.TOKENS_CHANGED_EVENT, resolve, { once: true });
    });
    const stop = startSessionRefresh();
    try {
      await refreshed;
      assert.equal(tokens.getAccessToken(), newToken);
      assert.equal(tokens.getRefreshToken(), 'refresh-new');
    } finally {
      stop();
    }
  });

  await t.test('concurrent unauthorized requests share the refresh and retry with the new token', async () => {
    tokens.saveTokens(oldToken, 'refresh-old');
    let refreshCalls = 0;
    let retried = 0;
    api.defaults.adapter = async config => {
      if (config.url === '/auth/refresh-token') {
        refreshCalls++;
        await new Promise(resolve => setTimeout(resolve, 10));
        return { data: { accessToken: newToken, refreshToken: 'refresh-new', user: { id: 'user' } }, status: 200, statusText: 'OK', headers: {}, config };
      }
      if (config.headers.Authorization === `Bearer ${oldToken}`) {
        throw { isAxiosError: true, response: { status: 401 }, config };
      }
      assert.equal(config.headers.Authorization, `Bearer ${newToken}`);
      retried++;
      return { data: 'ok', status: 200, statusText: 'OK', headers: {}, config };
    };
    await Promise.all([api.get('/protected-one'), api.get('/protected-two')]);
    assert.equal(refreshCalls, 1);
    assert.equal(retried, 2);
  });

  await t.test('a temporary refresh failure does not clear the session', async () => {
    tokens.saveTokens(oldToken, 'refresh-old');
    api.defaults.adapter = async config => {
      if (config.url === '/auth/refresh-token') throw new Error('Network unavailable');
      throw { isAxiosError: true, response: { status: 401 }, config };
    };
    await assert.rejects(api.get('/protected'), /Network unavailable/);
    assert.equal(tokens.getAccessToken(), oldToken);
    assert.equal(tokens.getRefreshToken(), 'refresh-old');
  });

  await t.test('a late unauthorized response reuses an already refreshed token', async () => {
    tokens.saveTokens(oldToken, 'refresh-old');
    let release;
    let started;
    const requestStarted = new Promise(resolve => { started = resolve; });
    const response = new Promise(resolve => { release = resolve; });
    let refreshCalls = 0;
    api.defaults.adapter = async config => {
      if (config.url === '/auth/refresh-token') refreshCalls++;
      if (config.headers.Authorization === `Bearer ${oldToken}`) {
        started();
        await response;
        throw { isAxiosError: true, response: { status: 401 }, config };
      }
      assert.equal(config.headers.Authorization, `Bearer ${newToken}`);
      return { data: 'ok', status: 200, statusText: 'OK', headers: {}, config };
    };
    const request = api.get('/protected');
    await requestStarted;
    tokens.saveTokens(newToken, 'refresh-new');
    release();
    await request;
    assert.equal(refreshCalls, 0);
  });
});
