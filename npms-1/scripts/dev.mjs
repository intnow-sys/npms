// 로컬 실행: node scripts/dev.mjs  (DATABASE_URL 없으면 PGlite 내장 DB 사용)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.js': 'text/javascript', '.json': 'application/json' };
const port = Number(process.env.PORT || 3000);

export function createServer() {
  return http.createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    if (path.startsWith('/api/')) {
      const name = path.slice(5).replace(/[^a-z-]/g, '');
      try {
        const mod = await import(join(root, 'api', name + '.js'));
        return mod.default(req, res);
      } catch { res.statusCode = 404; return res.end('not found'); }
    }
    let f = normalize(path).replace(/^(\.\.[/\\])+/, '');
    if (f.endsWith('/')) f += 'index.html';
    else if (!extname(f)) f += '/index.html';
    try {
      const b = await readFile(join(root, f));
      res.setHeader('Content-Type', types[extname(f)] || 'application/octet-stream');
      res.end(b);
    } catch { res.statusCode = 404; res.end('not found'); }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  createServer().listen(port, () => console.log(`http://localhost:${port}  (관리자: /admin/)`));
}
