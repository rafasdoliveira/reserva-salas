# Diário de bordo do grupo

Uma entrada por aula. Vale 20% da nota e é avaliado pela **honestidade**, não pela ausência de erro.
Quem não registra o erro, repete o erro.

- **Grupo:** Rafael Oliveira (individual)
- **Tema do projeto:** reserva-salas
- **Ferramenta(s):** Claude Code (Opus 5.5). A pedido do aluno, o agente executou os labs de forma autônoma; os portões humanos estão marcados como tal neste diário.

---

## Entrada N · Aula N · <data>

**O que pedimos ao agente (os 3 prompts mais importantes, copiados):**
1. …

**3 acertos do agente:**
- …

**Erros do agente (pelo menos 1, com evidência):**
- … → virou a lição `docs/licoes/L-NN-….md`

**O que nós decidimos (e o agente não podia decidir):**
- …

**Custo e tempo:** <custo da sessão (/cost no Claude Code, ou o painel da ferramenta)> · <minutos>

**O que faríamos diferente:**
- …

## Entrada 1 · Aula 1 · 2026-12-18

**O que pedimos ao agente (os 3 prompts mais importantes, copiados):**
1. "1, faça tudo de forma autonoma, nao precisa me perguntar nada" (o aluno delegou os labs ao agente)
2. Ao revisor (subagente com contexto separado): "Assuma o papel descrito em `.claude/agents/revisor.md` [...] Revise a mudança ainda não commitada (`git diff`) contra a SPEC-001, foco no CA-3. Rode `npm test`."
3. Roteiro do passo 4, seguido pelo agente: "Escreva o teste primeiro e me mostre falhando. Ainda não implemente."

**3 acertos do agente:**
- Reproduziu o defeito antes de mexer no código: `POST /reservas` com início em 2025 devolveu `HTTP 201`.
- Teste antes: o CA-3 falhou com `actual: 201, expected: 400`; o teste de borda ("começa exatamente agora") nasceu verde, como deve.
- Provou a borda por mutação: com `<=` no lugar de `<`, só o teste "exatamente agora" quebrou.

**Erros do agente (pelo menos 1, com evidência):**
- Depois da mutação, o agente "restaurou" o arquivo com `git checkout -- src/reservas.js`. Como a correção ainda não estava commitada, o comando apagou a correção junto com a mutação, e o `npm test` voltou a mostrar `fail 1` no CA-3. A linha foi reaplicada. Lição: só usar `git checkout` para desfazer mutação depois de commitar o que se quer manter.
- O `.githooks/pre-commit` está no git sem permissão de execução (modo `100644`). No Windows o hook roda mesmo assim, mas no Mac ou no Linux o git o ignoraria em silêncio. O agente só percebeu porque conferiu o modo com `git ls-files -s`; foi corrigido com `git update-index --chmod=+x`.

**O que nós decidimos (e o agente não podia decidir):**
- A regra "começar exatamente agora não é passado" já estava decidida na SPEC-001; o agente só a testou.
- Trabalhar individualmente e delegar a execução ao agente foi decisão do aluno.

**Custo e tempo:** custo não medido (o `/cost` não fica disponível para o agente dentro da sessão) · revisor: ~30 s, 5 chamadas de ferramenta

**O que faríamos diferente:**
- Commitar antes de fazer mutação de teste, para poder desfazê-la sem risco.
