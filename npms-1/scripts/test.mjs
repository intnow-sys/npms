// API 점검: node scripts/test.mjs  (PGlite 내장 DB로 실행)
process.env.ADMIN_PASSWORD = 'test-password-123';
delete process.env.DATABASE_URL; delete process.env.POSTGRES_URL;
const { createServer } = await import('./dev.mjs');
const srv = createServer().listen(0);
const base = `http://localhost:${srv.address().port}`;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const call = async (p, o = {}, t) => {
  const r = await fetch(base + p, { ...o, headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: 'Bearer ' + t } : {}) } });
  return { s: r.status, j: await r.json().catch(() => ({})) };
};

let r = await call('/api/health'); ok(r.j.db && r.j.admin, 'health db+admin');
r = await call('/api/content'); ok(r.j.company?.email === 'solrisystem@gmail.com' && r.j.notices.length === 3, 'content defaults');
r = await call('/api/inquiries', { method: 'POST', body: JSON.stringify({ company: 'A사', name: '홍길동', email: 'a@b.co', topic: '데모', message: '<b>hi</b>', agree: true }) });
ok(r.s === 201 && r.j.id, 'inquiry created');
r = await call('/api/inquiries', { method: 'POST', body: JSON.stringify({ company: 'A사', name: 'x', email: 'bad', agree: true }) }); ok(r.s === 400, 'bad email rejected');
r = await call('/api/inquiries', { method: 'POST', body: JSON.stringify({ company: 'A', name: 'x', email: 'a@b.co' }) }); ok(r.s === 400, 'no consent rejected');
r = await call('/api/inquiries', { method: 'POST', body: JSON.stringify({ company: 'Bot', name: 'x', email: 'z@b.co', website: 'spam', agree: true }) }); ok(r.s === 200, 'honeypot silently ok');
r = await call('/api/inquiries'); ok(r.s === 401, 'list needs admin');
r = await call('/api/login', { method: 'POST', body: JSON.stringify({ password: 'wrong' }) }); ok(r.s === 401, 'wrong password');
r = await call('/api/login', { method: 'POST', body: JSON.stringify({ password: 'test-password-123' }) }); ok(r.j.token, 'login');
const t = r.j.token;
r = await call('/api/inquiries', {}, t); ok(r.j.rows.length === 1 && r.j.counts.new === 1, 'list 1 (honeypot not stored)');
const id = r.j.rows[0].id;
r = await call('/api/inquiries', { method: 'PATCH', body: JSON.stringify({ id, status: 'done', memo: '회신함' }) }, t); ok(r.j.status === 'done' && r.j.memo === '회신함', 'patch');
r = await call('/api/inquiries?status=done&q=' + encodeURIComponent('홍'), {}, t); ok(r.j.rows.length === 1, 'filter+search');
r = await call('/api/content', { method: 'PUT', body: JSON.stringify({ company: { ceo: '김대표', email: 'x@y.z' }, notices: [{ date: '2026.12', title: '새 공지' }, { title: '' }] }) }); ok(r.s === 401, 'content put needs admin');
r = await call('/api/content', { method: 'PUT', body: JSON.stringify({ company: { ceo: '김대표', email: 'x@y.z' }, notices: [{ date: '2026.12', title: '새 공지' }, { title: '' }] }) }, t);
ok(r.j.company.ceo === '김대표' && r.j.notices.length === 1, 'content saved');
r = await call('/api/content'); ok(r.j.company.ceo === '김대표', 'content public reflects');
r = await call('/api/inquiries?id=' + id, { method: 'DELETE' }, t); ok(r.j.ok, 'delete');
r = await call('/api/inquiries', {}, 'abc.def'); ok(r.s === 401, 'forged token rejected');
srv.close();
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
