import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createRequire } from 'node:module';
import { readdir, readFile } from 'node:fs/promises';
import { generateKeyPair, exportJWK, SignJWT } from 'jose';

const base = 'http://127.0.0.1';
const site = 'http://127.0.0.1:5185';
const require = createRequire(import.meta.url);
const { Miniflare, createFetchMock } = require('miniflare');
const { build } = require('esbuild');
let runtime;
let fetchMock;
let tokens;
const sent=[];

before(async () => {
  const bundle = await build({
    entryPoints: ['worker/index.ts'], bundle: true, format: 'esm', platform: 'neutral', write: false,
    external: ['cloudflare:workers', 'node:async_hooks'],
  });
  fetchMock = createFetchMock();
  fetchMock.disableNetConnect();
  fetchMock.get('https://api.telegram.org').intercept({path:'/botfixture/sendMessage',method:'POST'}).reply(200,{ok:true}).persist();
  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const jwk = await exportJWK(publicKey); jwk.kid = 'test-key'; jwk.alg = 'RS256'; jwk.use = 'sig';
  fetchMock.get('https://www.googleapis.com').intercept({path:'/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',method:'GET'}).reply(200,{keys:[jwk]},{headers:{'content-type':'application/json'}}).persist();
  const now = Math.floor(Date.now()/1000);
  const issue = async (sub, extra = {}) => new SignJWT({email: sub+'@example.test',email_verified:true,auth_time:now,firebase:{sign_in_provider:'google.com'},...extra}).setProtectedHeader({alg:'RS256',kid:'test-key'}).setSubject(sub).setIssuer('https://securetoken.google.com/beta-test').setAudience('beta-test').setIssuedAt().setExpirationTime('1h').sign(privateKey);
  tokens = { wrongProvider: await issue('host-uid',{firebase:{sign_in_provider:'password'}}), expired: await new SignJWT({email:'host@example.test',email_verified:true,auth_time:now-7200,firebase:{sign_in_provider:'google.com'}}).setProtectedHeader({alg:'RS256',kid:'test-key'}).setSubject('host-uid').setIssuer('https://securetoken.google.com/beta-test').setAudience('beta-test').setIssuedAt().setExpirationTime('1s ago').sign(privateKey), host: await issue('host-uid',{auth_time:now-40}), freshHost: await issue('host-uid',{auth_time:now-10}), guest: await issue('guest-uid',{auth_time:now-20}), refreshedGuest: await issue('guest-uid',{auth_time:now-20}), freshGuest: await issue('guest-uid',{auth_time:now-10}), guest2: await issue('guest2-uid'), unverified: await issue('guest-uid',{email_verified:false}), wrongProject: await new SignJWT({email:'host@example.test',email_verified:true,auth_time:now,firebase:{sign_in_provider:'google.com'}}).setProtectedHeader({alg:'RS256',kid:'test-key'}).setSubject('host-uid').setIssuer('https://securetoken.google.com/other').setAudience('other').setIssuedAt().setExpirationTime('1h').sign(privateKey) };
  runtime = new Miniflare({
    modules: true, script: bundle.outputFiles[0].text, compatibilityDate: '2026-05-22',
    compatibilityFlags: ['nodejs_compat'], bindings: { TELEGRAM_BOT_TOKEN:'fixture', TELEGRAM_CHAT_ID:'shared', FIREBASE_PROJECT_ID: 'beta-test', OWNER_UID: 'host-uid' }, d1Databases: ['DB_EL','DB_LES'], fetchMock,
  });
  const migrations = (await readdir('worker/migrations')).filter(name => name.endsWith('.sql')).sort();
  for (const binding of ['DB_EL','DB_LES']) {
    const db = await runtime.getD1Database(binding);
    for (const migration of migrations) {
      const sql = await readFile('worker/migrations/' + migration, 'utf8');
      for (const statement of sql.split('--> statement-breakpoint').flatMap(part => part.split(';')).map(part => part.trim()).filter(Boolean)) {
        await db.prepare(statement).run();
      }
    }
  }
});
after(async () => {
  await runtime?.dispose();
  await fetchMock?.close();
});

async function request(path, house, cookie, payload, origin = site) {
  if(path==='bookings'&&payload&&!payload.requestKey)payload={...payload,requestKey:'test-request-'+crypto.randomUUID()};
  const response = await runtime.dispatchFetch(`${base}/api/${path}?house=${house}`, {
    method: payload === undefined ? 'GET' : 'POST',
    headers: {
      Origin: origin,
      ...(cookie ? { Authorization: 'Bearer '+cookie } : {}),
      ...(payload !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });
  const body = await response.json();
  return { status: response.status, cookie: response.headers.get('set-cookie')?.split(';')[0], body };
}
const admin = (house, cookie, action, values = {}) => request('admin', house, cookie, { action, ...values });
const day = (today, offset) => new Date(Date.parse(today) + offset * 86400000).toISOString().slice(0,10);

test('local theme, profiles, calendar locks and outbox are correctly scoped', async () => {
  const el = await request('availability','el');
  const les = await request('availability','les');
  assert.equal(el.body.settings.nightlyPriceGel,400);
  assert.equal(les.body.settings.nightlyPriceGel,1000);
  assert.equal(les.body.settings.address,el.body.settings.address);
  assert.equal((await request('availability','wrong')).status,404);
  assert.equal((await request('admin','el','host')).status,403);
  assert.equal((await request('admin','el',tokens.unverified)).status,403);
  assert.equal((await request('admin','el',tokens.wrongProject)).status,403);
  assert.equal((await request('admin','el',tokens.wrongProvider)).status,403);
  assert.equal((await request('admin','el',tokens.expired)).status,403);
  const {host,guest,guest2} = tokens;
  const start = day(el.body.today,13), end = day(el.body.today,15);
  const details = {start,end,guests:2,name:'Local QA',contact:'+995555010200',locale:'ru'};
  assert.equal(les.body.settings.maxGuests,8);
  assert.equal((await request('bookings','les',guest,{...details,guests:9})).status,400);
  assert.equal((await request('admin','les',guest)).status,403);
  assert.equal((await admin('les',host,'settings',{maxGuests:6,calendarReady:true,nightlyPriceGel:410,area:108,beds:'QA beds'})).status,200);
  assert.equal((await request('availability','les')).body.settings.nightlyPriceGel,410);
  assert.equal((await request('availability','les')).body.settings.area,108);
  assert.equal((await request('availability','el')).body.settings.nightlyPriceGel,400);
  assert.equal((await admin('les',host,'theme',{winterTheme:false})).status,200);
  assert.equal((await request('availability','el')).body.settings.winterTheme,false);
  assert.equal((await request('availability','les')).body.settings.winterTheme,false);

  const [a, b, c] = await Promise.all([
    request('bookings','el',guest,{...details,requestKey:'same-request-0001'}),
    request('bookings','les',guest,details),
    request('bookings','les',guest2,{...details,locale:'ka'}),
  ]);
  for (const result of [a,b,c]) assert.equal(result.status,201,JSON.stringify(result.body));
  assert.equal((await request('bookings/cancel','el',guest2,{id:a.body.id})).status,404);
  assert.equal((await request('profile','el',guest2)).body.bookings.length,1);
  assert.equal((await request('bookings','el',guest,{...details,requestKey:'same-request-0001'})).body.id,a.body.id);
  assert.equal((await request('admin/notifications','el',host)).body.notifications.filter(n=>n.booking_id===a.body.id&&n.kind==='pending').length,1);
  assert.equal(sent.length,0);
  assert.equal((await request('admin/notifications','el',host)).body.notifications.filter(n=>n.recipient==='host-chat').length,1);
  assert.ok((await request('profile','el',guest)).body.bookings.some(v=>v.house==='les'&&v.total_gel===820));
  assert.ok((await request('profile','el',guest)).body.bookings.some(v=>v.house==='el'&&v.total_gel===800));
  await admin('les',host,'settings',{maxGuests:8,calendarReady:true,nightlyPriceGel:1000,area:105,contact:'+995555111111'});
  assert.equal((await request('availability','el')).body.settings.contact,'+995555111111');
  const merged=(await request('profile','el',guest)).body.bookings;
  assert.equal(merged.find(v=>v.house==='les').total_gel,820);
  assert.equal(merged.find(v=>v.house==='el').total_gel,800);
  assert.equal((await request('profile','el',guest)).body.bookings.length,2);
  assert.equal((await request('profile','les',guest)).body.bookings.length,2);
  assert.equal((await admin('les',host,'confirm',{id:a.body.id})).status,404);

  const [inEl, ...race] = await Promise.all([
    admin('el',host,'confirm',{id:a.body.id}),
    admin('les',host,'confirm',{id:b.body.id}),
    admin('les',host,'confirm',{id:c.body.id}),
  ]);
  assert.equal(inEl.status,200);
  assert.deepEqual(race.map(result => result.status).sort(),[200,409]);
  assert.equal(race.find(result => result.status===409).body.error,'unavailable');
  for (const house of ['el','les']) assert.deepEqual((await request('availability',house)).body.dates,[start,day(start,1)]);
  const calendar=(await request('admin','el',host)).body.calendar;
  assert.ok(calendar.some(n=>n.house==='el'));
  assert.ok(calendar.some(n=>n.house==='les'));
  assert.equal(calendar.filter(n=>n.house==='el').length,2);
  assert.equal(calendar.filter(n=>n.house==='les').length,2);
  assert.equal((await request('bookings','el',guest,{...details,start:day(start,-2),end:start})).status,201);

  const chat = await request('assistant','el',null,{lang:'en',messages:[{content:`Is ${start} to ${end} available?`}]});
  assert.match(chat.body.answer,/unavailable/);
  const notifications = (await request('admin/notifications','el',host)).body.notifications;
  assert.equal(notifications.filter(event => event.booking_id === a.body.id && event.kind === 'confirmed').length,1);
  assert.ok(notifications.every(event => event.status === 'sent' && event.recipient==='host-chat'));
  assert.equal((await request('bookings/cancel','el',guest,{id:a.body.id})).status,200);
  assert.deepEqual((await request('availability','el')).body.dates,[]);
  assert.deepEqual((await request('availability','les')).body.dates,[start,day(start,1)]);
  await admin('el',host,'clear_history');
  assert.equal((await request('admin','el',host)).body.bookings.length,1);
  assert.equal((await request('admin/notifications','el',host,{action:'clear_history'})).status,200);
  assert.equal((await request('admin/notifications','el',host)).body.notifications.length,0);
  assert.equal((await request('admin/notifications','les',host)).body.notifications.filter(n=>n.recipient==='host-chat').length,3);
});

test('invalid tokens and legacy role cookies are rejected', async () => {
  assert.equal((await request('admin','el','mta_beta=host')).status,403);
  assert.equal((await request('admin','el',tokens.unverified)).status,403);
  assert.equal((await request('admin','el',tokens.wrongProject)).status,403);
  assert.equal((await request('admin','el',tokens.wrongProvider)).status,403);
  assert.equal((await request('admin','el',tokens.expired)).status,403);
});

test('logout immediately revokes the Firebase sign-in session across both houses', async () => {
  assert.equal((await request('auth/logout','el',tokens.guest,{},'https://attacker.example')).status,403);
  const beforeLogout = await request('profile','el',tokens.guest);
  assert.ok(beforeLogout.body.user);
  assert.equal((await request('auth/logout','el',tokens.guest,{})).status,200);

  assert.equal((await request('profile','el',tokens.guest)).body.user,null);
  assert.equal((await request('profile','les',tokens.refreshedGuest)).body.user,null);
  assert.equal((await request('bookings','el',tokens.refreshedGuest,{
    start:day(beforeLogout.body.today || new Date().toISOString().slice(0,10),20),
    end:day(beforeLogout.body.today || new Date().toISOString().slice(0,10),21),
    guests:1,name:'Revoked',contact:'+995555010200',locale:'en',
  })).status,401);
  assert.equal((await request('profile','el',tokens.freshGuest)).body.user.id,'guest-uid');
  assert.equal((await request('auth/logout','el',tokens.guest,{})).status,200);
  assert.equal((await request('auth/logout','el',null,{})).status,401);

  assert.equal((await request('admin','el',tokens.host)).status,200);
  assert.equal((await request('auth/logout','les',tokens.host,{})).status,200);
  assert.equal((await request('admin','el',tokens.host)).status,403);
  assert.equal((await request('admin','les',tokens.freshHost)).status,200);
});

test('failed credentials share a cooldown across houses without blocking logout or public dates', async () => {
  const db = await runtime.getD1Database('DB_EL');
  await db.prepare('DELETE FROM beta_login_attempts').run();
  for(let i=0;i<10;i++) assert.equal((await request('admin','el',tokens.expired)).status,403);
  const limited = await request('admin','les',tokens.expired);
  assert.equal(limited.status,429);
  assert.ok(limited.body.retryAfter > 0 && limited.body.retryAfter <= 60);
  assert.equal((await request('availability','les')).status,200);
  assert.equal((await request('profile','les',tokens.guest2)).body.user.id,'guest2-uid');
  assert.equal((await request('auth/logout','les',tokens.guest2,{})).status,200);
  await db.prepare('UPDATE beta_login_attempts SET created=created-61').run();
  assert.equal((await request('admin','les',tokens.freshHost)).status,200);
});

test('guest sessions cannot use owner controls in either home', async () => {
  for (const house of ['les','el']) {
    for (const route of ['admin','admin/notifications']) {
      for (const body of [undefined, {}]) {
        const result = await request(route,house,tokens.freshGuest,body);
        assert.equal(result.status,403);
      }
    }
  }
});
