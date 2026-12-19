# SPEC-003 · Consultar a agenda do dia, separada por sala

- **Situação:** implementada (PR #10, desafio difícil da aula 4) · decisões propostas pelo agente e confirmadas pelo aluno em 18/12/2026 ("Resolva, tome as decisões e finalize")
- **Dono:** secretaria

## Problema
A secretaria monta toda manhã, à mão, a lista de quem usa cada sala no dia, a partir de `GET /reservas`,
que devolve tudo misturado e em UTC. Erros nessa lista mandam professor para sala ocupada.

## Quem usa
Secretaria, uma ou duas vezes por dia. Professores, de vez em quando, para ver se a sala está livre.

## Critérios de aceite
- **CA-1** · Dado reservas ativas em 01/12 no lab-1 (14h) e no auditório (09h), quando peço `GET /agenda?data=2026-12-01`,
  então recebo 200 com as 3 salas na ordem de `GET /salas`, cada uma com as suas reservas do dia ordenadas por início;
  sala sem reserva aparece com `reservas: []`.
- **CA-2** · Dado uma reserva cancelada em 01/12, quando peço a agenda de 01/12, então ela não aparece.
- **CA-3** · Dado um pedido sem `data`, com `data=01/12/2026` ou com uma data que não existe (`2026-02-30`), quando peço a agenda,
  então recebo 400 com uma mensagem que contém "AAAA-MM-DD".
- **CA-4** · Dado uma reserva no lab-1 em 01/12 das 22h às 23h (-03:00, ou seja 01h de 02/12 em UTC), quando peço a agenda de 01/12,
  então ela aparece; na agenda de 02/12, não.

## Contrato
`GET /agenda?data=AAAA-MM-DD` → 200 com `[{ "sala": "lab-1", "reservas": [ <reserva como em GET /reservas> ] }, …]`.

## Fora de escopo
Agenda da semana ou do mês, pedir uma sala só, exportar em PDF ou planilha, filtrar por professor, horários convertidos para -03:00 na resposta.

## Riscos e perguntas
Decididas pelo agente, por delegação do aluno, depois da crítica (`docs/revisoes/SPEC-003-004-critico.md`):
- **O dia é no fuso da faculdade:** `[dataT00:00:00-03:00, +24 h)`. Por isso o CA-4, que um teste com reservas à tarde não provaria.
- **Uma reserva entra no dia em que começa.** A que atravessa a meia-noite aparece só no primeiro dia.
- Empate de início: ordem de `id`. Reserva sem `situacao` conta como ativa (como na SPEC-002).
- **`?data=` vazio conta como "sem data" (400, CA-3).** *Proposta pelo agente; confirmada pelo aluno em 18/12/2026.*
