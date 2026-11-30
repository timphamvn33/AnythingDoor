const test = require('node:test');
const assert = require('node:assert/strict');
const { EmployeeService } = require('../dist/employees/employee.service.js');

function makeService(overrides = {}) {
  const calls = { accounts: [] };
  const employee = { id: 'e1', isActive: true };
  const prisma = {
    restaurant: { findFirst: async ({ where }) => (where.ownerId === 'owner' ? { id: 's1' } : null) },
    employee: {
      findFirst: async ({ where }) => (where.restaurant.ownerId === 'owner' ? employee : null),
      findUnique: async () => ({
        ...employee,
        leaveRequests: [{ id: 'l', status: 'pending', type: 'pto', startsAt: new Date(), endsAt: new Date() }],
        shifts: [],
        payrollAccounts: [{ provider: 'bank', lastFour: '6789', providerAccountId: '123456789' }],
      }),
      create: async input => { calls.created = input; return { id: 'e1' }; },
      update: async input => { calls.updated = input; return {}; },
    },
    payrollAccount: {
      findFirst: async () => null,
      updateMany: async () => ({}),
      create: async input => { calls.accounts.push(input); return {}; },
    },
    workShift: { findFirst: async () => null },
    $transaction: async fn => fn(prisma),
    ...overrides,
  };
  return { service: new EmployeeService(prisma), calls };
}

const valid = { name: ' Ann ', email: 'ANN@x.com', birthday: '1995-04-02', bankAccount: '123456789' };

test('creating an employee validates input and masks the bank account', async () => {
  const { service, calls } = makeService();
  const result = await service.create('s1', 'owner', { ...valid, shiftDays: ['monday'] });
  assert.equal(calls.created.data.name, 'Ann');
  assert.equal(calls.created.data.email, 'ann@x.com');
  assert.equal(calls.created.data.position, 'waiter');
  assert.equal(calls.accounts[0].data.lastFour, '6789');
  assert.deepEqual(result.bankAccount, { provider: 'bank', lastFour: '6789' });
  assert.equal(result.leaveRequested, true);
  assert.equal(result.leaves.length, 1);
  assert.equal(JSON.stringify(result).includes('123456789'), false);
  await assert.rejects(service.create('s1', 'owner', { ...valid, email: 'bad' }), /email/);
  await assert.rejects(service.create('s1', 'owner', { ...valid, bankAccount: '12' }), /Bank account/);
  await assert.rejects(service.create('s1', 'owner', { ...valid, shiftDays: ['funday'] }), /shift days/);
});

test('other owners cannot access a store or employee', async () => {
  const { service } = makeService();
  await assert.rejects(service.list('s1', 'intruder'), /Store not found/);
  await assert.rejects(service.clockIn('e1', 'intruder'), /Employee not found/);
});

test('not working requires a reason and working clears it', async () => {
  const { service, calls } = makeService();
  await assert.rejects(service.setStatus('e1', 'owner', { isWorking: false }), /reason/);
  await service.setStatus('e1', 'owner', { isWorking: false, offReason: 'sick_leave' });
  assert.equal(calls.updated.data.offReason, 'sick_leave');
  await service.setStatus('e1', 'owner', { isWorking: true, offReason: 'sick_leave' });
  assert.equal(calls.updated.data.offReason, null);
});

test('a user whose email matches an employee gets employee access and is linked', async () => {
  const linked = [];
  const row = { id: 'e1', restaurantId: 's1', userId: null, email: 'Ann@X.com', leaveRequests: [], shifts: [], payrollAccounts: [], restaurant: { name: 'Cafe' } };
  const { service } = makeService({
    user: { findUnique: async ({ where }) => (where.id === 'u1' ? { id: 'u1', email: 'ann@x.com' } : null) },
    employee: {
      findMany: async ({ where }) => (where.OR.some(c => c.email?.equals === 'ann@x.com') ? [row] : []),
      update: async input => { linked.push(input.data.userId); return {}; },
    },
  });
  const mine = await service.myWork('u1');
  assert.equal(mine.length, 1);
  assert.equal(mine[0].storeName, 'Cafe');
  assert.deepEqual(linked, ['u1']);
  await assert.rejects(service.myOrders('other-store', 'u1'), /Store not found/);
  await assert.rejects(service.myWork('missing'), /User not found/);
});

test('admin employee listings include management fields but exclude personal and pay information', async () => {
  let query;
  const { service } = makeService({
    employee: {
      findMany: async input => {
        query = input;
        return [
        {
          id: 'e1',
          restaurantId: 's1',
          name: 'Ann',
          email: 'ann@example.com',
          position: 'waiter',
          shiftDays: ['monday'],
          shiftStart: '09:00',
          shiftEnd: '17:00',
          isActive: true,
          createdAt: new Date('2026-01-01T00:00:00Z'),
          restaurant: { name: 'Cafe' },
          birthday: new Date('1995-01-01T00:00:00Z'),
          payRate: 99,
          bankAccount: '123456789',
        },
        ];
      },
    },
  });

  const [employee] = await service.listAllForAdmin();
  assert.equal(query.select.birthday, undefined);
  assert.equal(query.select.payRate, undefined);
  assert.equal(query.select.payrollAccounts, undefined);
  assert.deepEqual(
    Object.keys(employee).sort(),
    [
      'createdAt',
      'email',
      'id',
      'isActive',
      'name',
      'position',
      'restaurantId',
      'shiftDays',
      'shiftEnd',
      'shiftStart',
      'storeName',
    ].sort(),
  );
  assert.equal(JSON.stringify(employee).includes('123456789'), false);
  assert.equal(JSON.stringify(employee).includes('payRate'), false);
  assert.equal(JSON.stringify(employee).includes('birthday'), false);
});

test('admin employee updates reject private pay and personal fields', async () => {
  const { service } = makeService({
    employee: { findFirst: async () => ({ id: 'e1' }) },
  });
  await assert.rejects(
    service.updateForAdmin('e1', { payRate: 42 }),
    /cannot include private pay or personal information/,
  );
});
