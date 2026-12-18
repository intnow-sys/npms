// lib/http.js · 응답·본문·관리자 인증 공통
import { createHmac, timingSafeEqual } from 'node:crypto';

export function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export async function readJson(req) {
  let b = req.body;
  if (b === undefined || b === null || b === '') {
    const chunks = [];
    let size = 0;
    for await (const c of req) { size += c.length; if (size > 100_000) throw new Error('TOO_LARGE'); chunks.push(c); }
    b = Buffer.concat(chunks).toString('utf8');
  }
  if (Buffer.isBuffer(b)) b = b.toString('utf8');
  if (typeof b === 'string') return b ? JSON.parse(b) : {};
  return b;
}

function safeEq(a, b) {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length > 0 && x.length === y.length && timingSafeEqual(x, y);
}

const secret = () => process.env.ADMIN_PASSWORD || '';
const sign = exp => createHmac('sha256', 'npms-admin:' + secret()).update(String(exp)).digest('hex');

export function checkPassword(pw) {
  return secret().length >= 8 && safeEq(pw, secret());
}

// 12시간짜리 관리자 토큰
export function issueToken() {
  const exp = Date.now() + 12 * 3600 * 1000;
  return `${exp}.${sign(exp)}`;
}

export function isAdmin(req) {
  if (secret().length < 8) return false;
  const h = String(req.headers['authorization'] || '');
  const m = h.match(/^Bearer\s+(\d+)\.([a-f0-9]{64})$/i);
  if (!m) return false;
  const exp = Number(m[1]);
  return exp > Date.now() && safeEq(m[2], sign(exp));
}

export function clip(v, n) {
  return String(v ?? '').trim().slice(0, n);
}

export function fail(res, e) {
  if (e && e.message === 'DB_NOT_CONFIGURED') return send(res, 503, { error: 'DB가 아직 연결되지 않았습니다 (DATABASE_URL 없음)' });
  if (e instanceof SyntaxError) return send(res, 400, { error: 'JSON 형식이 아닙니다' });
  if (e && e.message === 'TOO_LARGE') return send(res, 413, { error: '내용이 너무 깁니다' });
  console.error(e);
  return send(res, 500, { error: '서버 오류' });
}
