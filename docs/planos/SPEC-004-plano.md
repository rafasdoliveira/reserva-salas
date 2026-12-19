# Plano · SPEC-004 · Reserva semanal (desafio final da aula 5)

- **Quem fez:** subagente planejador, contexto separado, 18/12 · **Aprovação:** agente, por delegação expressa do aluno ("tome as decisões"). As 2 perguntas viraram decisões na SPEC.

## Plano
`criarSerieSemanal(reservas, pedido, agora)` em `src/reservas.js`: valida `semanas` (inteiro de 1 a 20) → laço de i = 0 a semanas-1 somando i·7·24 h →
`criarReserva([...reservas, ...criadas], ocorrência, agora)` (ids sequenciais, regras da SPEC-001 sem cópia, array recebido intacto).
No primeiro status ≠ 201, devolve o erro (tudo ou nada); 409 com prefixo "Em DD/MM/AAAA, " (helper `data()`, fuso -03:00).
Rota `POST /reservas/semanal` em `src/app.js`, antes do match de cancelar; no 201 faz `push(...reservas)` e responde `{ serie, reservas }`.
Conflito entre ocorrências da própria série não acontece (7 dias de distância, no máximo 4 h), mas o array de trabalho o cobriria.

| Critério | Teste |
|---|---|
| CA-1 | 4 semanas desde 01/12 → 201, 01/08/15/22, ativas, mesmo `serie` = id da 1ª; array original intacto; HTTP |
| CA-2 | lab-1 ocupado em 15/12 → 409 "15/12/2026", nada criado; HTTP: GET não muda |
| CA-3 | `semanas` 0, 21, 2.5, "4", ausente → 400 "1 a 20 semanas"; 20 → 201 (mutação `>` → `>=`) |
| CA-4 | 1ª ocorrência no passado → 400 "passado", nada criado |
| CA-5 | cancelada em 15/12 não bloqueia → 201 com 4 (mutação no filtro) |
| Borda 5 | 14h às 18h01 → 400 "4 horas" |

## Ordem dos passos
1. CA-3 e esqueleto · 2. CA-1 · 3. CA-2 · 4. CA-4, CA-5 e borda das 4 h · 5. Rota e HTTP · 6. SPEC: situação.
