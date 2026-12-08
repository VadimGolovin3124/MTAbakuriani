import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createRequire } from 'node:module';
import { readdir, readFile } from 'node:fs/promises';

const base = 'http://127.0.0.1';
const site = 'http://127.0.0.1:5185';
const require = createRequire(import.meta.url);
const fromWrangler = createRequire(require.resolve('wrangler/package.json'));
const { Miniflare, createFetchMock } = fromWrangler('miniflare');
const { build } = fromWrangler('esbuild');
let runtime;
let fetchMock;

before(async () => {
  const bundle = await build({
    entryPoints: ['worker/index.ts'], bundle: true, format: 'esm', platform: 'neutral', write: false,
    external: ['cloudflare:workers', 'node:async_hooks'],
  });
  fetchMock = createFetchMock();
  fetchMock.disableNetConnect();
  runtime = new Miniflare({
    modules: true, script: bundle.outputFiles[0].text, compatibilityDate: '2026-05-22',
    compatibilityFlags: ['nodejs_compat'], d1Databases: ['DB_EL','DB_LES'], fetchMock,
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

async function request(path, house, cookie, payload) {
  const response = await runtime.dispatchFetch(`${base}/api/${path}?house=${house}`, {
    method: payload === undefined ? 'GET' : 'POST',
    headers: {
      Origin: site,
      ...(cookie ? { Cookie: cookie } : {}),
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
  assert.equal(el.body.settings.nightlyPriceUsd,150);
  assert.equal(les.body.settings.nightlyPriceUsd,400);
  assert.equal(les.body.settings.address,'');
  assert.equal((await request('availability','wrong')).status,404);
  const {cookie: host} = await request('auth/demo','el',null,{account:'host'});
  const {cookie: guest} = await request('auth/demo','el',null,{account:'guest'});
  const {cookie: guest2} = await request('auth/demo','les',null,{account:'guest2'});
  const start = day(el.body.today,13), end = day(el.body.today,15);
  const details = {start,end,guests:2,name:'Local QA',contact:'+995555010200',locale:'ru'};
  assert.equal((await request('bookings','les',guest,details)).status,503);
  assert.equal((await request('admin','les',guest)).status,403);
  assert.equal((await admin('les',host,'settings',{maxGuests:6,calendarReady:true,nightlyPriceUsd:410,area:108,beds:'QA beds'})).status,200);
  assert.equal((await request('availability','les')).body.settings.nightlyPriceUsd,410);
  assert.equal((await request('availability','les')).body.settings.area,108);
  assert.equal((await request('availability','el')).body.settings.nightlyPriceUsd,150);
  assert.equal((await admin('les',host,'theme',{winterTheme:false})).status,200);
  assert.equal((await request('availability','el')).body.settings.winterTheme,false);
  assert.equal((await request('availability','les')).body.settings.winterTheme,false);

  const [a, b, c] = await Promise.all([
    request('bookings','el',guest,details),
    request('bookings','les',guest,details),
    request('bookings','les',guest2,{...details,locale:'ka'}),
  ]);
  for (const result of [a,b,c]) assert.equal(result.status,201,JSON.stringify(result.body));
  assert.equal((await request('bookings/cancel','el',guest2,{id:a.body.id})).status,404);
  assert.equal((await request('profile','el',guest2)).body.bookings.length,0);
  assert.equal((await request('profile','el',guest)).body.bookings.length,1);
  assert.equal((await request('profile','les',guest)).body.bookings.length,1);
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
  assert.equal((await request('bookings','el',guest,{...details,start:day(start,-2),end:start})).status,201);

  const chat = await request('assistant','el',null,{lang:'en',messages:[{content:`Is ${start} to ${end} available?`}]});
  assert.match(chat.body.answer,/unavailable/);
  const notifications = (await request('admin/notifications','el',host)).body.notifications;
  assert.equal(notifications.filter(event => event.booking_id === a.body.id && event.kind === 'confirmed').length,2);
  assert.ok(notifications.every(event => event.status === 'sent' && event.recipient.startsWith('demo-')));
  assert.equal((await request('bookings/cancel','el',guest,{id:a.body.id})).status,200);
  assert.deepEqual((await request('availability','el')).body.dates,[]);
  assert.deepEqual((await request('availability','les')).body.dates,[start,day(start,1)]);
  await admin('el',host,'clear_history');
  assert.equal((await request('admin','el',host)).body.bookings.length,1);
  assert.equal((await request('admin/notifications','el',host,{action:'clear_history'})).status,200);
  assert.equal((await request('admin/notifications','el',host)).body.notifications.length,0);
  assert.notEqual((await request('admin/notifications','les',host)).body.notifications.length,0);
});
