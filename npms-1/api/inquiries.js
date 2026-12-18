// POST  /api/inquiries                 · 홈페이지 문의 접수 (공개)
// GET   /api/inquiries?status=&q=       · 목록 (관리자)
// PATCH /api/inquiries {id,status,memo} · 상태·메모 변경 (관리자)
// DELETE /api/inquiries?id=             · 삭제 (관리자)
import { q } from '../lib/db.js';
import { send, readJson, isAdmin, clip, fail } from '../lib/http.js';

const STATUS = ['new', 'progress', 'done', 'spam'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req, res) {
  try {
    if (req.method === 'POST') {
      const b = await readJson(req);
      if (clip(b.website, 100)) return send(res, 200, { ok: true }); // 스팸봇용 빈칸
      const row = {
        company: clip(b.company, 100), name: clip(b.name, 60), email: clip(b.email, 120),
        phone: clip(b.phone, 40), topic: clip(b.topic, 60), message: clip(b.message, 4000)
      };
      if (!row.company || !row.name || !EMAIL.test(row.email)) return send(res, 400, { error: '회사명, 담당자, 이메일을 확인해 주세요' });
      if (b.agree !== true) return send(res, 400, { error: '개인정보 수집·이용 동의가 필요합니다' });
      const recent = await q(`SELECT count(*)::int AS n FROM inquiries WHERE email = $1 AND created_at > now() - interval '10 minutes'`, [row.email]);
      if (recent[0].n >= 3) return send(res, 429, { error: '잠시 후 다시 시도해 주세요' });
      const r = await q(`INSERT INTO inquiries (company, name, email, phone, topic, message)
                         VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, created_at`,
        [row.company, row.name, row.email, row.phone, row.topic, row.message]);
      return send(res, 201, { ok: true, id: r[0].id });
    }

    if (!isAdmin(req)) return send(res, 401, { error: '관리자 로그인이 필요합니다' });
    const url = new URL(req.url, 'http://x');

    if (req.method === 'GET') {
      const st = url.searchParams.get('status') || '';
      const kw = clip(url.searchParams.get('q'), 100);
      const where = [], p = [];
      if (STATUS.includes(st)) { p.push(st); where.push(`status = $${p.length}`); }
      if (kw) { p.push('%' + kw + '%'); where.push(`(company ILIKE $${p.length} OR name ILIKE $${p.length} OR email ILIKE $${p.length} OR message ILIKE $${p.length})`); }
      const rows = await q(`SELECT * FROM inquiries ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC LIMIT 500`, p);
      const counts = await q(`SELECT status, count(*)::int AS n FROM inquiries GROUP BY status`);
      return send(res, 200, { rows, counts: Object.fromEntries(counts.map(c => [c.status, c.n])) });
    }

    if (req.method === 'PATCH') {
      const b = await readJson(req);
      const id = Number(b.id);
      if (!Number.isInteger(id)) return send(res, 400, { error: 'id가 필요합니다' });
      if (b.status !== undefined && !STATUS.includes(b.status)) return send(res, 400, { error: '상태 값이 맞지 않습니다' });
      const r = await q(`UPDATE inquiries SET status = COALESCE($2, status), memo = COALESCE($3, memo), updated_at = now()
                         WHERE id = $1 RETURNING *`, [id, b.status ?? null, b.memo === undefined ? null : clip(b.memo, 2000)]);
      return r.length ? send(res, 200, r[0]) : send(res, 404, { error: '없는 문의입니다' });
    }

    if (req.method === 'DELETE') {
      const id = Number(url.searchParams.get('id'));
      if (!Number.isInteger(id)) return send(res, 400, { error: 'id가 필요합니다' });
      await q('DELETE FROM inquiries WHERE id = $1', [id]);
      return send(res, 200, { ok: true });
    }

    send(res, 405, { error: '지원하지 않는 요청입니다' });
  } catch (e) { fail(res, e); }
}
