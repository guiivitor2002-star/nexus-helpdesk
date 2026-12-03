const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const file = process.env.DATA_FILE || path.join(__dirname, 'data', 'chamados.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
if (!fs.existsSync(file)) fs.writeFileSync(file, '[]');
const read = () => JSON.parse(fs.readFileSync(file, 'utf8'));
const save = rows => { fs.writeFileSync(file + '.tmp', JSON.stringify(rows, null, 2)); fs.renameSync(file + '.tmp', file); };
const priorities = ['Baixa', 'Média', 'Alta'];
const statuses = ['Aberto', 'Em atendimento', 'Resolvido'];
const assets = { '/': ['index.html', 'text/html'], '/index.html': ['index.html', 'text/html'], '/style.css': ['style.css', 'text/css'], '/app.js': ['app.js', 'text/javascript'] };
function json(res, status, data) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(data === undefined ? undefined : JSON.stringify(data)); }
async function body(req) {
  let size = 0; const chunks = [];
  for await (const chunk of req) { size += chunk.length; if (size > 16384) { const e = new Error('Corpo muito grande'); e.status = 413; throw e; } chunks.push(chunk); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { const e = new Error('JSON inválido'); e.status = 400; throw e; }
}
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost').pathname;
    const method = req.method;
    if ((method === 'GET' || method === 'HEAD') && Object.hasOwn(assets, url)) {
      const [name, type] = assets[url]; res.writeHead(200, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-cache' }); return res.end(method === 'HEAD' ? undefined : fs.readFileSync(path.join(__dirname, 'public', name)));
    }
    if (method === 'GET' && url === '/api/health') return json(res, 200, { status: 'ok' });
    if (method === 'GET' && url === '/api/chamados') return json(res, 200, read());
    if (method === 'POST' && url === '/api/chamados') {
      const { titulo, descricao, prioridade } = (await body(req)) || {};
      if (typeof titulo !== 'string' || !titulo.trim() || titulo.length > 120 || typeof descricao !== 'string' || !descricao.trim() || descricao.length > 1000 || !priorities.includes(prioridade)) return json(res, 400, { erro: 'Dados inválidos' });
      const rows = read(); const item = { id: randomUUID(), titulo: titulo.trim(), descricao: descricao.trim(), prioridade, status: 'Aberto', criadoEm: new Date().toISOString() }; rows.unshift(item); save(rows); return json(res, 201, item);
    }
    const match = url.match(/^\/api\/chamados\/([^/]+)$/);
    if (match && method === 'PATCH') {
      const { status } = (await body(req)) || {}; if (!statuses.includes(status)) return json(res, 400, { erro: 'Status inválido' });
      const rows = read(); const item = rows.find(x => x.id === match[1]); if (!item) return json(res, 404, { erro: 'Chamado não encontrado' }); item.status = status; save(rows); return json(res, 200, item);
    }
    if (match && method === 'DELETE') {
      const rows = read(); if (!rows.some(x => x.id === match[1])) return json(res, 404, { erro: 'Chamado não encontrado' }); save(rows.filter(x => x.id !== match[1])); res.writeHead(204); return res.end();
    }
    return json(res, 404, { erro: 'Rota não encontrada' });
  } catch (e) { if (!res.headersSent) json(res, e.status || 500, { erro: e.status ? e.message : 'Erro interno' }); else res.end(); if (!e.status) console.error(e); }
});
server.listen(Number(process.env.PORT || 3000), '0.0.0.0', () => console.log(`HelpDesk iniciado na porta ${server.address().port}`));
