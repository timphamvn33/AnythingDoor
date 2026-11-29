const test = require('node:test');
const assert = require('node:assert/strict');
const { RestaurantOrdersService } = require('../dist/restaurant-orders/restaurant-orders.service.js');
const { OrderEventsService } = require('../dist/restaurant-orders/order-events.service.js');
const { OrderEventsGateway } = require('../dist/restaurant-orders/order-events.gateway.js');

function setup(order) {
  const events = new OrderEventsService();
  const published = [];
  events.events$.subscribe(e => published.push(e));
  const prisma = {
    restaurant: { findUnique: async () => ({ id: 'r1', ownerId: 'owner' }) },
    order: {
      findFirst: async () => order,
      updateMany: async ({ where, data }) => {
        if (where.status !== order.status) return { count: 0 };
        order.status = data.status;
        return { count: 1 };
      },
      delete: async () => order,
    },
    orderStatusHistory: { create: async () => ({}) },
  };
  return { service: new RestaurantOrdersService(prisma, events), published };
}

const base = () => ({ id: 'o1', userId: 'buyer', restaurantId: 'r1', status: 'pending' });

test('owner accepts a pending order and both sides are notified via event', async () => {
  const { service, published } = setup(base());
  const result = await service.changeStatus('r1', 'o1', 'owner', 'owner', 'accepted');
  assert.equal(result.status, 'accepted');
  assert.equal(published[0].type, 'order.status_changed');
  assert.equal(published[0].userId, 'buyer');
  assert.equal(published[0].restaurantId, 'r1');
});

test('invalid transitions and wrong actors are rejected', async () => {
  const { service } = setup(base());
  await assert.rejects(() => service.changeStatus('r1', 'o1', 'owner', 'owner', 'ready'), /Cannot move/);
  await assert.rejects(() => service.changeStatus('r1', 'o1', 'stranger', 'owner', 'accepted'), /owner/);
  await assert.rejects(() => service.changeStatus('r1', 'o1', 'other', 'buyer', 'cancelled'), /Not your order/);
});

test('active orders cannot be deleted, received orders can', async () => {
  const order = { ...base(), status: 'preparing' };
  const { service, published } = setup(order);
  await assert.rejects(() => service.deleteOrder('r1', 'o1', 'buyer'), /cannot be deleted/);
  order.status = 'done';
  await service.deleteOrder('r1', 'o1', 'buyer');
  assert.equal(published[0].type, 'order.deleted');
});

test('socket readiness is emitted only after authentication and room joins', async () => {
  const calls = [];
  const gateway = new OrderEventsGateway(
    {},
    { verifyAsync: async () => ({ sub: 'buyer' }) },
    { get: () => 'secret' },
    { restaurant: { findMany: async () => [{ id: 'r1' }] } },
  );
  const client = {
    handshake: { auth: { token: 'token' }, headers: {} },
    join: async room => { calls.push(['join', room]); },
    emit: event => { calls.push(['emit', event]); },
    disconnect: () => { calls.push(['disconnect']); },
  };
  await gateway.handleConnection(client);
  assert.deepEqual(calls, [
    ['join', 'user:buyer'],
    ['join', ['restaurant:r1']],
    ['emit', 'orders.ready'],
  ]);

  calls.length = 0;
  gateway.jwt.verifyAsync = async () => { throw new Error('jwt expired'); };
  await gateway.handleConnection(client);
  assert.deepEqual(calls, [['disconnect']]);
});
