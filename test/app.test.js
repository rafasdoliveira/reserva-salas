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

test('CA-8 (SPEC-002): HTTP, a secretaria cancela a reserva de prof.ana e GET /reservas mostra a reserva cancelada', async () => {
  const id = await reservarLab2('15');
  const resp = await enviar(`/reservas/${id}/cancelar`, { responsavel: 'secretaria' });
  assert.equal(resp.status, 200);
  assert.equal((await resp.json()).situacao, 'cancelada');
  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.equal(lista.find((r) => r.id === id)?.situacao, 'cancelada');
});
