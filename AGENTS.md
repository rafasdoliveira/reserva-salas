# reserva-salas · instruções para agentes de IA

Este arquivo é o contexto do projeto para qualquer agente (Claude Code, Copilot, Gemini CLI, Codex, Aider…).
Mantenha-o curto, verdadeiro e atualizado: contexto velho ensina o agente a errar.

## O que é
API HTTP para reservar salas da faculdade e acabar com o conflito de horário.
Especificações em `docs/specs/`. **Nenhum código sem SPEC; nenhum critério sem teste.**

## Stack e comandos
- Node.js 20+, JavaScript com ES modules. **Sem dependências externas.**
- Testes: `npm test` (usa `node:test`, nativo do Node)
- Rodar: `npm start` e abrir http://localhost:3000/salas
- Procurar segredo nos arquivos: `npm run segredos`

## Estrutura
- `src/reservas.js`: regras de negócio, funções puras (recebem `agora` como parâmetro)
- `src/app.js`: camada HTTP, sem regra de negócio
- `src/salas.js`: dados das salas
- `test/`: um arquivo de teste por módulo; cada teste cita o critério (`CA-1: …`)
- `docs/specs/`: SPECs; `docs/licoes/`: lições aprendidas; `diario/`: diário de bordo do grupo

## Como trabalhar
1. Leia a SPEC da tarefa. Se algo estiver ambíguo, pergunte antes de codar.
2. Proponha o plano antes de alterar arquivos.
3. Escreva o teste do critério primeiro e mostre que ele **falha**.
4. Implemente o mínimo para passar. Rode `npm test` inteiro.
5. Mostre o diff e explique as decisões em português.

## Convenções do grupo
- Mensagem de erro diz o que aconteceu e o que fazer: siga a skill `mensagem-de-erro` (`.claude/skills/`).
- Comentário de regra cita o critério e explica a borda: `// CA-3 (SPEC-001): ... por isso < e não <=.`
- Uma branch e um PR por SPEC ou critério (`feat/ca-2-conflito`, `docs/spec-002-...`). Commit cita o critério.
- Teste de borda que nasce verde é provado por mutação (troque `<` por `<=` e veja só ele quebrar), depois desfaça.
- Decisão de regra de negócio tomada por agente fica marcada na SPEC como pendente de confirmação humana.

## Nunca faça
- Alterar ou apagar um teste para ele passar. Se o teste parece errado, pare e pergunte.
- Desfazer mutação com `git checkout`/`git restore` antes de commitar a correção: o comando apaga as duas (Lab 1). Commite antes, ou desfaça editando a linha.
- Instalar dependência sem pedir.
- Gravar segredo, senha ou chave em arquivo. Use variável de ambiente.
- Mexer em `.github/` ou `.claude/settings.json` sem pedir.
- Implementar o que está em "Fora de escopo" na SPEC.
