const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

test('home introduces customers, owners and drivers after the existing search form', async t => {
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
  const { default: Home } = await server.ssrLoadModule('/src/pages/Home.tsx');
  const html = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(
        AuthContext.Provider,
        { value: { user: null } },
        React.createElement(Home),
      ),
    ),
  );
  const start = html.indexOf('Get Started');
  const customers = html.indexOf('Find your next favorite meal');
  const owners = html.indexOf('Ready to build your dream store?');
  const drivers = html.indexOf('Ready to deliver with us?');
  assert.ok(start >= 0 && start < customers && customers < owners && owners < drivers);
  assert.match(html, /id="home-location"/);
  assert.match(html, /Place and manage orders with live order events/);
  assert.match(html, /Create and manage restaurants and menus/);
  assert.match(html, /Manage employee records, schedules, shifts, and leave requests/);
  assert.match(html, /Contact the admin to get an invitation/);
  assert.match(html, /href="#get-started"/);
});
