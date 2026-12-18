# Plano · SPEC-003 · Agenda do dia · card B

- **Quem fez:** subagente planejador, contexto separado, 18/12 · **Aprovação:** delegada ao agente pelo aluno ("faça").

## Perguntas (nenhuma bloqueia)
- `?data=` vazio é "sem data" (400). *Decisão do agente, pendente de confirmação.*
- Validação: regex `^\d{4}-\d{2}-\d{2}$` e ida e volta por `toISOString().slice(0, 10)`, que pega `2026-02-30` e `2026-13-01`.
- Mensagem (skill `mensagem-de-erro`): "Informe a data no formato AAAA-MM-DD, ex.: /agenda?data=2026-12-01."

## Plano por critério
Função pura `agendaDoDia(reservas, data)` em `src/reservas.js` → `{ status, agenda | erro }`; rota `GET /agenda` em `src/app.js` só traduz.
| Critério | Teste | Mudança |
|---|---|---|
| CA-1 | 3 salas na ordem de `SALAS`, ordenadas por início e, no empate, por id; sala vazia `[]`; HTTP 200 no formato do Contrato | mapear `SALAS`; mutação no desempate |
| CA-2 | cancelada não aparece; sem `situacao` aparece | `situacao !== 'cancelada'` |
| CA-3 | sem data, `01/12/2026`, `2026-02-30` → 400 "AAAA-MM-DD"; HTTP sem data → 400 | validação no início |
| CA-4 | 22h–23h (-03:00) de 01/12 aparece em 01/12 e não em 02/12 | janela `[dataT00:00-03:00, +24 h)`; mutação `-03:00` → `Z` |

## Fora de escopo
Semana ou mês, `?sala=`, PDF ou planilha, filtro por professor, horários convertidos na resposta.

## Riscos
Fuso local da máquina em vez de -03:00 fixo; reserva que atravessa a meia-noite; `agendaDoDia` não pode lançar exceção (o `catch` do app diria "JSON inválido").

## Ordem dos passos
1. CA-3 · 2. CA-1 · 3. CA-2 · 4. CA-4 · 5. Rota e testes HTTP · 6. SPEC: `data=` vazio pendente de confirmação.
