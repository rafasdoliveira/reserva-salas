// Camada HTTP: só traduz requisição em chamada de função e resultado em resposta.
// A regra de negócio mora em reservas.js.
import { SALAS } from './salas.js';
import { criarReserva, cancelarReserva, listarReservas, agendaDoDia, criarSerieSemanal } from './reservas.js';

export function criarApp({ agora = () => new Date() } = {}) {
  const reservas = [];

  return async function tratar(req, res) {
    const url = new URL(req.url, 'http://localhost');
    try {
      if (req.method === 'GET' && url.pathname === '/salas') return responder(res, 200, SALAS);
      if (req.method === 'GET' && url.pathname === '/reservas') {
        const resultado = listarReservas(reservas, { sala: url.searchParams.get('sala') });
        return responder(res, resultado.status, resultado.reservas ?? { erro: resultado.erro });
      }
      // SPEC-003: ?data= ausente vira null e a regra responde 400 (agendaDoDia não lança exceção).
      if (req.method === 'GET' && url.pathname === '/agenda') {
        const resultado = agendaDoDia(reservas, url.searchParams.get('data'));
        return responder(res, resultado.status, resultado.agenda ?? { erro: resultado.erro });
      }
      if (req.method === 'POST' && url.pathname === '/reservas') {
        const pedido = await lerJson(req);
        const resultado = criarReserva(reservas, pedido, agora());
        if (resultado.reserva) reservas.push(resultado.reserva);
        return responder(res, resultado.status, resultado.reserva ?? { erro: resultado.erro });
      }
      // SPEC-004: antes do match de cancelar; no 201 entram as ocorrências todas, no erro nenhuma (tudo ou nada).
      if (req.method === 'POST' && url.pathname === '/reservas/semanal') {
        const pedido = await lerJson(req);
        const resultado = criarSerieSemanal(reservas, pedido, agora());
        if (resultado.reservas) reservas.push(...resultado.reservas);
        return responder(res, resultado.status, resultado.reservas ? { serie: resultado.serie, reservas: resultado.reservas } : { erro: resultado.erro });
      }
      // SPEC-002: qualquer id (até "abc") chega à regra, para o 404 citar o id e não "Rota não encontrada".
      const cancelar = url.pathname.match(/^\/reservas\/([^/]+)\/cancelar$/);
      if (req.method === 'POST' && cancelar) {
        const pedido = await lerJson(req);
        const resultado = cancelarReserva(reservas, decodificar(cancelar[1]), pedido, agora());
        if (resultado.reserva) reservas[reservas.findIndex((r) => r.id === resultado.reserva.id)] = resultado.reserva;
        return responder(res, resultado.status, resultado.reserva ?? { erro: resultado.erro });
      }
      return responder(res, 404, { erro: 'Rota não encontrada' });
    } catch (e) {
      return responder(res, 400, { erro: 'JSON inválido no corpo da requisição' });
    }
  };
}

function responder(res, status, corpo) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(corpo));
}

async function lerJson(req) {
  let texto = '';
  for await (const parte of req) texto += parte;
  return texto ? JSON.parse(texto) : {};
}

// Id com % malformado (ex.: %E0) não pode cair no catch do JSON: vai cru para a regra, que devolve 404 (CA-4 da SPEC-002).
function decodificar(trecho) {
  try {
    return decodeURIComponent(trecho);
  } catch {
    return trecho;
  }
}
