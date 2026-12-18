# L-02 · O teste "falhou antes", mas por TypeError e não pela asserção do critério

- **Data e lab:** 18/12, Lab 4 (passos 2 a 6)
- **Ferramenta e modelo:** Claude Code, Opus 5.5 (subagente construtor)

**O que aconteceu (com evidência):** o construtor mostrou vermelho em todos os passos, mas em 9 testes o vermelho foi `SyntaxError: ... does not provide an export named 'cancelarReserva'` ou `TypeError: Cannot read properties of undefined (reading 'status')`. O teste do 403 (CA-3), por exemplo, nunca falhou num `assert.equal(r.status, 403)`; falhou porque a função ainda devolvia `undefined`.

**Esperado:** o vermelho mostrar a asserção do critério (`actual: 200, expected: 403`), que prova que o teste enxerga o comportamento que vai cobrar.

**Por que aconteceu:** a regra do `construtor.md` só pedia "mostre que o teste novo falha". Qualquer falha contava.

**Sugestão:** o vermelho só vale se for a asserção do critério. Falha de import ou `TypeError` não conta: crie primeiro o esqueleto (função exportada que devolve um resultado neutro) e rode de novo.

**Virou regra?** sim: `.claude/agents/construtor.md`, passo 2 (commit deste PR).
