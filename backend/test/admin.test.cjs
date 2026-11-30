const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');
const { AdminController } = require('../dist/admin/admin.controller.js');
const { Role } = require('../../db/generated/prisma');

test('admin account creation returns one-time passwords and stores only their hashes', async () => {
  const saved = [];
  const prisma = {
    $transaction: async callback =>
      callback({
        user: {
          findMany: async () => [],
          create: async ({ data }) => {
            saved.push(data);
            return { id: `u${saved.length}`, email: data.email, role: data.role };
          },
        },
      }),
  };
  const controller = new AdminController(prisma);

  const result = await controller.createAccounts({
    accounts: [{ email: ' Owner@Example.com ', role: Role.restaurant_owner }],
  });

  assert.equal(result.accounts.length, 1);
  assert.equal(result.accounts[0].email, 'owner@example.com');
  assert.equal(result.accounts[0].role[0], Role.restaurant_owner);
  assert.ok(result.accounts[0].temporaryPassword);
  assert.notEqual(saved[0].password, result.accounts[0].temporaryPassword);
  assert.equal(await bcrypt.compare(result.accounts[0].temporaryPassword, saved[0].password), true);
});

test('admin account creation rejects duplicate emails and disallowed roles', async () => {
  const controller = new AdminController({});
  await assert.rejects(
    controller.createAccounts({
      accounts: [
        { email: 'same@example.com', role: Role.driver },
        { email: 'SAME@example.com', role: Role.restaurant_owner },
      ],
    }),
    /different email/,
  );
  await assert.rejects(
    controller.createAccounts({ accounts: [{ email: 'admin@example.com', role: Role.admin }] }),
    /roles must be driver or restaurant owner/,
  );
  await assert.rejects(controller.createAccounts({ accounts: [null] }), /valid email/);
});
