# SPEC-002 · crítica 2 (/revisar-spec, depois das decisões)

- **Data:** 2026-12-18 · **Quem rodou:** subagente com contexto separado, somente leitura · **Nota:** 8/10 (era 6/10)

## O que ainda bloqueava
1. **"Aprovada" com decisões pendentes de pessoa:** o cabeçalho dizia "aprovada" e os Riscos diziam "para o aluno confirmar". → A situação agora diz a verdade: aprovada pelo agente por delegação, confirmação humana pendente.
2. **Pré-requisito:** o CA-2 da SPEC-001 ainda é TODO; implementar a SPEC-002 antes dele é o falso verde da rodada 1. → Já estava na SPEC: implementação no Lab 4, depois do Lab 3.

## Ajustes não bloqueantes incorporados
- Palavra-chave de cada mensagem fixada (`prof.ana`, id, "começou", "cancelada", "responsavel"), para o teste usar `assert.match`.
- CA-3 "continua ativa" verificado por `GET /reservas`.
- id só com dígitos (`parseInt('1abc')` daria 1 e cancelaria a reserva errada).
- `responsavel` que não é texto (`123`) é 400 do CA-7, e não "JSON inválido" vindo do `catch`.
- Função pura: devolve cópia cancelada; o `app.js` troca na lista.
- Risco registrado: a SPEC-001 aceita `responsavel` só com espaços.
