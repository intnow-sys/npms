// GET /api/content · 홈페이지용 공개 내용
// PUT /api/content {company?, notices?} · 관리자만
import { q } from '../lib/db.js';
import { send, readJson, isAdmin, fail } from '../lib/http.js';
import { DEFAULTS, clean } from '../lib/content.js';

async function load() {
  const rows = await q('SELECT key, value, updated_at FROM site_content');
  const out = structuredClone(DEFAULTS);
  let updated = null;
  for (const r of rows) {
    if (r.key in out) out[r.key] = typeof r.value === 'string' ? JSON.parse(r.value) : r.value;
    if (!updated || new Date(r.updated_at) > new Date(updated)) updated = r.updated_at;
  }
  return { ...out, updated_at: updated };
}

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      res.setHeader('Cache-Control', 'no-store');
      return send(res, 200, await load());
    }
    if (req.method === 'PUT') {
      if (!isAdmin(req)) return send(res, 401, { error: '관리자 로그인이 필요합니다' });
      const body = await readJson(req);
      for (const key of ['company', 'notices']) {
        if (!(key in body)) continue;
        const v = clean(key, body[key]);
        await q(`INSERT INTO site_content (key, value, updated_at) VALUES ($1, $2::jsonb, now())
                 ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`, [key, JSON.stringify(v)]);
      }
      return send(res, 200, await load());
    }
    send(res, 405, { error: 'GET, PUT만 됩니다' });
  } catch (e) { fail(res, e); }
}
