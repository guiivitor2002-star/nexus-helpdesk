const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
test('CRUD, validação e persistência local / disco novo', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-test-'));
  let child, base;
  async function start(file) {
    child = spawn(process.execPath, ['server.js'], {env:{...process.env, PORT:'0', DATA_FILE:file}, stdio:['ignore','pipe','inherit']});
    const [chunk] = await once(child.stdout,'data');
    base = 'http://127.0.0.1:' + String(chunk).match(/porta (\d+)/)[1];
  }
  async function stop() { if (child && child.exitCode === null) { child.kill(); await once(child,'exit'); } }
  async function api(method, route, data, expected=200) { const r=await fetch(base+route,{method,headers:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)}); assert.equal(r.status,expected); return expected===204?null:r.json(); }
  const file=path.join(dir,'old','chamados.json');
  try {
    await start(file);
    assert.deepEqual(await api('GET','/api/health'),{status:'ok'});
    const items=[]; for(const prioridade of ['Baixa','Média','Alta']) items.push(await api('POST','/api/chamados',{titulo:'Teste '+prioridade,descricao:'Fictício',prioridade},201));
    assert.equal((await api('GET','/api/chamados')).length,3);
    await api('PATCH','/api/chamados/'+items[1].id,{status:'Em atendimento'});
    await api('PATCH','/api/chamados/'+items[2].id,{status:'Resolvido'});
    await api('DELETE','/api/chamados/'+items[0].id,undefined,204);
    await api('POST','/api/chamados',{titulo:'',descricao:'x',prioridade:'Alta'},400);
    const rows=await api('GET','/api/chamados'); assert.equal(rows.length,2); assert.deepEqual(rows.map(x=>x.status),['Resolvido','Em atendimento']);
    await stop(); await start(file); assert.deepEqual(await api('GET','/api/chamados'),rows);
    await stop(); await start(path.join(dir,'new','chamados.json')); assert.deepEqual(await api('GET','/api/chamados'),[]);
  } finally { await stop(); fs.rmSync(dir,{recursive:true,force:true}); }
});
