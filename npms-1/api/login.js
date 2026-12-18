// POST /api/login {password} → {token}
import { send, readJson, checkPassword, issueToken, fail } from '../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST만 됩니다' });
  try {
    if ((process.env.ADMIN_PASSWORD || '').length < 8) return send(res, 503, { error: '관리자 비밀번호(ADMIN_PASSWORD)가 설정되지 않았습니다' });
    const { password } = await readJson(req);
    await new Promise(r => setTimeout(r, 400)); // 무작위 대입 늦추기
    if (!checkPassword(password)) return send(res, 401, { error: '비밀번호가 맞지 않습니다' });
    send(res, 200, { token: issueToken() });
  } catch (e) { fail(res, e); }
}
