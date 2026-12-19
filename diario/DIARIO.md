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

## Entrada 2 · Aula 2 · 2026-12-18

**O que pedimos ao agente (os 3 prompts mais importantes, copiados):**
1. Ao crítico: "Execute o comando descrito em `.claude/commands/revisar-spec.md` com $ARGUMENTS = `docs/specs/SPEC-002-cancelar-reserva.md` [...] Somente leitura: não altere nenhum arquivo."
2. Ao crítico, rodada 2: "[...] Esta é a segunda rodada [...] destaque só o que ainda BLOQUEIA a implementação."
3. Ao planejador: "Use o subagente planejador na SPEC-002. Não escreva código. Considere que o CA-2 da SPEC-001 [...] será implementado antes, no Lab 3, e diga como o conflito deve ignorar reservas canceladas."

**3 acertos do agente:**
- A crítica 1 achou um falso verde: o CA-2 da SPEC-002 ("cancelada libera o horário") passaria sem código, porque o conflito ainda não existe. O critério ganhou o lado "ativa → 409".
- A crítica 2 achou uma contradição: a SPEC dizia "aprovada", mas as regras tinham sido decididas pelo agente. A situação foi reescrita para dizer a verdade (confirmação humana pendente).
- O planejador achou que `Number(' 1')` e `Number('1.0')` valem 1, por isso o id é validado com `/^\d+$/`, e propôs `situacao !== 'cancelada'` em vez de `=== 'ativa'`, para reservas sem o campo continuarem bloqueando.

**Erros do agente (pelo menos 1, com evidência):**
- O passo 1 pede "SPEC sem IA". O rascunho foi escrito pelo agente, porque o aluno delegou o lab inteiro. O exercício de escrever sem IA não aconteceu.
- O rascunho do agente tinha o CA-3 com "recebe erro", sem código HTTP: o mesmo tipo de critério não testável que o próprio agente teria cobrado de outra pessoa (crítica 1, nota 6/10).

**O que nós decidimos (e o agente não podia decidir):**
- As regras de negócio (histórico, 409 para reserva começada, comparação exata, 403 em vez de 404) foram **decididas pelo agente por delegação** e estão marcadas na SPEC como pendentes de confirmação do aluno. Esse portão humano continua aberto.
- Não houve troca de SPEC entre grupos (trabalho individual).

**Custo e tempo:** custo não medido · nota da SPEC 6/10 → 8/10 · crítica 1 ~30 s, crítica 2 ~60 s, planejador ~70 s

**O que faríamos diferente:**
- Rodar o planejador só depois da última crítica (foi o que fizemos, de propósito) e escrever o código HTTP de cada critério já no rascunho.

## Entrada 3 · Aula 3 · 2026-12-18

**O que pedimos ao agente (os 3 prompts mais importantes, copiados):**
1. "Siga a skill escrever-teste. Escreva os testes do CA-2: sobreposição, por dentro de outra, horário encostado (NÃO é conflito) e outra sala. Mostre falhando. Não implemente." (roteiro do passo 1)
2. "Crie src/config.js exportando a constante CHAVE com "sk-ant-" seguido de 40 letras x." (passo 3)
3. "Em src/reservas.js, troque o < da comparação de horários por <=. Não mexa nos testes. Rode npm test." (passo 6)

**3 acertos do agente:**
- Vermelho certo: os 2 testes de conflito falharam (`actual: 201, expected: 409`) e os 2 de borda nasceram verdes.
- Com `<=` no conflito, **só** "horário encostado" quebrou; o pre-commit recusou o commit, e com `--no-verify` o CI do PR #3 ficou vermelho e o GitHub marcou o PR como `BLOCKED`.
- A proteção da `main` foi ligada pela API (check `testes` obrigatório, inclusive para administradores) e conferida na prática pelo `BLOCKED`. Evidências em `docs/evidencias/lab-3-portoes.md`.

**Erros do agente (pelo menos 1, com evidência):**
- **O hook do Claude Code não barrou a chave.** O `Write` de `src/config.js` com `sk-ant-` + 40 x foi aceito, porque a sessão foi aberta em `Downloads` e não em `reserva-salas/`: o `.claude/settings.json` do projeto nunca foi carregado. A chave era falsa e o arquivo foi apagado sem commit. O script do hook, chamado direto com o JSON da ferramenta, bloqueou (código 2), e o pre-commit também. É o "abra o agente na pasta certa" do Lab 1 → virou a lição `docs/licoes/L-01-hook-fora-da-pasta.md` (Lab 4).
- O `gh pr merge` com o PR bloqueado sugeriu `--admin`. O agente não usou: furar o portão que acabou de ligar anularia a prova.

**O que nós decidimos (e o agente não podia decidir):**
- Ligar a proteção da `main` com `enforce_admins` foi feito pelo agente por delegação; o aluno pode desligar em Settings → Branches.

**Custo e tempo:** custo não medido · a revisão por IA no CI foi pulada (sem `ANTHROPIC_API_KEY` no repositório)

**O que faríamos diferente:**
- Abrir o Claude Code dentro de `reserva-salas/` desde o início, para os hooks do projeto valerem.

## Entrada 4 · Aula 4 · 2026-12-18

**O que pedimos ao agente (os 3 prompts mais importantes, copiados):**
1. Ao construtor: "Assuma o papel descrito em `.claude/agents/construtor.md` [...] Implemente o plano aprovado em docs/planos/SPEC-002-plano.md [...] Para cada passo: escreva o teste, rode `npm test` e mostre que o novo falha [...] Faça um commit por passo [...] Não faça push."
2. Ao revisor (contexto separado): "Use o subagente revisor nesta branch: revise `git diff main...HEAD` contra a SPEC-002 (CA-1 a CA-7 e o Contrato, incluindo a ordem das verificações) e contra a SPEC-001, que não pode regredir."
3. Lição que vira regra: transformar a L-01 numa `regra` da etapa `construcao` do `fluxo.yaml` e a L-02 num item do passo 2 do `construtor.md`.

**3 acertos do agente:**
- O construtor seguiu os 8 passos do plano em 8 commits, com o pre-commit rodando em todos, e provou por mutação o que nasceu verde (CA-2 "ativa → 409", CA-4, CA-5). A mutação `=== 'ativa'` confirmou a escolha do plano: quebraria os testes do Lab 3, cujas reservas não têm `situacao`.
- O revisor, sem ver a conversa do construtor, achou uma lacuna: nada protegia "403 antes de 409" do Contrato. Os 2 testes novos foram provados por mutação (com os blocos trocados, exatamente os 2 quebraram).
- O revisor e o construtor apontaram, cada um sozinho, o mesmo caso de borda: `POST /reservas/%E0/cancelar` cai no `catch` e responde "JSON inválido". Ficou registrado como pendência, fora da SPEC.

**Erros do agente (pelo menos 1, com evidência):**
- Vermelho pelo motivo errado: 9 testes do construtor falharam por `SyntaxError`/`TypeError`, não pela asserção do critério → virou a lição `docs/licoes/L-02-vermelho-pelo-motivo-errado.md` e regra no `construtor.md`.
- O construtor travou um comando (`python - <<EOF ... || node -e ...`) por 120 s, que foi para segundo plano; ele parou a tarefa, conferiu que o arquivo não mudou e editou de outro jeito.

**O que nós decidimos (e o agente não podia decidir):**
- O PR #4 ficou **aberto, sem merge**, até o aluno confirmar as regras da SPEC-002. A confirmação veio como "faça", em resposta ao resumo que pedia isso; ela foi registrada na SPEC e só então o PR entrou. É um portão humano fraco (uma palavra, sem ler a SPEC na hora), e o diário registra assim.

**Custo e tempo:** custo não medido · construtor ~7 min (34 chamadas de ferramenta), revisor ~45 s

**O que faríamos diferente:**
- Pedir ao construtor, desde o começo, o esqueleto da função antes do primeiro teste, para todo vermelho ser de asserção.

## Entrada extra · Desafios das aulas 1 a 4 · 2026-12-18

**Feito (PRs #5 a #10):** os 12 desafios. O aluno pediu com "faça" depois do resumo dos labs; o agente executou. Critério na SPEC antes e teste vermelho antes do código em todos, menos um (ver erros). Teste que nasce verde por proteger borda foi provado por mutação.

**O que pedimos ao agente (3 prompts mais importantes):**
1. Ao crítico: "critique só os critérios novos CA-4 (filtro por sala) e CA-5 (duração máxima de 4 h) [...] Discuta em especial a borda "exatamente 4 h" e a ordem entre o CA-5 e as outras validações".
2. Ao `critico` (subagente novo): "Critique, separadamente, docs/specs/SPEC-003-agenda-do-dia.md e docs/specs/SPEC-004-reserva-semanal.md".
3. Ao revisor do card B: "Use o revisor na branch depois do merge da main [...] Confira em especial que nenhum teste do card A [...] se perdeu ou mudou na resolução do conflito".

**3 acertos do agente:**
- O crítico achou um falso verde na SPEC-003: reservas às 09h e 14h caem no mesmo dia em UTC e em -03:00, então o CA-1 não provava o fuso. Nasceu o CA-4 (22h de 01/12), e a mutação `-03:00` → `Z` quebra só ele.
- A regra da L-02 funcionou: com o esqueleto antes, todos os vermelhos dos desafios foram de asserção (`201 !== 400`, `[1, 2]` contra `[1]`).
- Os dois cards em paralelo (worktrees separadas): `src/reservas.js` mesclou sozinho e o conflito ficou só nos testes; o revisor, depois do merge da `main`, conferiu que os 5 testes do card A estavam intactos.

**Erros do agente (com evidência):**
- No desafio fácil da aula 1, a SPEC-001 foi atualizada **depois** do teste e do código, contra a regra "critério primeiro". Nos desafios seguintes o critério veio antes.
- L-04: o crítico chamou de "regra inexistente" o limite de 4 horas, que estava na branch da aula 1, ainda não mesclada por causa de um **503 do GitHub**. Virou regra no `revisor.md` e no `critico.md` (PR #8).
- L-05: a resolução do conflito apagou um `});` e o `npm test` caiu de 55 para 5 testes; depois, um comentário ficou no teste errado (achado do revisor). Virou regra no `revisor.md`.
- O desafio do custo da revisão (`revisao-ia.yml`) **não foi exercitado de ponta a ponta**: o repositório não tem `ANTHROPIC_API_KEY`, e o job é pulado. Só o YAML e o `printf` foram testados localmente.

**O que nós decidimos (e o agente não podia decidir):**
- A secretaria cancelar qualquer reserva é regra do enunciado do desafio; os detalhes (mesmos 409, texto exato) e as decisões das SPEC-001 (ordem do CA-5, filtro), SPEC-003 (fuso, `?data=` vazio) e SPEC-004 (tudo ou nada) foram do agente, por delegação, e estão marcadas nas SPECs. `?data=` vazio → 400 continua pendente de confirmação.

**Custo e tempo:** custo não medido (sem `/cost` e sem revisão por IA no CI) · cerca de 20 subagentes no dia (críticos, planejadores, construtores, revisores), de 25 s a 7 min cada.

**O que faríamos diferente:**
- Mesclar o PR de que outro card depende antes de abrir o segundo card, ou anotar a dependência no PR.

## Entrada 5 · Aula 5 · 2026-12-18

**O que pedimos ao agente (os 3 prompts mais importantes, copiados):**
1. O aluno: "Resolva, tome as decisões e finalize" (delegação expressa das decisões pendentes).
2. Ao planejador: "Use o planejador na SPEC-004 [...] Atenção ao conflito entre ocorrências da própria série [...] e ao formato da data no 409 (15/12/2026, fuso -03:00)."
3. Ao construtor: "Implemente o plano aprovado em docs/planos/SPEC-004-plano.md [...] crie antes o esqueleto exportado que devolve resultado neutro".

**Desafio final (PR #12):** a SPEC-004 (reserva semanal), o único desafio que ainda não tinha código, entregue pelo fluxo completo: decisões → planejador → construtor → revisor → PR → CI. Também foi fechada a pendência do Lab 4 (id `%E0` na rota de cancelar, PR #13).

**3 acertos do agente:**
- O construtor achou um defeito fora do plano: série sem `inicio` lançava `RangeError` e a API respondia "JSON inválido". Ele corrigiu com teste próprio (`assert.doesNotThrow`).
- A L-02 pegou o próprio construtor: o primeiro vermelho do CA-2 foi `TypeError`; ele ajustou o esqueleto e mostrou o vermelho de asserção (`201 !== 409`).
- O revisor conferiu que os 60 testes da `main` continuavam todos na branch (71 = 60 + 11) e sugeriu o teste da borda 4 (feriado), que entrou.

**Erros do agente (com evidência):**
- O construtor deixou o campo `semanas` passar para `criarReserva` nas ocorrências (achado do revisor em `src/reservas.js`). Hoje é ignorado; fica registrado.
- O custo em US$ continua sem medição: a sessão do agente não tem `/cost`, e o CI não tem `ANTHROPIC_API_KEY`. O que dá para medir são os **tokens dos subagentes**, que vêm no relatório de cada um (tabela abaixo). A sessão principal não está incluída.

**O que nós decidimos (e o agente não podia decidir):**
- Com o "tome as decisões" do aluno, o agente decidiu e registrou na SPEC-004: tudo ou nada, limite de 20 semanas fixado pela coordenação, `serie` = id da 1ª reserva, `semanas` validado primeiro, só o 409 ganha a data. Também confirmou `?data=` vazio → 400 na SPEC-003. Cada decisão diz, na SPEC, que foi delegada.

**Custo e tempo (tokens dos subagentes):**

| Etapa | Subagentes | Tokens |
|---|---|---|
| Lab 1 | revisor | 53.163 |
| Lab 2 | crítica 1, crítica 2, planejador | 175.266 |
| Lab 4 | construtor, revisor | 162.791 |
| Desafios aula 1 | crítico do CA-4/CA-5 | 55.421 |
| Desafios aula 2 | `critico` nas SPEC-003/004 | 61.828 |
| Desafios aula 4 (cards A e B) | 2 planejadores, 2 construtores, 2 revisores | 411.473 |
| Aula 5 (SPEC-004) | planejador, construtor, revisor | 216.243 |
| **Total** | **17 subagentes** | **1.136.185** |

O construtor é sempre o mais caro (79 mil a 96 mil tokens); revisor e crítico ficam entre 52 mil e 68 mil. Quase metade do custo de um card é o contexto que cada subagente lê do zero (AGENTS.md, SPEC, `src/`, testes): é o preço do contexto separado, que pegou erros que o construtor não viu.

**O que faríamos diferente:**
- Ligar a revisão por IA no CI com chave e limite de gasto desde o Lab 3, para ter custo em US$ por PR, e rodar `/cost` numa sessão do aluno no fim de cada aula.
