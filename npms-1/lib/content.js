// lib/content.js · 홈페이지에서 관리자 화면으로 고치는 내용의 기본값과 정리
export const DEFAULTS = {
  company: {
    name: 'SOLRI SYSTEM (ERP 사업부)',
    ceo: '', founded: '', address: '', phone: '', email: 'solrisystem@gmail.com', hours: '', bizno: ''
  },
  notices: [
    { date: '2026.12', title: 'NPMS 홈페이지를 열었습니다' },
    { date: '2026.12', title: '30개 설비 지표 정의서를 정리했습니다' },
    { date: '2026.12', title: 'SAP PM 일일 추출 프로그램 초안을 마련했습니다' }
  ]
};

const F = ['name', 'ceo', 'founded', 'address', 'phone', 'email', 'hours', 'bizno'];
const s = (v, n) => String(v ?? '').trim().slice(0, n);

export function clean(key, v) {
  if (key === 'company') {
    const o = {};
    for (const f of F) o[f] = s(v?.[f], 200);
    return o;
  }
  if (key === 'notices') {
    if (!Array.isArray(v)) return [];
    return v.slice(0, 30).map(n => ({ date: s(n?.date, 20), title: s(n?.title, 200) })).filter(n => n.title);
  }
  return null;
}
