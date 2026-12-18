# L-03 · Desfazer a mutação com git checkout apagou a correção que ainda não estava commitada

- **Data e lab:** 18/12, Lab 1 (passo 5)
- **Ferramenta e modelo:** Claude Code, Opus 5.5

**O que aconteceu (com evidência):** depois de trocar `<` por `<=` para provar a borda do CA-3, o agente rodou `git checkout -- src/reservas.js` para desfazer. A correção do CA-3 ainda não estava commitada e foi apagada junto: o `npm test` seguinte mostrou `fail 1` no "CA-3: reserva que começa no passado devolve 400". A linha foi reaplicada à mão.

**Esperado:** desfazer só a mutação.

**Por que aconteceu:** `git checkout` volta ao último commit, e o último commit ainda não tinha a correção.

**Sugestão:** commitar antes de mutar; desfazer a mutação editando a linha ou com `git stash` depois do commit.

**Virou regra?** sim: `AGENTS.md`, "Nunca faça" (PR #2). No Lab 3 e no Lab 4 a mutação já foi feita depois do commit.
