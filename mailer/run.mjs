// Sends DineConnect's emails. GitHub Actions runs it every few minutes (.github/workflows/mailer.yml).
// The logs are public, so never print names, email addresses or error text that may contain them.
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import nodemailer from 'nodemailer';
import * as mail from './templates.mjs';

const PROJECT = process.env.FIREBASE_PROJECT_ID || 'dineconnect-36bc7';
const MAX_PER_RUN = 60; // Gmail allows about 500 a day.
const OVERLAP = 10 * 60_000; // Look back a little, so nothing saved during the last run is missed.
const GIVE_UP_AFTER = 24 * 3_600_000;

const emulator = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const credential = emulator ? undefined : applicationDefault();
initializeApp({ projectId: PROJECT, ...(credential && { credential }) });
const db = getFirestore();
const stateRef = db.doc('mailer/state');
const millis = (value) => (typeof value?.toMillis === 'function' ? value.toMillis() : 0);

/** Every account: uid -> { email, createdAt, passwordAt }. The Admin SDK leaves out when a password changed. */
async function loadAccounts() {
  const token = emulator ? 'owner' : (await credential.getAccessToken()).access_token;
  const base = emulator ? `http://${emulator}/identitytoolkit.googleapis.com` : 'https://identitytoolkit.googleapis.com';
  const accounts = new Map();
  let next = '';
  do {
    const query = new URLSearchParams({
      maxResults: '1000',
      fields: 'nextPageToken,users(localId,email,createdAt,passwordUpdatedAt,disabled)',
      ...(next && { nextPageToken: next }),
    });
    const res = await fetch(`${base}/v1/projects/${PROJECT}/accounts:batchGet?${query}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error(`Could not read accounts (${res.status})`);
    const page = await res.json();
    for (const user of page.users ?? []) {
      if (user.email && !user.disabled) {
        accounts.set(user.localId, {
          email: user.email,
          createdAt: Number(user.createdAt) || 0,
          passwordAt: Number(user.passwordUpdatedAt) || 0,
        });
      }
    }
    next = page.users?.length ? page.nextPageToken : '';
  } while (next);
  return accounts;
}

async function check() {
  await loadAccounts();
  console.log('Can read accounts');
  await db.collection('orders').limit(1).get();
  await db.doc('mailer/check').set({ at: Timestamp.now() });
  console.log('Can use the database');
}

async function run() {
  const now = Date.now();
  const state = (await stateRef.get()).data();
  if (!state) {
    // First run: start from now, so nobody is emailed about the past.
    await stateRef.set({ startedAt: Timestamp.fromMillis(now), checkedAt: Timestamp.fromMillis(now) });
    console.log('Started. Emails begin with the next change.');
    return;
  }
  const startedAt = millis(state.startedAt);
  const since = Math.max(startedAt, millis(state.checkedAt) - OVERLAP);
  const accounts = await loadAccounts();
  const queue = []; // { key, to, message }

  for (const [uid, account] of accounts) {
    // Signing up also counts as setting a password, so skip that one.
    if (account.passwordAt > since && account.passwordAt - account.createdAt > 10_000) {
      queue.push({ key: `password_${uid}_${account.passwordAt}`, to: account.email, message: mail.passwordChanged() });
    }
  }

  const restaurants = new Map();
  const restaurantOf = async (id) => {
    if (typeof id !== 'string' || !id || id.includes('/')) return undefined;
    if (!restaurants.has(id)) restaurants.set(id, (await db.doc(`restaurants/${id}`).get()).data());
    return restaurants.get(id);
  };
  const names = new Map();
  const nameOf = async (uid) => {
    if (!names.has(uid)) names.set(uid, mail.oneLine((await db.doc(`users/${uid}`).get()).data()?.username, 40) || 'A customer');
    return names.get(uid);
  };

  for (const [name, forCustomer, forOwner] of [
    ['orders', mail.orderForCustomer, mail.orderForOwner],
    ['reservations', mail.bookingForCustomer, mail.bookingForOwner],
  ]) {
    const changed = await db.collection(name).where('updatedAt', '>', Timestamp.fromMillis(since)).get();
    for (const doc of changed.docs) {
      const data = doc.data();
      const restaurant = await restaurantOf(data.restaurantId);
      // Addresses come from the accounts, never from the order, which the customer's browser wrote.
      const customer = accounts.get(data.customerId);
      const owner = accounts.get(restaurant?.ownerId);
      if (!restaurant || !customer) continue;
      const place = mail.oneLine(restaurant.name) || 'The restaurant';
      const message = forCustomer(data, place);
      if (message) queue.push({ key: `${name}_${doc.id}_${data.status}`, to: customer.email, message });
      if (!owner) continue;
      const cancelled = data.status === 'cancelled';
      if (cancelled || millis(data.createdAt) > startedAt) {
        queue.push({
          key: `${name}_${doc.id}_owner_${cancelled ? 'cancelled' : 'new'}`,
          to: owner.email,
          message: forOwner(data, place, await nameOf(data.customerId), cancelled),
        });
      }
    }
  }

  const port = Number(process.env.MAIL_PORT) || 465;
  const transport = nodemailer.createTransport({
    host: process.env.MAIL_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASSWORD },
  });
  let sent = 0;
  let failed = 0;
  let waiting = 0;
  for (const { key, to, message } of queue) {
    const claim = db.doc(`mailerSent/${key}`);
    if ((await claim.get()).exists) continue;
    if (sent + failed >= MAX_PER_RUN) {
      waiting++;
      continue;
    }
    // Claimed before sending, so a crash can never send the same email twice.
    await claim.create({ at: Timestamp.now() });
    try {
      await transport.sendMail({
        from: { name: 'DineConnect', address: process.env.MAIL_FROM || process.env.MAIL_USER },
        to: { name: '', address: to },
        ...message,
      });
      sent++;
    } catch (error) {
      await claim.delete();
      failed++;
      console.error('An email failed:', error.code || 'unknown', error.responseCode || '');
      if (error.code === 'EAUTH') break;
    }
  }
  transport.close();

  // After a problem, look at the same changes again next time, for up to a day.
  const checkedAt = failed || waiting ? Math.max(millis(state.checkedAt), now - GIVE_UP_AFTER) : now;
  await stateRef.update({ checkedAt: Timestamp.fromMillis(checkedAt) });
  console.log(`Sent ${sent}, failed ${failed}, waiting ${waiting}`);
  if (failed) process.exitCode = 1;
}

try {
  if (process.argv.includes('--check')) await check();
  else if (process.env.MAIL_USER && process.env.MAIL_PASSWORD) await run();
  else console.log('MAIL_USER and MAIL_PASSWORD are not set, so nothing was sent.');
} catch (error) {
  console.error('Mailer stopped:', error.code ?? '', /^Could not read accounts/.test(error.message) ? error.message : error.name);
  process.exitCode = 1;
}
