// Registering, and the verification link that is no longer in the way.
//
// The link was compulsory and it did not arrive. Outbound SMTP is blocked on
// the deployed host, the send is started and never awaited, and a failure is
// only written to the log — so registration said "check your inbox", nothing
// came, and login then refused the account for being unverified. The address
// could not be registered again either, so the student was stuck with no
// route in and nothing on screen explaining why.
//
// Registering now creates the account and signs the student straight in.
// What these tests pin:
//
//   - registering returns a working session, not an instruction to go and
//     wait for mail
//   - the accounts stranded by the old gate can get in
//   - the two refusals that DO still matter, a wrong password and a
//     suspension, are untouched
//   - the verify-email machinery still works correctly, because it is kept
//     for the day a real mail transport makes the link worth reinstating
//
// The cost of all this is recorded in `register`: the college-email rule is
// now a check on the domain, not on who owns the address.

require('../helpers/env');

const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const { startDb, stopDb, clearDb } = require('../helpers/db');
const { startApi, stopApi, client } = require('../helpers/api');
const { makeUser, PASSWORD } = require('../helpers/factory');
const User = require('../../src/models/User');

before(async () => {
  await startDb();
  await startApi();
});
after(async () => {
  await stopApi();
  await stopDb();
});

const signIn = (user, password = PASSWORD) =>
  client().post('/auth/login', { collegeEmail: user.collegeEmail, password });

// The same token the emailed link carries.
const linkToken = (userId, expiresIn = '1d') =>
  jwt.sign({ userId: String(userId) }, process.env.JWT_ACCESS_SECRET, { expiresIn });

const registerBody = (collegeEmail, password = 'a-long-enough-password') => ({
  name: 'Newcomer Student',
  email: 'newcomer@example.com',
  collegeEmail,
  phone: '9876500001',
  password,
});

describe('registering gets you in', () => {
  before(clearDb);

  test('it answers with a session, not with an errand', async () => {
    const api = client();
    const res = await api.post('/auth/register', registerBody('newcomer.test@pec.edu.in'));

    assert.equal(res.status, 201);
    assert.equal(res.body.data.user.collegeEmail, 'newcomer.test@pec.edu.in');
    assert.ok(api.cookies.has('accessToken'), 'registering signs the student in');
    assert.ok(api.cookies.has('refreshToken'));
    assert.doesNotMatch(res.body.message, /verify|inbox|email/i);
  });

  test('the session actually works on a protected route', async () => {
    const api = client();
    await api.post('/auth/register', registerBody('walks.straight.in@pec.edu.in'));

    const me = await api.get('/users/me');
    assert.equal(me.status, 200, 'the cookie from register is a real session');
  });

  test('the account is stored verified, so nothing is waiting on a link', async () => {
    await client().post('/auth/register', registerBody('stored.verified@pec.edu.in'));

    const stored = await User.findOne({ collegeEmail: 'stored.verified@pec.edu.in' });
    assert.equal(stored.isEmailVerified, true);
  });

  test('signing out and back in works on the same password', async () => {
    const collegeEmail = 'comes.back@pec.edu.in';
    await client().post('/auth/register', registerBody(collegeEmail));

    const again = await client().post('/auth/login', {
      collegeEmail,
      password: 'a-long-enough-password',
    });
    assert.equal(again.status, 200);
  });

  // Registering hands out a session, so the response body is a login
  // response and has to be as careful as one.
  test('the hash and the refresh token do not come back in the body', async () => {
    const res = await client().post('/auth/register', registerBody('nothing.leaks@pec.edu.in'));

    assert.equal(res.body.data.user.passwordHash, undefined);
    assert.equal(res.body.data.user.refreshToken, undefined);
  });

  test('a taken address is still a 409', async () => {
    await client().post('/auth/register', registerBody('only.once@pec.edu.in'));
    const twice = await client().post('/auth/register', registerBody('only.once@pec.edu.in'));

    assert.equal(twice.status, 409);
  });
});

describe('the accounts the old gate stranded', () => {
  before(clearDb);

  // These exist in the live database: people who registered while the link
  // was compulsory and never received one. Nothing migrates them, so login
  // simply stopped asking.
  test('an account that was never verified can sign in now', async () => {
    const user = await makeUser({ isEmailVerified: false });
    const res = await signIn(user);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.user.collegeEmail, user.collegeEmail);
  });

  test('no sign-in is answered with EMAIL_UNVERIFIED any more', async () => {
    const user = await makeUser({ isEmailVerified: false });
    const res = await signIn(user);

    assert.notEqual(res.body.code, 'EMAIL_UNVERIFIED');
  });
});

describe('the refusals that still stand', () => {
  before(clearDb);

  test('a wrong password is still a 401, verified or not', async () => {
    const unverified = await makeUser({ isEmailVerified: false });
    const verified = await makeUser();

    assert.equal((await signIn(unverified, 'not-the-password')).status, 401);
    assert.equal((await signIn(verified, 'not-the-password')).status, 401);
  });

  test('a wrong password hands out no cookie', async () => {
    const user = await makeUser();
    const api = client();

    await api.post('/auth/login', { collegeEmail: user.collegeEmail, password: 'wrong' });
    assert.equal(api.cookies.size, 0);
  });

  test('a suspended account is still refused and still tagged', async () => {
    const user = await makeUser({ isBlocked: true });
    const res = await signIn(user);

    assert.equal(res.status, 403);
    assert.equal(res.body.code, 'ACCOUNT_BLOCKED');
  });
});

// Kept whole. Nothing sends a link today, but the endpoint, the token and
// the handler are the entire mechanism — if a working mail transport ever
// makes verification worth reinstating, it should not have to be rebuilt
// from memory, and it should not be reinstated broken.
describe('the verify-email machinery, still correct', () => {
  before(clearDb);

  test('a good link verifies the account', async () => {
    const user = await makeUser({ isEmailVerified: false });

    const res = await client().get(`/auth/verify-email?token=${linkToken(user._id)}`);
    assert.equal(res.status, 200);
    assert.equal((await User.findById(user._id)).isEmailVerified, true);
  });

  test('an expired link is refused and verifies nobody', async () => {
    const user = await makeUser({ isEmailVerified: false });
    const res = await client().get(`/auth/verify-email?token=${linkToken(user._id, '-1s')}`);

    assert.equal(res.status, 400);
    assert.equal((await User.findById(user._id)).isEmailVerified, false);
  });

  test('a made-up token is refused', async () => {
    assert.equal((await client().get('/auth/verify-email?token=not-a-jwt')).status, 400);
  });

  // A token signed with a different secret must not pass, or anyone able to
  // guess the payload shape could verify an address they do not own.
  test('a token signed with the wrong secret is refused', async () => {
    const user = await makeUser({ isEmailVerified: false });
    const forged = jwt.sign({ userId: String(user._id) }, 'some-other-secret');

    assert.equal((await client().get(`/auth/verify-email?token=${forged}`)).status, 400);
    assert.equal((await User.findById(user._id)).isEmailVerified, false);
  });

  test('verifying twice is not an error', async () => {
    const user = await makeUser({ isEmailVerified: false });
    const token = linkToken(user._id);

    assert.equal((await client().get(`/auth/verify-email?token=${token}`)).status, 200);
    assert.equal((await client().get(`/auth/verify-email?token=${token}`)).status, 200);
  });
});

describe('resend-verification, now inert', () => {
  before(clearDb);

  // It cannot fire: every account is created verified, so the guard inside
  // it is false for everyone. It stays reachable and stays quiet.
  test('a registered account is answered without a link going anywhere', async () => {
    const collegeEmail = 'asks.anyway@pec.edu.in';
    await client().post('/auth/register', registerBody(collegeEmail));

    const res = await client().post('/auth/resend-verification', { collegeEmail });
    assert.equal(res.status, 200);
    assert.equal((await User.findOne({ collegeEmail })).isEmailVerified, true);
  });

  // Same answer either way, or this becomes a way to find out who is
  // registered, one address at a time.
  test('an unknown address gets the same answer as a real one', async () => {
    const user = await makeUser();

    const real = await client().post('/auth/resend-verification', {
      collegeEmail: user.collegeEmail,
    });
    const nobody = await client().post('/auth/resend-verification', {
      collegeEmail: 'nobody.at.all@pec.edu.in',
    });

    assert.equal(real.status, nobody.status);
    assert.equal(real.body.message, nobody.body.message);
  });

  test('the address is matched however it is typed', async () => {
    const user = await makeUser();
    const res = await client().post('/auth/resend-verification', {
      collegeEmail: `  ${user.collegeEmail.toUpperCase()}  `,
    });

    assert.equal(res.status, 200);
  });

  test('a request with no address is a 400', async () => {
    assert.equal((await client().post('/auth/resend-verification', {})).status, 400);
  });
});
