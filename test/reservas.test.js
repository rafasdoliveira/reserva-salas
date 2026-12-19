// Testes das regras de reserva. Cada teste cita o critério de aceite (CA) da SPEC que ele prova.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarReserva, cancelarReserva, listarReservas, agendaDoDia, criarSerieSemanal } from '../src/reservas.js';

const AGORA = new Date('2026-12-01T08:00:00-03:00');
const pedido = (extra = {}) => ({
  sala: 'lab-1',
  inicio: '2026-12-01T14:00:00-03:00',
  fim: '2026-12-01T16:00:00-03:00',
  responsavel: 'prof.ana',
  ...extra,
});

test('CA-1: sala livre é reservada', () => {
  const r = criarReserva([], pedido(), AGORA);
  assert.equal(r.status, 201);
  assert.equal(r.reserva.sala, 'lab-1');
  assert.equal(r.reserva.responsavel, 'prof.ana');
});

test('campo obrigatório ausente devolve 400 dizendo qual falta', () => {
  const r = criarReserva([], pedido({ responsavel: '' }), AGORA);
  assert.equal(r.status, 400);
  assert.match(r.erro, /responsavel/);
});

test('sala inexistente devolve 404', () => {
  const r = criarReserva([], pedido({ sala: 'sala-que-nao-existe' }), AGORA);
  assert.equal(r.status, 404);
});

test('fim antes do início devolve 400', () => {
  const r = criarReserva([], pedido({ fim: '2026-12-01T13:00:00-03:00' }), AGORA);
  assert.equal(r.status, 400);
});

test('CA-3: reserva que começa no passado devolve 400', () => {
  const r = criarReserva([], pedido({ inicio: '2026-12-01T07:00:00-03:00', fim: '2026-12-01T09:00:00-03:00' }), AGORA);
  assert.equal(r.status, 400);
  assert.match(r.erro, /passado/);
});

test('CA-3: reserva que começa exatamente agora é aceita', () => {
  const r = criarReserva([], pedido({ inicio: '2026-12-01T08:00:00-03:00', fim: '2026-12-01T09:00:00-03:00' }), AGORA);
  assert.equal(r.status, 201);
});

// CA-2: já existe prof.ana no lab-1 das 14h às 16h.
const ocupada = [{ id: 1, sala: 'lab-1', inicio: '2026-12-01T17:00:00.000Z', fim: '2026-12-01T19:00:00.000Z', responsavel: 'prof.ana' }];

test('CA-2: horário sobreposto na mesma sala (15h às 17h) devolve 409', () => {
  const r = criarReserva(ocupada, pedido({ inicio: '2026-12-01T15:00:00-03:00', fim: '2026-12-01T17:00:00-03:00', responsavel: 'prof.bruno' }), AGORA);
  assert.equal(r.status, 409);
  assert.match(r.erro, /lab-1/);
});

test('CA-2: horário por dentro de outra reserva (14h30 às 15h30) devolve 409', () => {
  const r = criarReserva(ocupada, pedido({ inicio: '2026-12-01T14:30:00-03:00', fim: '2026-12-01T15:30:00-03:00' }), AGORA);
  assert.equal(r.status, 409);
});

test('CA-2: horário encostado (16h às 18h) não é conflito', () => {
  const r = criarReserva(ocupada, pedido({ inicio: '2026-12-01T16:00:00-03:00', fim: '2026-12-01T18:00:00-03:00' }), AGORA);
  assert.equal(r.status, 201);
});

test('CA-2: outra sala no mesmo horário não é conflito', () => {
  const r = criarReserva(ocupada, pedido({ sala: 'lab-2' }), AGORA);
  assert.equal(r.status, 201);
});

// ---------- SPEC-002 · Cancelar reserva ----------

test('Contrato (SPEC-002): reserva nova nasce com situacao "ativa"', () => {
  const r = criarReserva([], pedido(), AGORA);
  assert.equal(r.status, 201);
  assert.equal(r.reserva.situacao, 'ativa');
});

// Reserva ativa de prof.ana no lab-1 das 14h às 16h (agora são 08h).
const daAna = () => [{ ...ocupada[0], situacao: 'ativa' }];

test('CA-7 (SPEC-002): cancelar sem responsavel (ausente, vazio, espaços, não texto) devolve 400', () => {
  for (const responsavel of [undefined, '', '   ', 123, null]) {
    const r = cancelarReserva(daAna(), '1', { responsavel }, AGORA);
    assert.equal(r.status, 400, `responsavel = ${JSON.stringify(responsavel)}`);
    assert.match(r.erro, /responsavel/);
  }
  for (const corpo of [null, 'x', []]) {
    const r = cancelarReserva(daAna(), '1', corpo, AGORA);
    assert.equal(r.status, 400, `corpo = ${JSON.stringify(corpo)}`);
    assert.match(r.erro, /responsavel/);
  }
});

test('CA-7 (SPEC-002): sem responsavel e com id inexistente, o 400 vem antes do 404', () => {
  const r = cancelarReserva(daAna(), '99', {}, AGORA);
  assert.equal(r.status, 400);
  assert.match(r.erro, /responsavel/);
});

test('CA-4 (SPEC-002): cancelar reserva que não existe (99) devolve 404 citando o id', () => {
  const r = cancelarReserva(daAna(), '99', { responsavel: 'prof.ana' }, AGORA);
  assert.equal(r.status, 404);
  assert.match(r.erro, /Reserva 99 não encontrada/);
});

test('CA-4 (SPEC-002): id que não é só dígitos (abc, 1abc, 1.0, " 1") devolve 404, mesmo com a reserva 1 existindo', () => {
  for (const id of ['abc', '1abc', '1.0', ' 1']) {
    const r = cancelarReserva(daAna(), id, { responsavel: 'prof.ana' }, AGORA);
    assert.equal(r.status, 404, `id = ${JSON.stringify(id)}`);
    assert.ok(r.erro.includes(`Reserva ${id} não encontrada`), r.erro);
  }
});

test('CA-3 (SPEC-002): outra pessoa (prof.bruno) cancelar a reserva de prof.ana devolve 403 citando prof.ana', () => {
  const r = cancelarReserva(daAna(), '1', { responsavel: 'prof.bruno' }, AGORA);
  assert.equal(r.status, 403);
  assert.match(r.erro, /prof\.ana/);
});

test('CA-3 (SPEC-002): a comparação é exata, Prof.Ana não é prof.ana (403)', () => {
  const r = cancelarReserva(daAna(), '1', { responsavel: 'Prof.Ana' }, AGORA);
  assert.equal(r.status, 403);
});

// Reserva de prof.ana no lab-1 que começa em `inicio` e termina às 10h.
const daAnaComecando = (inicio, situacao = 'ativa') => [
  { id: 1, sala: 'lab-1', inicio: new Date(inicio).toISOString(), fim: '2026-12-01T13:00:00.000Z', responsavel: 'prof.ana', situacao },
];

test('CA-6 (SPEC-002): cancelar uma reserva já cancelada devolve 409 com "cancelada"', () => {
  const r = cancelarReserva([{ ...daAna()[0], situacao: 'cancelada' }], '1', { responsavel: 'prof.ana' }, AGORA);
  assert.equal(r.status, 409);
  assert.match(r.erro, /cancelada/);
});

test('CA-6 (SPEC-002): já cancelada e já começada, vale "cancelada" (verificada antes do horário)', () => {
  const r = cancelarReserva(daAnaComecando('2026-12-01T07:00:00-03:00', 'cancelada'), '1', { responsavel: 'prof.ana' }, AGORA);
  assert.equal(r.status, 409);
  assert.match(r.erro, /cancelada/);
});

test('CA-5 (SPEC-002): reserva que começa exatamente agora conta como começada (409 com "começou")', () => {
  const r = cancelarReserva(daAnaComecando('2026-12-01T08:00:00-03:00'), '1', { responsavel: 'prof.ana' }, AGORA);
  assert.equal(r.status, 409);
  assert.match(r.erro, /começou/);
});

test('CA-5 (SPEC-002): reserva que começou antes de agora devolve 409 com "começou"', () => {
  const r = cancelarReserva(daAnaComecando('2026-12-01T07:00:00-03:00'), '1', { responsavel: 'prof.ana' }, AGORA);
  assert.equal(r.status, 409);
  assert.match(r.erro, /começou/);
});

test('CA-5 (SPEC-002): reserva que começa 1 ms depois de agora ainda pode ser cancelada (200)', () => {
  const r = cancelarReserva(daAnaComecando(AGORA.getTime() + 1), '1', { responsavel: 'prof.ana' }, AGORA);
  assert.equal(r.status, 200);
});

test('CA-1 (SPEC-002): a dona cancela uma reserva ativa que começa às 14h (agora 08h) e recebe 200 com uma cópia cancelada', () => {
  const existentes = daAna();
  const antes = structuredClone(existentes);
  const r = cancelarReserva(existentes, '1', { responsavel: 'prof.ana' }, AGORA);
  assert.equal(r.status, 200);
  assert.equal(r.reserva.situacao, 'cancelada');
  assert.equal(r.reserva.id, 1);
  assert.equal(r.reserva.responsavel, 'prof.ana');
  assert.notEqual(r.reserva, existentes[0]); // é uma cópia
  assert.deepEqual(existentes, antes); // função pura: o array não mudou
});

test('CA-2 (SPEC-002): reserva cancelada no lab-1 das 14h às 16h não bloqueia prof.bruno no mesmo horário (201)', () => {
  const r = criarReserva([{ ...daAna()[0], situacao: 'cancelada' }], pedido({ responsavel: 'prof.bruno' }), AGORA);
  assert.equal(r.status, 201);
});

test('CA-2 (SPEC-002): a mesma reserva ativa bloqueia prof.bruno no mesmo horário (409)', () => {
  const r = criarReserva(daAna(), pedido({ responsavel: 'prof.bruno' }), AGORA);
  assert.equal(r.status, 409);
});

// Achado 2 do revisor (Lab 4): a ordem 403 → 409 do Contrato precisa de teste.
test('Contrato (SPEC-002): outra pessoa recebe 403 mesmo se a reserva já estiver cancelada', () => {
  const r = cancelarReserva([{ ...ocupada[0], situacao: 'cancelada' }], '1', { responsavel: 'prof.bruno' }, AGORA);
  assert.equal(r.status, 403);
});

test('Contrato (SPEC-002): outra pessoa recebe 403 mesmo se a reserva já tiver começado', () => {
  const r = cancelarReserva(daAna(), '1', { responsavel: 'prof.bruno' }, new Date('2026-12-01T15:00:00-03:00'));
  assert.equal(r.status, 403);
});

// Desafio fácil da aula 1: a mensagem do CA-3 diz a hora atual e o que fazer.
test('CA-3: a mensagem de reserva no passado diz a hora atual e o que fazer', () => {
  const r = criarReserva([], pedido({ inicio: '2026-12-01T07:00:00-03:00', fim: '2026-12-01T09:00:00-03:00' }), AGORA);
  assert.match(r.erro, /agora são 08:00/);
  assert.match(r.erro, /Escolha um início a partir/);
});

// Desafios médio e difícil da aula 1: CA-4 (filtro por sala) e CA-5 (duração máxima).
test('CA-4: filtro por sala devolve só as reservas daquela sala', () => {
  const todas = [{ ...ocupada[0] }, { ...ocupada[0], id: 2, sala: 'auditorio' }];
  const r = listarReservas(todas, { sala: 'lab-1' });
  assert.equal(r.status, 200);
  assert.deepEqual(r.reservas.map((x) => x.id), [1]);
});

test('CA-4: sem filtro (ou com ?sala= vazio) devolve todas', () => {
  const todas = [{ ...ocupada[0] }, { ...ocupada[0], id: 2, sala: 'auditorio' }];
  assert.equal(listarReservas(todas, {}).reservas.length, 2);
  assert.equal(listarReservas(todas, { sala: '' }).reservas.length, 2);
});

test('CA-4: sala que não existe no filtro devolve 404 citando a sala; sala sem reservas dá []', () => {
  const r = listarReservas([], { sala: 'lab-9' });
  assert.equal(r.status, 404);
  assert.match(r.erro, /lab-9/);
  assert.match(r.erro, /GET \/salas/);
  assert.deepEqual(listarReservas([], { sala: 'lab-2' }), { status: 200, reservas: [] });
});

test('CA-5: reserva com mais de 4 horas (14h às 18h01) devolve 400 citando o limite', () => {
  const r = criarReserva([], pedido({ fim: '2026-12-01T18:01:00-03:00' }), AGORA);
  assert.equal(r.status, 400);
  assert.match(r.erro, /4 horas/);
});

test('CA-5: reserva de exatamente 4 horas é aceita; 22h às 01h (3 h) também', () => {
  assert.equal(criarReserva([], pedido({ fim: '2026-12-01T18:00:00-03:00' }), AGORA).status, 201);
  assert.equal(criarReserva([], pedido({ inicio: '2026-12-01T22:00:00-03:00', fim: '2026-12-02T01:00:00-03:00' }), AGORA).status, 201);
});

test('CA-5: longa demais e no passado, ou longa demais e em conflito, recebe a mensagem das 4 horas', () => {
  const noPassado = criarReserva([], pedido({ inicio: '2026-12-01T01:00:00-03:00', fim: '2026-12-01T07:00:00-03:00' }), AGORA);
  assert.match(noPassado.erro, /4 horas/);
  const emConflito = criarReserva(ocupada, pedido({ inicio: '2026-12-01T13:00:00-03:00', fim: '2026-12-01T19:00:00-03:00' }), AGORA);
  assert.equal(emConflito.status, 400);
  assert.match(emConflito.erro, /4 horas/);
});

// Desafio médio da aula 3: CA-6 (capacidade da sala).
test('CA-6: pedido com mais pessoas que a capacidade devolve 400 citando a capacidade', () => {
  const r = criarReserva([], pedido({ pessoas: 31 }), AGORA);
  assert.equal(r.status, 400);
  assert.match(r.erro, /30 pessoas/);
});

test('CA-6: pedido com exatamente a capacidade é aceito; sem pessoas também', () => {
  assert.equal(criarReserva([], pedido({ pessoas: 30 }), AGORA).status, 201);
  assert.equal(criarReserva([], pedido(), AGORA).status, 201);
});

test('CA-6: pessoas que não é inteiro maior que zero devolve 400', () => {
  for (const pessoas of [0, -1, 2.5, '30']) {
    const r = criarReserva([], pedido({ pessoas }), AGORA);
    assert.equal(r.status, 400, `pessoas = ${JSON.stringify(pessoas)}`);
    assert.match(r.erro, /pessoas/);
  }
});

// ---------- SPEC-003 · Agenda do dia ----------
test('CA-3 (SPEC-003): agenda sem data, com 01/12/2026 ou com data que não existe devolve 400 citando AAAA-MM-DD', () => {
  for (const data of [undefined, null, '', '01/12/2026', '2026-02-30', '2026-13-01']) {
    const r = agendaDoDia([], data);
    assert.equal(r.status, 400, `data = ${JSON.stringify(data)}`);
    assert.match(r.erro, /AAAA-MM-DD/);
  }
});

const reservaEm = (id, sala, inicio, fim, extra = {}) => ({ id, sala, inicio, fim, responsavel: 'prof.ana', situacao: 'ativa', ...extra });

test('CA-1 (SPEC-003): agenda de 01/12 traz as 3 salas na ordem de GET /salas, reservas por início (empate por id) e sala vazia com []', () => {
  // Dado: fora de ordem no array; lab-1 com empate às 14h (ids 4 e 2) e uma das 10h; auditório às 09h.
  const lab1As14Id4 = reservaEm(4, 'lab-1', '2026-12-01T17:00:00.000Z', '2026-12-01T19:00:00.000Z');
  const lab1As10 = reservaEm(1, 'lab-1', '2026-12-01T13:00:00.000Z', '2026-12-01T14:00:00.000Z');
  const auditorioAs09 = reservaEm(3, 'auditorio', '2026-12-01T12:00:00.000Z', '2026-12-01T14:00:00.000Z');
  const lab1As14Id2 = reservaEm(2, 'lab-1', '2026-12-01T17:00:00.000Z', '2026-12-01T18:00:00.000Z');
  // Quando
  const r = agendaDoDia([lab1As14Id4, lab1As10, auditorioAs09, lab1As14Id2], '2026-12-01');
  // Então
  assert.equal(r.status, 200);
  assert.deepEqual(r.agenda, [
    { sala: 'lab-1', reservas: [lab1As10, lab1As14Id2, lab1As14Id4] },
    { sala: 'lab-2', reservas: [] },
    { sala: 'auditorio', reservas: [auditorioAs09] },
  ]);
});

test('CA-2 (SPEC-003): reserva cancelada em 01/12 não aparece na agenda; reserva sem situacao aparece (conta como ativa)', () => {
  const cancelada = reservaEm(1, 'lab-2', '2026-12-01T17:00:00.000Z', '2026-12-01T19:00:00.000Z', { situacao: 'cancelada' });
  const { situacao, ...semSituacao } = reservaEm(2, 'lab-2', '2026-12-01T13:00:00.000Z', '2026-12-01T14:00:00.000Z');
  const r = agendaDoDia([cancelada, semSituacao], '2026-12-01');
  assert.equal(r.status, 200);
  assert.deepEqual(r.agenda.find((s) => s.sala === 'lab-2').reservas, [semSituacao]);
});

test('CA-4 (SPEC-003): reserva das 22h às 23h (-03:00) de 01/12, já 02/12 em UTC, aparece em 01/12 e não em 02/12', () => {
  // Dado: 22h–23h de 01/12 no fuso da faculdade; e uma que começa exatamente à 00h de 02/12 (borda do fim do dia).
  const as22 = reservaEm(1, 'lab-1', '2026-12-02T01:00:00.000Z', '2026-12-02T02:00:00.000Z');
  const meiaNoite = reservaEm(2, 'lab-1', '2026-12-02T03:00:00.000Z', '2026-12-02T04:00:00.000Z');
  const lab1 = (data) => agendaDoDia([as22, meiaNoite], data).agenda.find((s) => s.sala === 'lab-1').reservas;
  // Então: o dia é [dataT00:00-03:00, +24 h), por isso < no fim (00h de 02/12 já é 02/12).
  assert.deepEqual(lab1('2026-12-01'), [as22]);
  assert.deepEqual(lab1('2026-12-02'), [meiaNoite]);
});

// Desafio médio da aula 4: CA-8 (secretaria cancela qualquer reserva, com os mesmos 409).
test('CA-8 (SPEC-002): a secretaria cancela a reserva ativa de prof.ana que ainda não começou (200, cancelada)', () => {
  const r = cancelarReserva(daAna(), '1', { responsavel: 'secretaria' }, AGORA);
  assert.equal(r.status, 200);
  assert.equal(r.reserva.situacao, 'cancelada');
  assert.equal(r.reserva.responsavel, 'prof.ana');
});

test('CA-8 (SPEC-002): a secretaria recebe 409 "cancelada" numa reserva já cancelada', () => {
  const r = cancelarReserva([{ ...daAna()[0], situacao: 'cancelada' }], '1', { responsavel: 'secretaria' }, AGORA);
  assert.equal(r.status, 409);
  assert.match(r.erro, /cancelada/);
});

test('CA-8 (SPEC-002): a secretaria recebe 409 "começou" numa reserva que começa exatamente agora', () => {
  const r = cancelarReserva(daAnaComecando('2026-12-01T08:00:00-03:00'), '1', { responsavel: 'secretaria' }, AGORA);
  assert.equal(r.status, 409);
  assert.match(r.erro, /começou/);
});

test('CA-8 (SPEC-002): a comparação é exata, Secretaria não é secretaria (403 citando prof.ana)', () => {
  const r = cancelarReserva(daAna(), '1', { responsavel: 'Secretaria' }, AGORA);
  assert.equal(r.status, 403);
  assert.match(r.erro, /prof\.ana/);
});

// ---------- SPEC-004 · Reserva semanal ----------
// Lab-1 às terças das 14h às 16h, a partir de 01/12/2026 (AGORA é 01/12 às 08h).
const serie = (extra = {}) => pedido({ semanas: 4, ...extra });

test('CA-3 (SPEC-004): semanas 0, 21, 2.5, "4" (texto) ou ausente devolve 400 com "1 a 20 semanas"', () => {
  for (const semanas of [0, 21, 2.5, '4', undefined]) {
    const r = criarSerieSemanal([], serie({ semanas }), AGORA);
    assert.equal(r.status, 400, `semanas: ${JSON.stringify(semanas)}`);
    assert.match(r.erro, /1 a 20 semanas/);
  }
});

test('CA-3 (SPEC-004): semanas é validado antes dos outros erros (semanas 0 e sem sala ainda cita "1 a 20 semanas")', () => {
  const r = criarSerieSemanal([], serie({ semanas: 0, sala: '' }), AGORA);
  assert.equal(r.status, 400);
  assert.match(r.erro, /1 a 20 semanas/);
});

test('CA-3 (SPEC-004), borda 1: exatamente 20 semanas é aceito (201), o limite é "mais de 20"', () => {
  const r = criarSerieSemanal([], serie({ semanas: 20 }), AGORA);
  assert.equal(r.status, 201);
});

test('CA-1 (SPEC-004): lab-1 livre, 4 semanas desde 01/12 devolve 201 com 01, 08, 15 e 22/12, ativas e com o mesmo serie', () => {
  // Dado: uma reserva de outra sala já existe (ids continuam dela) e o array recebido não pode mudar.
  const existentes = [{ id: 1, sala: 'lab-2', inicio: '2026-12-01T17:00:00.000Z', fim: '2026-12-01T19:00:00.000Z', responsavel: 'prof.bruno', situacao: 'ativa' }];
  const copia = structuredClone(existentes);
  // Quando
  const r = criarSerieSemanal(existentes, serie(), AGORA);
  // Então: 14h–16h (-03:00) é 17h–19h em Z, toda terça; ids seguintes (2 a 5); serie é o id da 1ª.
  assert.equal(r.status, 201);
  assert.deepEqual(r.reservas, ['01', '08', '15', '22'].map((dia, i) => ({
    id: i + 2, sala: 'lab-1', inicio: `2026-12-${dia}T17:00:00.000Z`, fim: `2026-12-${dia}T19:00:00.000Z`,
    responsavel: 'prof.ana', situacao: 'ativa', serie: 2,
  })));
  assert.equal(r.serie, 2);
  assert.deepEqual(existentes, copia);
});

test('CA-2 (SPEC-004): lab-1 ocupado em 15/12 das 15h às 17h devolve 409 citando 15/12/2026 e nenhuma reserva é criada', () => {
  // Dado: 15h–17h (-03:00) de 15/12 é 18h–20h em Z; sobrepõe só a 3ª semana.
  const existentes = [{ id: 1, sala: 'lab-1', inicio: '2026-12-15T18:00:00.000Z', fim: '2026-12-15T20:00:00.000Z', responsavel: 'prof.bruno', situacao: 'ativa' }];
  const copia = structuredClone(existentes);
  // Quando
  const r = criarSerieSemanal(existentes, serie(), AGORA);
  // Então: tudo ou nada, e a mensagem diz qual semana conflitou (e o horário ocupado, como na SPEC-001).
  assert.equal(r.status, 409);
  assert.match(r.erro, /^Em 15\/12\/2026, a sala lab-1 já está reservada das 15:00 às 17:00/);
  assert.equal(r.reservas, undefined);
  assert.deepEqual(existentes, copia);
});

test('CA-4 (SPEC-004), borda 2: primeira ocorrência antes de agora (07h de 01/12) devolve 400 com "passado" e nada é criado', () => {
  const r = criarSerieSemanal([], serie({ inicio: '2026-12-01T07:00:00-03:00', fim: '2026-12-01T09:00:00-03:00' }), AGORA);
  assert.equal(r.status, 400);
  assert.match(r.erro, /passado/);
  assert.equal(r.reservas, undefined);
});

test('CA-5 (SPEC-004): reserva cancelada no lab-1 em 15/12 das 14h às 16h não bloqueia; a série de 4 semanas devolve 201 com 4', () => {
  const cancelada = [{ id: 1, sala: 'lab-1', inicio: '2026-12-15T17:00:00.000Z', fim: '2026-12-15T19:00:00.000Z', responsavel: 'prof.bruno', situacao: 'cancelada' }];
  const r = criarSerieSemanal(cancelada, serie(), AGORA);
  assert.equal(r.status, 201);
  assert.equal(r.reservas.length, 4);
  assert.equal(r.reservas[2].inicio, '2026-12-15T17:00:00.000Z');
});

test('borda 5 (SPEC-004): ocorrência de 14h às 18h01 passa de 4 horas e devolve 400 citando "4 horas", como na SPEC-001', () => {
  const r = criarSerieSemanal([], serie({ fim: '2026-12-01T18:01:00-03:00' }), AGORA);
  assert.equal(r.status, 400);
  assert.match(r.erro, /4 horas/);
  assert.equal(r.reservas, undefined);
});

test('SPEC-004 (Riscos, Mensagens): sem inicio ou com data inválida, o 400 da 1ª ocorrência passa como vem de criarReserva', () => {
  const casos = [
    [serie({ inicio: undefined }), /Campos obrigatórios: inicio/],
    [serie({ fim: 'amanhã' }), /Datas inválidas/],
  ];
  for (const [p, mensagem] of casos) {
    let r;
    assert.doesNotThrow(() => { r = criarSerieSemanal([], p, AGORA); });
    assert.equal(r.status, 400);
    assert.match(r.erro, mensagem);
  }
});

test('borda 4 (SPEC-004): o sistema não conhece feriados; série de sextas que passa por 25/12 é criada inteira', () => {
  const r = criarSerieSemanal([], serie({ inicio: '2026-12-18T14:00:00-03:00', fim: '2026-12-18T16:00:00-03:00', semanas: 3 }), AGORA);
  assert.equal(r.status, 201);
  assert.deepEqual(r.reservas.map((x) => x.inicio), ['2026-12-18T17:00:00.000Z', '2026-12-25T17:00:00.000Z', '2027-01-01T17:00:00.000Z']);
});
