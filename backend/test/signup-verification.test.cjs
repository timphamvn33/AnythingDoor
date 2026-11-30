const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const bcrypt = require('bcrypt');
const { AuthService } = require('../dist/auth/use-cases/services/auth.service.js');
const { UserService } = require('../dist/user/user.service.js');

const signup = {
  name: 'Test User',
  email: 'Test@example.com',
  password: 'password123',
  phone: '1234567890',
  role: ['buyer'],
};

function setup() {
  const state = { pending: null, users: [], links: [] };
  const prisma = {
    user: {
      findFirst: async ({ where }) => state.users.find(user =>
        user.email.toLowerCase() === where.email.equals.toLowerCase(),
      ) || null,
      create: async ({ data }) => {
        state.users.push(data);
        return data;
      },
    },
    pendingSignup: {
      upsert: async ({ create }) => { state.pending = create; },
      findUnique: async ({ where }) =>
        state.pending?.tokenHash === where.tokenHash ? state.pending : null,
      deleteMany: async ({ where }) => {
        if (state.pending?.tokenHash !== where.tokenHash || state.pending.expiresAt <= where.expiresAt.gt) {
          return { count: 0 };
        }
        state.pending = null;
        return { count: 1 };
      },
    },
  };
  prisma.$transaction = async callback => callback(prisma);
  const mail = {
    sendSignupVerificationEmail: async (email, link) => state.links.push({ email, link }),
  };
  const service = new AuthService({}, {}, prisma, mail);
  const token = () => new URL(state.links.at(-1).link).searchParams.get('token');
  return { service, state, mail, token };
}

test('signup sends a five-minute link without creating an account; verification creates it once', async () => {
  const { service, state, token } = setup();
  const before = Date.now();
  await service.signup(signup);
  const after = Date.now();
  assert.equal(state.users.length, 0);
  assert.equal(state.links[0].email, 'test@example.com');
  assert.equal(state.pending.tokenHash, createHash('sha256').update(token()).digest('hex'));
  assert.notEqual(state.pending.password, signup.password);
  assert.ok(state.pending.expiresAt.getTime() >= before + 300000);
  assert.ok(state.pending.expiresAt.getTime() <= after + 300000);
  await assert.rejects(service.verifySignup(token(), 'wrong'), /Password does not match/);
  assert.equal(state.users.length, 0);
  await service.verifySignup(token(), signup.password);
  assert.equal(state.users.length, 1);
  assert.equal(await bcrypt.compare(signup.password, state.users[0].password), true);
  await assert.rejects(service.verifySignup(token(), signup.password), /invalid or has expired/);
});

test('expired and replaced links cannot create accounts; signing up again sends a fresh link', async () => {
  const { service, state, token } = setup();
  await service.signup(signup);
  const first = token();
  state.pending.expiresAt = new Date(Date.now() - 1);
  await assert.rejects(service.verifySignup(first, signup.password), /invalid or has expired/);
  assert.equal(state.users.length, 0);
  await service.signup(signup);
  assert.notEqual(token(), first);
  await assert.rejects(service.verifySignup(first, signup.password), /invalid or has expired/);
  await service.verifySignup(token(), signup.password);
  assert.equal(state.users.length, 1);
});

test('existing emails are rejected regardless of case and invalid inputs do not send mail', async () => {
  const { service, state } = setup();
  state.users.push({ email: 'TEST@EXAMPLE.COM' });
  await assert.rejects(service.signup(signup), /already in use/);
  await assert.rejects(service.signup({ ...signup, email: 'bad' }), /valid signup details/);
  assert.equal(state.links.length, 0);
});

test('public signup cannot grant admin privileges', async () => {
  const { service, state } = setup();
  await assert.rejects(service.signup({ ...signup, role: ['admin'] }), /valid signup details/);
  assert.equal(state.links.length, 0);
});

test('mail delivery failures are reported without creating an account', async () => {
  const { service, state, mail } = setup();
  mail.sendSignupVerificationEmail = async () => { throw new Error('SMTP failed'); };
  await assert.rejects(service.signup(signup), /Unable to send the verification email/);
  assert.equal(state.users.length, 0);
});

test('email lookup accepts the casing used during signup', async () => {
  let query;
  const users = new UserService({
    user: {
      findUnique: async () => null,
      findFirst: async input => { query = input; return { email: 'test@example.com' }; },
    },
  });
  assert.equal((await users.findByEmail(' Test@example.com ')).email, 'test@example.com');
  assert.deepEqual(query.where.email, { equals: 'Test@example.com', mode: 'insensitive' });
});
