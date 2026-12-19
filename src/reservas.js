// Regras de reserva de salas (SPEC-001).
// Funções puras: recebem os dados e devolvem um resultado { status, reserva | erro }.
// Não leem relógio nem banco por conta própria, por isso são fáceis de testar.
import { SALAS, salaExiste } from './salas.js';

const CAMPOS_OBRIGATORIOS = ['sala', 'inicio', 'fim', 'responsavel'];
const DURACAO_MAXIMA_MS = 4 * 60 * 60 * 1000;
const SEMANAS_MAXIMAS = 20; // SPEC-004: limite da coordenação.
const SEMANA_MS = 7 * 24 * 60 * 60 * 1000;

// Hora no fuso da faculdade, para as mensagens (skill mensagem-de-erro): "14:00", nunca ISO com Z.
const hora = (iso) =>
  new Date(iso).toLocaleTimeString('pt-BR', { timeZone: 'America/Fortaleza', hour: '2-digit', minute: '2-digit' });

// Data no fuso da faculdade, para as mensagens (SPEC-004): "15/12/2026".
const data = (iso) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Fortaleza' });

/**
 * Tenta criar uma reserva.
 * @param {Array} reservas  reservas que já existem
 * @param {object} pedido   { sala, inicio, fim, responsavel } com datas em ISO 8601
 * @param {Date} agora      momento atual (injetado para o teste controlar o tempo)
 */
export function criarReserva(reservas, pedido, agora = new Date()) {
  const faltando = CAMPOS_OBRIGATORIOS.filter((campo) => !pedido?.[campo]);
  if (faltando.length) return { status: 400, erro: `Campos obrigatórios: ${faltando.join(', ')}` };

  if (!salaExiste(pedido.sala)) return { status: 404, erro: `Sala não encontrada: ${pedido.sala}` };

  const inicio = new Date(pedido.inicio);
  const fim = new Date(pedido.fim);
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fim.getTime())) {
    return { status: 400, erro: 'Datas inválidas: use ISO 8601, ex.: 2026-12-01T14:00:00-03:00' };
  }
  if (fim <= inicio) return { status: 400, erro: 'O fim precisa ser depois do início' };

  // CA-5 (SPEC-001): o limite é "mais de 4 h", por isso > e não >=; vem antes do passado e do conflito (ordem da SPEC).
  if (fim - inicio > DURACAO_MAXIMA_MS) {
    return { status: 400, erro: 'A reserva passa de 4 horas, o limite por reserva. Encurte o horário ou faça duas reservas.' };
  }
  // CA-6 (SPEC-001): `pessoas` é opcional; se vier, precisa ser inteiro > 0 e caber na sala (exatamente a capacidade cabe, por isso >).
  if (pedido.pessoas !== undefined) {
    if (!Number.isInteger(pedido.pessoas) || pedido.pessoas < 1) {
      return { status: 400, erro: `O campo pessoas precisa ser um número inteiro maior que zero (recebido: ${JSON.stringify(pedido.pessoas)}).` };
    }
    const { capacidade } = SALAS.find((sala) => sala.id === pedido.sala);
    if (pedido.pessoas > capacidade) {
      return { status: 400, erro: `A sala ${pedido.sala} comporta ${capacidade} pessoas e o pedido é para ${pedido.pessoas}. Escolha uma sala maior, como o auditório.` };
    }
  }
  // CA-3 (SPEC-001): começar exatamente agora não é passado, por isso < e não <=.
  if (inicio < agora) {
    return { status: 400, erro: `Não é possível reservar no passado: agora são ${hora(agora)}. Escolha um início a partir desse horário.` };
  }
  // CA-2 (SPEC-001): intervalos semiabertos [inicio, fim), por isso < e horário encostado não conflita.
  const conflito = reservas.find(
    (r) =>
      // CA-2 (SPEC-002): cancelada não bloqueia; !== 'cancelada' (e não === 'ativa') para reserva sem o campo continuar bloqueando.
      r.situacao !== 'cancelada' && r.sala === pedido.sala && inicio < new Date(r.fim) && new Date(r.inicio) < fim,
  );
  if (conflito) {
    return {
      status: 409,
      erro: `A sala ${pedido.sala} já está reservada das ${hora(conflito.inicio)} às ${hora(conflito.fim)}. Escolha outro horário ou outra sala.`,
    };
  }

  const reserva = {
    id: reservas.length + 1,
    sala: pedido.sala,
    inicio: inicio.toISOString(),
    fim: fim.toISOString(),
    responsavel: pedido.responsavel,
    situacao: 'ativa', // SPEC-002: reserva nova nasce ativa; o cancelamento troca para 'cancelada'.
  };
  return { status: 201, reserva };
}

/**
 * Tenta cancelar uma reserva (SPEC-002). Não altera o array: devolve uma cópia da reserva.
 * Ordem das verificações: 400 (responsavel) → 404 (id) → 403 (dona) → 409 (já cancelada) → 409 (já começou).
 * @param {Array} reservas  reservas que já existem
 * @param {string} id       id que veio na rota (texto)
 * @param {object} pedido   { responsavel }
 * @param {Date} agora      momento atual (injetado para o teste controlar o tempo)
 */
export function cancelarReserva(reservas, id, pedido, agora = new Date()) {
  // CA-7 (SPEC-002): ausente, vazio, só espaços ou não texto (123, null) é "sem responsavel".
  const responsavel = pedido?.responsavel;
  if (typeof responsavel !== 'string' || responsavel.trim() === '') {
    return { status: 400, erro: 'Informe o responsavel no corpo, ex.: { "responsavel": "prof.ana" }, para cancelar a reserva.' };
  }

  // CA-4 (SPEC-002): só id formado só por dígitos é procurado; Number(' 1') e Number('1.0') dariam 1, por isso a regex antes.
  const reserva = /^\d+$/.test(id) ? reservas.find((r) => r.id === Number(id)) : undefined;
  if (!reserva) return { status: 404, erro: `Reserva ${id} não encontrada. Confira o id em GET /reservas.` };

  // CA-3 (SPEC-002): comparação exata, sem trim nem maiúsculas (Prof.Ana não é prof.ana).
  // CA-8 (SPEC-002): a secretaria cancela qualquer reserva; também exata, por isso Secretaria recebe 403. Os 409 seguem valendo.
  if (responsavel !== reserva.responsavel && responsavel !== 'secretaria') {
    return {
      status: 403,
      erro: `A reserva ${id} é de ${reserva.responsavel}, e só quem fez a reserva (ou a secretaria) pode cancelá-la. Peça a ${reserva.responsavel} para cancelar.`,
    };
  }

  // CA-6 (SPEC-002): verificada antes do horário, para "já cancelada" valer mesmo se a reserva já começou.
  if (reserva.situacao === 'cancelada') {
    return { status: 409, erro: `A reserva ${id} já está cancelada. Não é preciso cancelar de novo; confira em GET /reservas.` };
  }
  // CA-5 (SPEC-002): começar exatamente agora conta como começada, por isso <= (o inverso do < do CA-3 da SPEC-001).
  if (new Date(reserva.inicio) <= agora) {
    return {
      status: 409,
      erro: `A reserva ${id} já começou às ${hora(reserva.inicio)} e não pode mais ser cancelada. Só dá para cancelar antes do início.`,
    };
  }

  // CA-1 (SPEC-002): função pura; devolve uma cópia e o app.js troca na lista (a reserva fica no histórico).
  return { status: 200, reserva: { ...reserva, situacao: 'cancelada' } };
}

// CA-4 (SPEC-001): lista de reservas, com filtro opcional por sala.
// ?sala= vazio é o mesmo que sem filtro; sala inexistente é 404, para o erro de digitação aparecer.
export function listarReservas(reservas, filtro = {}) {
  if (!filtro.sala) return { status: 200, reservas };
  if (!salaExiste(filtro.sala)) {
    return { status: 404, erro: `Sala não encontrada: ${filtro.sala}. Confira as salas em GET /salas.` };
  }
  return { status: 200, reservas: reservas.filter((r) => r.sala === filtro.sala) };
}

/**
 * Agenda do dia, separada por sala (SPEC-003). Função pura; nunca lança exceção.
 * @param {Array} reservas  reservas que já existem
 * @param {string} data     dia pedido, no formato AAAA-MM-DD (fuso da faculdade, -03:00)
 */
export function agendaDoDia(reservas, data) {
  // CA-3 (SPEC-003): só AAAA-MM-DD de um dia que existe; a ida e volta por toISOString pega 2026-02-30 e 2026-13-01.
  // Vazio (?data=) conta como sem data (pendente de confirmação). typeof antes da regex: null ou número não lançam exceção.
  const valida =
    typeof data === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data) &&
    !Number.isNaN(Date.parse(`${data}T00:00:00Z`)) && new Date(`${data}T00:00:00Z`).toISOString().slice(0, 10) === data;
  if (!valida) {
    const oQue = data ? `A data ${data} não é válida.` : 'Faltou a data.';
    return { status: 400, erro: `${oQue} Informe a data no formato AAAA-MM-DD, ex.: /agenda?data=2026-12-01.` };
  }
  // CA-1 (SPEC-003): todas as salas na ordem de SALAS (a de GET /salas), mesmo sem reserva ([]);
  // ordem por início e, no empate, por id, para a lista sair igual toda vez.
  // CA-4 (SPEC-003): o dia é no fuso da faculdade, [dataT00:00-03:00, +24 h), e não em UTC (22h de 01/12 é 01h de 02/12 em Z).
  // A reserva entra no dia em que começa; < no fim, por isso a que começa à 00h é do dia seguinte.
  const comeco = new Date(`${data}T00:00:00-03:00`);
  const fimDoDia = new Date(comeco.getTime() + 24 * 60 * 60 * 1000);
  const doDia = (r) => comeco <= new Date(r.inicio) && new Date(r.inicio) < fimDoDia;
  const agenda = SALAS.map(({ id }) => ({
    sala: id,
    reservas: reservas
      // CA-2 (SPEC-003): !== 'cancelada' (e não === 'ativa'), para reserva sem o campo continuar aparecendo (como na SPEC-002).
      .filter((r) => r.situacao !== 'cancelada' && r.sala === id && doDia(r))
      .sort((a, b) => new Date(a.inicio) - new Date(b.inicio) || a.id - b.id),
  }));
  return { status: 200, agenda };
}

/**
 * Reserva semanal (SPEC-004): a mesma sala e horário por `semanas` semanas, tudo ou nada. Função pura; não altera o array.
 * @param {Array} reservas  reservas que já existem
 * @param {object} pedido   { sala, inicio, fim, responsavel, semanas }, inicio e fim da 1ª ocorrência em ISO 8601
 * @param {Date} agora      momento atual (injetado para o teste controlar o tempo)
 */
export function criarSerieSemanal(reservas, pedido, agora = new Date()) {
  // CA-3 (SPEC-004): validado antes de tudo; inteiro de verdade ("4" texto e 2.5 não servem). O limite é "mais de 20", por isso > e não >=.
  const semanas = pedido?.semanas;
  if (!Number.isInteger(semanas) || semanas < 1 || semanas > SEMANAS_MAXIMAS) {
    const oQue = semanas === undefined ? 'Faltou o campo semanas.' : `O valor ${JSON.stringify(semanas)} não serve para semanas.`;
    return { status: 400, erro: `${oQue} A série vai de 1 a 20 semanas: informe um número inteiro, ex.: "semanas": 16.` };
  }
  // CA-1 (SPEC-004): cada ocorrência passa por criarReserva (regras da SPEC-001 sem cópia), num array de trabalho
  // ([...reservas, ...criadas]) para os ids saírem seguidos e o array recebido ficar intacto. Soma de 7 dias em ms:
  // o fuso da faculdade (-03:00) não tem horário de verão (fora de escopo), então a hora não escorrega.
  const inicio = new Date(pedido.inicio);
  const fim = new Date(pedido.fim);
  const criadas = [];
  for (let i = 0; i < semanas; i++) {
    const desloca = (data) => new Date(data.getTime() + i * SEMANA_MS).toISOString();
    // A 1ª ocorrência vai como veio: datas ausentes ou inválidas recebem o 400 de criarReserva (toISOString lançaria).
    const ocorrencia = i === 0 ? pedido : { ...pedido, inicio: desloca(inicio), fim: desloca(fim) };
    const r = criarReserva([...reservas, ...criadas], ocorrencia, agora);
    // CA-2 (SPEC-004): tudo ou nada; o 1º erro volta e nada é criado. Só o 409 ganha a data, para dizer qual semana
    // conflitou; os 400/404 (campos, sala, datas, 4 h, passado) passam como vêm, porque valem para a série toda.
    if (r.status !== 201) {
      if (r.status !== 409) return r;
      return { status: 409, erro: `Em ${data(ocorrencia.inicio)}, ${r.erro[0].toLowerCase()}${r.erro.slice(1)}` };
    }
    criadas.push(r.reserva);
  }
  // `serie` é o id da 1ª reserva (decisão da SPEC-004): sem contador novo, e aparece em GET /reservas.
  const serie = criadas[0].id;
  return { status: 201, serie, reservas: criadas.map((reserva) => ({ ...reserva, serie })) };
}
