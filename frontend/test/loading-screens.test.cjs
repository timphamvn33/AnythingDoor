const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

test('authenticated pages show loading cards before their initial requests complete', async t => {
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
  global.localStorage = { getItem: () => null };
  t.after(async () => {
    if (previousStorage === undefined) delete global.localStorage;
    else global.localStorage = previousStorage;
    await server.close();
  });

  const { MemoryRouter } = await server.ssrLoadModule('react-router-dom');
  const { AuthContext } = await server.ssrLoadModule('/src/context/auth.context.tsx');
  const { OwnerOrdersProvider } = await server.ssrLoadModule('/src/context/owner-orders.context.tsx');
  const user = { id: 'owner', role: ['restaurant_owner'] };
  const render = Page => renderToStaticMarkup(
    React.createElement(MemoryRouter, null,
      React.createElement(AuthContext.Provider, { value: { user } },
        React.createElement(OwnerOrdersProvider, null, React.createElement(Page)),
      ),
    ),
  );
  for (const [file, label] of [
    ['Cart', 'Loading your cart and orders'],
    ['OwnerOrders', 'Loading orders'],
    ['Stores', 'Loading your stores'],
    ['Store', 'Loading store and menu'],
  ]) {
    const { default: Page } = await server.ssrLoadModule(`/src/pages/${file}.tsx`);
    const html = render(Page);
    assert.match(html, new RegExp(`role="status" aria-label="${label}"`), file);
    if (file === 'OwnerOrders') assert.doesNotMatch(html, /No open orders right now/);
  }

  global.localStorage.getItem = key => key === 'anythingdoor-demo-cart'
    ? JSON.stringify([{ item: { id: 'sample', name: 'Sample soup', price: 5 }, quantity: 1 }])
    : null;
  const { default: Cart } = await server.ssrLoadModule('/src/pages/Cart.tsx');
  const sampleCart = render(Cart);
  assert.match(sampleCart, /Sample soup/);
  assert.match(sampleCart, /role="status" aria-label="Loading your orders"/);
});
