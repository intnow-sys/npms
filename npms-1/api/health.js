// GET /api/health · DB 연결 상태
import { q } from '../lib/db.js';
import { send } from '../lib/http.js';

export default async function handler(req, res) {
  const out = { ok: true, db: false, admin: (process.env.ADMIN_PASSWORD || '').length >= 8 };
  try { await q('SELECT 1'); out.db = true; } catch (e) { out.ok = false; out.dbError = e.message === 'DB_NOT_CONFIGURED' ? 'DATABASE_URL 없음' : '연결 실패'; }
  send(res, 200, out);
}
