# Plano · SPEC-002 · Cancelar reserva

- **Quem fez:** subagente planejador (`.claude/agents/planejador.md`), contexto separado, nenhum arquivo alterado · 2026-12-18
- **Rodou sobre:** a SPEC depois da crítica 2 (8/10). O planejador só rodou quando a última crítica terminou.
- **Aprovação do plano (portão humano):** delegada ao agente pelo aluno; pendente de confirmação, como as regras da SPEC.

## Perguntas (nenhuma bloqueia)
1. Confirmação humana das decisões da SPEC: o PR do Lab 4 não deve ser mesclado sem ela. *(Delegada; ver diário.)*
2. Corpo que não é objeto (`null`, `"x"`, `[]`): cai no 400 do CA-7, com `pedido?.responsavel`.
3. Rota com id inválido: casar `^/reservas/([^/]+)/cancelar$` e `decodeURIComponent`, para `abc` chegar à regra e dar 404, não "Rota não encontrada".
4. Validação do id fica em `reservas.js` (`/^\d+$/` e depois `Number`), mantendo a ordem 400 → 404.
5. O conflito ignora canceladas com `situacao !== 'cancelada'` (e não `=== 'ativa'`), para reservas sem o campo continuarem bloqueando.

## Plano por critério
| Critério | Teste (arquivo) | Mudança em `src/` |
|---|---|---|
| Contrato | reserva nova nasce `situacao: 'ativa'` (`reservas.test.js`) | `criarReserva` |
| CA-1 | dona cancela → 200, cópia, array intacto; HTTP 200 + GET mostra cancelada | `cancelarReserva`; rota em `app.js` troca na lista |
| CA-2 | cancelada → 201; ativa → 409 | conflito do Lab 3 com `situacao !== 'cancelada'`; mutação |
| CA-3 | outra pessoa → 403 citando prof.ana; `Prof.Ana` → 403; HTTP: GET mostra ativa | comparação exata |
| CA-4 | 99 → 404; `abc`, `1abc`, `1.0`, ` 1` → 404 com a reserva 1 existindo; HTTP `abc` | `/^\d+$/` |
| CA-5 | começa exatamente agora → 409 "começou"; antes → 409; +1 ms → 200 | `inicio <= agora`; mutação `<=` → `<` |
| CA-6 | já cancelada → 409 "cancelada"; cancelada e começada → 409 "cancelada" (ordem) | checar antes do horário |
| CA-7 | `undefined`, `''`, `'   '`, `123`, `null`, corpo `null` → 400; 400 antes de 404; HTTP `123` | `typeof !== 'string' \|\| trim() === ''` |

## Fora de escopo
Secretaria e papéis, login, desfazer, motivo, lote/série, e-mail, auditoria (`canceladaEm`, `canceladaPor`). Não mexer na validação de `responsavel` da SPEC-001.

## Riscos
Falso verde no CA-2 se feito antes do Lab 3 · estado compartilhado em `app.test.js` (usar o id devolvido e horários diferentes) · `Number(' 1')` dá 1 · reservas sem `situacao` contam como ativas.

## Ordem dos passos
1. Pré-requisito (CA-2 da SPEC-001 na main) e `situacao: 'ativa'` · 2. CA-7 · 3. CA-4 · 4. CA-3 · 5. CA-6 e CA-5 (mutação) · 6. CA-1 unitário · 7. Rota HTTP e testes ponta a ponta · 8. CA-2 (mutação) e situação da SPEC.
