// Teste de ponta a ponta da API: sobe o servidor numa porta livre e faz requisições de verdade.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { criarApp } from '../src/app.js';

let servidor;
let base;

before(async () => {
  servidor = createServer(criarApp({ agora: () => new Date('2026-12-01T08:00:00-03:00') }));
  await new Promise((ok) => servidor.listen(0, ok));
  base = `http://localhost:${servidor.address().port}`;
});

after(() => servidor.close());

test('GET /salas lista as salas', async () => {
  const resp = await fetch(`${base}/salas`);
  assert.equal(resp.status, 200);
  const salas = await resp.json();
  assert.ok(salas.length >= 1);
});

test('POST /reservas cria e GET /reservas mostra a reserva', async () => {
  const criar = await fetch(`${base}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sala: 'auditorio', inicio: '2026-12-02T09:00:00-03:00', fim: '2026-12-02T11:00:00-03:00', responsavel: 'prof.bruno' }),
  });
  assert.equal(criar.status, 201);
  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.ok(lista.some((r) => r.responsavel === 'prof.bruno'));
});

test('JSON inválido devolve 400', async () => {
  const resp = await fetch(`${base}/reservas`, { method: 'POST', body: '{isso não é json' });
  assert.equal(resp.status, 400);
});

// ---------- SPEC-002 · Cancelar reserva (ponta a ponta) ----------
// O servidor é compartilhado: cada teste cria a própria reserva no lab-2, num dia só dele, e usa o id devolvido.
const enviar = (caminho, corpo) =>
  fetch(`${base}${caminho}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });

async function reservarLab2(dia) {
  const resp = await enviar('/reservas', {
    sala: 'lab-2', inicio: `2026-12-${dia}T14:00:00-03:00`, fim: `2026-12-${dia}T16:00:00-03:00`, responsavel: 'prof.ana',
  });
  assert.equal(resp.status, 201);
  return (await resp.json()).id;
}

test('CA-1 (SPEC-002): POST /reservas/:id/cancelar pela dona devolve 200 e GET /reservas mostra a reserva cancelada', async () => {
  const id = await reservarLab2('03');
  const resp = await enviar(`/reservas/${id}/cancelar`, { responsavel: 'prof.ana' });
  assert.equal(resp.status, 200);
  assert.equal((await resp.json()).situacao, 'cancelada');
  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.equal(lista.find((r) => r.id === id)?.situacao, 'cancelada');
});

test('CA-3 (SPEC-002): HTTP, outra pessoa recebe 403 citando prof.ana e a reserva continua ativa', async () => {
  const id = await reservarLab2('04');
  const resp = await enviar(`/reservas/${id}/cancelar`, { responsavel: 'prof.bruno' });
  assert.equal(resp.status, 403);
  assert.match((await resp.json()).erro, /prof\.ana/);
  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.equal(lista.find((r) => r.id === id)?.situacao, 'ativa');
});

test('CA-4 (SPEC-002): HTTP, cancelar /reservas/abc/cancelar devolve 404 citando o id (e não "Rota não encontrada")', async () => {
  const resp = await enviar('/reservas/abc/cancelar', { responsavel: 'prof.ana' });
  assert.equal(resp.status, 404);
  assert.match((await resp.json()).erro, /Reserva abc não encontrada/);
});

test('CA-7 (SPEC-002): HTTP, responsavel que não é texto (123) devolve 400 citando responsavel', async () => {
  const id = await reservarLab2('07');
  const resp = await enviar(`/reservas/${id}/cancelar`, { responsavel: 123 });
  assert.equal(resp.status, 400);
  assert.match((await resp.json()).erro, /responsavel/);
});

test('CA-4: GET /reservas?sala=lab-9 devolve 404 e ?sala=auditorio deixa de fora as outras salas', async () => {
  const erro = await fetch(`${base}/reservas?sala=lab-9`);
  assert.equal(erro.status, 404);
  const lista = await (await fetch(`${base}/reservas?sala=auditorio`)).json();
  assert.ok(lista.length >= 1);
  assert.ok(lista.every((r) => r.sala === 'auditorio'));
});

test('CA-2: POST /reservas em horário ocupado devolve 409 pela API, citando a sala', async () => {
  const corpo = (responsavel) => JSON.stringify({ sala: 'lab-1', inicio: '2026-12-10T14:00:00-03:00', fim: '2026-12-10T16:00:00-03:00', responsavel });
  const primeira = await fetch(`${base}/reservas`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: corpo('prof.ana') });
  assert.equal(primeira.status, 201);
  const segunda = await fetch(`${base}/reservas`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: corpo('prof.bruno') });
  assert.equal(segunda.status, 409);
  assert.match((await segunda.json()).erro, /lab-1 já está reservada/);
});

// ---------- SPEC-003 · Agenda do dia (ponta a ponta) ----------
// Dia 09/12 é só destes testes (o servidor é compartilhado); compara com o que o POST devolveu.
test('CA-1 (SPEC-003): HTTP, GET /agenda?data=2026-12-09 devolve 200 com as 3 salas na ordem de GET /salas, no formato do Contrato', async () => {
  const lab1 = await (await enviar('/reservas', { sala: 'lab-1', inicio: '2026-12-09T14:00:00-03:00', fim: '2026-12-09T16:00:00-03:00', responsavel: 'prof.ana' })).json();
  const auditorio = await (await enviar('/reservas', { sala: 'auditorio', inicio: '2026-12-09T09:00:00-03:00', fim: '2026-12-09T11:00:00-03:00', responsavel: 'prof.bruno' })).json();
  const resp = await fetch(`${base}/agenda?data=2026-12-09`);
  assert.equal(resp.status, 200);
  const salas = (await (await fetch(`${base}/salas`)).json()).map((s) => s.id);
  assert.deepEqual(await resp.json(), salas.map((sala) => ({
    sala,
    reservas: sala === 'lab-1' ? [lab1] : sala === 'auditorio' ? [auditorio] : [],
  })));
});

test('CA-3 (SPEC-003): HTTP, GET /agenda sem data (ou com ?data= vazio) devolve 400 citando AAAA-MM-DD', async () => {
  for (const caminho of ['/agenda', '/agenda?data=', '/agenda?data=01/12/2026']) {
    const resp = await fetch(`${base}${caminho}`);
    assert.equal(resp.status, 400, caminho);
    assert.match((await resp.json()).erro, /AAAA-MM-DD/);
  }
});

test('CA-8 (SPEC-002): HTTP, a secretaria cancela a reserva de prof.ana e GET /reservas mostra a reserva cancelada', async () => {
  const id = await reservarLab2('15');
  const resp = await enviar(`/reservas/${id}/cancelar`, { responsavel: 'secretaria' });
  assert.equal(resp.status, 200);
  assert.equal((await resp.json()).situacao, 'cancelada');
  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.equal(lista.find((r) => r.id === id)?.situacao, 'cancelada');
});

// ---------- SPEC-004 · Reserva semanal (ponta a ponta) ----------
// O servidor é compartilhado: auditório às terças desde 05/01/2027 e lab-1 em janeiro de 2027 são só destes testes.
test('CA-1 (SPEC-004): HTTP, POST /reservas/semanal de 4 semanas devolve 201 com { serie, reservas } e GET /reservas mostra as 4', async () => {
  const resp = await enviar('/reservas/semanal', {
    sala: 'auditorio', inicio: '2027-01-05T14:00:00-03:00', fim: '2027-01-05T16:00:00-03:00', responsavel: 'prof.carla', semanas: 4,
  });
  assert.equal(resp.status, 201);
  const corpo = await resp.json();
  assert.deepEqual(corpo.reservas.map((r) => r.inicio), ['05', '12', '19', '26'].map((dia) => `2027-01-${dia}T17:00:00.000Z`));
  assert.equal(corpo.serie, corpo.reservas[0].id);
  assert.ok(corpo.reservas.every((r) => r.serie === corpo.serie && r.situacao === 'ativa'));
  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.deepEqual(lista.filter((r) => r.serie === corpo.serie), corpo.reservas);
});

test('CA-2 (SPEC-004): HTTP, lab-1 ocupado em 19/01/2027 devolve 409 citando 19/01/2027 e GET /reservas não muda', async () => {
  const ocupa = await enviar('/reservas', { sala: 'lab-1', inicio: '2027-01-19T15:00:00-03:00', fim: '2027-01-19T17:00:00-03:00', responsavel: 'prof.bruno' });
  assert.equal(ocupa.status, 201);
  const antes = await (await fetch(`${base}/reservas`)).json();
  const resp = await enviar('/reservas/semanal', {
    sala: 'lab-1', inicio: '2027-01-05T14:00:00-03:00', fim: '2027-01-05T16:00:00-03:00', responsavel: 'prof.ana', semanas: 4,
  });
  assert.equal(resp.status, 409);
  assert.match((await resp.json()).erro, /19\/01\/2027/);
  assert.deepEqual(await (await fetch(`${base}/reservas`)).json(), antes);
});

// Pendência do Lab 4 (revisor e construtor): id com % malformado lançava URIError e virava "JSON inválido".
test('CA-4 (SPEC-002): HTTP, POST /reservas/%E0/cancelar devolve 404 citando o id, e não "JSON inválido"', async () => {
  const resp = await enviar('/reservas/%E0/cancelar', { responsavel: 'prof.ana' });
  assert.equal(resp.status, 404);
  assert.match((await resp.json()).erro, /não encontrada/);
});
