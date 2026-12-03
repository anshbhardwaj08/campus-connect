// Signing up, the whole way, through the real screens.
//
// This flow used to put a verification link in the middle of it, and the
// link did not arrive — outbound SMTP is blocked on the deployed host, so
// the student was told to check an inbox that stayed empty, and then login
// refused the account for being unverified. Registering again was a 409.
// There was no way in and nothing on screen said why.
//
// So the flow is now: fill the form, and you are in. This test walks that
// and pins the two things most likely to rot — that the form really does
// land you signed in on the board rather than on a "check your inbox"
// screen, and that a session created by registering behaves like one
// created by logging in.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

import {
  startStack,
  stopStack,
  openTab,
  waitForText,
  db,
  uniq,
  PASSWORD,
} from './harness.mjs';

before(startStack, { timeout: 180000 });
after(stopStack);

const fill = async (tab, name, value) => tab.type(`input[name="${name}"]`, value);

const signedIn = (tab) =>
  tab.waitForFunction(() => document.querySelector('[aria-label="Your account"]'), {
    timeout: 25000,
  });

test('a new student fills the form and is straight in', async (t) => {
  const tab = await openTab();
  const collegeEmail = `newcomer${uniq()}@pec.edu.in`;

  await t.test('the form signs them in and opens the board', async () => {
    await tab.go('/register');
    await fill(tab, 'name', 'Newcomer Student');
    await fill(tab, 'collegeEmail', collegeEmail);
    await fill(tab, 'phone', '9876543210');
    await fill(tab, 'password', PASSWORD);
    await fill(tab, 'confirmPassword', PASSWORD);

    await Promise.all([
      tab.waitForFunction(() => location.pathname === '/', { timeout: 25000 }),
      tab.click('button[type="submit"]'),
    ]);

    // The whole point of the change: no stop on the way.
    await signedIn(tab);
    assert.equal(
      await tab.has('Check your college inbox'),
      false,
      'nobody is sent to wait for mail any more'
    );
  });

  await t.test('the account is stored verified', async () => {
    const user = await db().collection('users').findOne({ collegeEmail });
    assert.ok(user, 'the account exists');
    assert.equal(user.isEmailVerified, true, 'nothing is left waiting on a link');
  });

  await t.test('the session survives a reload, so it is a real cookie', async () => {
    await tab.go('/');
    await signedIn(tab);
  });

  await t.test('signing out and back in works on the same password', async () => {
    const second = await openTab();

    await second.go('/login');
    await fill(second, 'collegeEmail', collegeEmail);
    await fill(second, 'password', PASSWORD);
    await Promise.all([
      second.click('button[type="submit"]'),
      second.waitForFunction(() => location.pathname === '/', { timeout: 25000 }),
    ]);
    await signedIn(second);

    assert.equal(second.errors.length, 0, second.errors.join(' | '));
    await second.close_();
  });

  await t.test('a second account cannot take the same address', async () => {
    const other = await openTab();

    await other.go('/register');
    await fill(other, 'name', 'Someone Else');
    await fill(other, 'collegeEmail', collegeEmail);
    await fill(other, 'phone', '9876543211');
    await fill(other, 'password', PASSWORD);
    await fill(other, 'confirmPassword', PASSWORD);
    await other.click('button[type="submit"]');

    await waitForText(other, 'already exists');
    assert.equal(
      await other.evaluate(() => location.pathname),
      '/register',
      'a taken address keeps them on the form'
    );
    await other.close_();
  });

  await t.test('nothing went wrong along the way', () => {
    assert.equal(tab.errors.length, 0, `console: ${tab.errors.join(' | ')}`);
    assert.equal(tab.failures.length, 0, `API: ${tab.failures.join(' | ')}`);
  });

  await tab.close_();
});
