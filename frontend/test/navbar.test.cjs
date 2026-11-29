const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

test('mobile menu trigger announces the sample cart while desktop actions remain available', async t => {
  const { createServer } = await import('vite');
  const server = await createServer({
    configFile: false,
    logLevel: 'silent',
    resolve: {
      alias: {
        '@': path.resolve('src'),
        'react-router-dom': path.resolve('node_modules/react-router/dist/development/index.mjs'),
      },
    },
    server: { middlewareMode: true },
    appType: 'custom',
  });
  const previousStorage = global.localStorage;
  global.localStorage = {
    getItem: key => key === 'anythingdoor-demo-cart'
      ? JSON.stringify([{ item: { id: 'item' }, quantity: 1 }])
      : null,
  };
  t.after(async () => {
    if (previousStorage === undefined) delete global.localStorage;
    else global.localStorage = previousStorage;
    await server.close();
  });

  const { MemoryRouter } = await server.ssrLoadModule('react-router-dom');
  const { AuthContext } = await server.ssrLoadModule('/src/context/auth.context.tsx');
  const { default: Navbar } = await server.ssrLoadModule('/src/components/layout/Navbar.tsx');
  const html = renderToStaticMarkup(
    React.createElement(MemoryRouter, null,
      React.createElement(AuthContext.Provider, { value: { user: null } }, React.createElement(Navbar)),
    ),
  );
  assert.match(html, /aria-label="Open navigation menu, 1 cart item"/);
  assert.match(html, /class="hidden sm:flex[^"]*"[^>]*>.*Sign In/);
});
