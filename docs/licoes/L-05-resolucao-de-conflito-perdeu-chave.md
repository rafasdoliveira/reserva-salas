# L-05 · "Manter os dois lados" do conflito apagou um `});` e os arquivos de teste não carregaram

- **Data e lab:** 18/12, desafio difícil da aula 4 (dois cards em paralelo)
- **Ferramenta e modelo:** Claude Code, Opus 5.5

**O que aconteceu (com evidência):** os cards A (CA-8) e B (SPEC-003) acrescentaram testes no fim de `test/app.test.js` e `test/reservas.test.js`. No merge, o agente resolveu apagando só as marcas (`<<<<<<<`, `=======`, `>>>>>>>`). O git tinha deixado o `});` final, que era igual nos dois lados, **fora** do bloco de conflito; sem ele, o último teste do card B ficou aberto. O `npm test` rodou **5 testes** em vez de 60, com `SyntaxError: Unexpected end of input`. Ao corrigir, o agente ainda deixou o comentário do CA-8 dentro do teste CA-4 (achado 1 do revisor no PR #10).

**Esperado:** a resolução manter os dois blocos inteiros, com 60 testes (55 do B + 5 do A).

**Por que aconteceu:** resolução mecânica, sem ler o resultado. O `fail 2` parecia pequeno; o sinal real era o total de testes cair de 55 para 5.

**Sugestão:** depois de resolver um conflito em teste, conferir que o **total** de testes é a soma dos dois lados e que os títulos da `main` estão todos na branch (`git show origin/main:test/x.js`).

**Virou regra?** sim: `.claude/agents/revisor.md`, passo 7 (commit deste PR).
