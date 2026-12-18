# Lab 3 · evidências dos portões (2026-12-18)

## Hook do Claude Code (script recebendo o JSON do Write de `src/config.js` com `sk-ant-` + 40 x), código de saída 2
```
Bloqueado: possível segredo.
- chave da Anthropic no conteúdo
- chave de API no conteúdo
Use variável de ambiente ou cofre; segredo nunca vai para o repositório.
```

## Pre-commit recusando a mesma chave no stage
```
Bloqueado: possível segredo.
- chave da Anthropic no que vai ser commitado
- chave de API no que vai ser commitado
Use variável de ambiente ou cofre; segredo nunca vai para o repositório.
```

## Pre-commit recusando `.env` (`SENHA=123`, `git add -f .env`)
```
Bloqueado: possível segredo.
- arquivo sensível no commit: .env
Use variável de ambiente ou cofre; segredo nunca vai para o repositório.
```

## Bug proposital barrado pelo CI (passo 6)
Troca de `<` por `<=` no conflito. Localmente, `npm test` quebrou **só** "CA-2: horário encostado (16h às 18h) não é conflito",
e o pre-commit recusou o commit ("Testes falhando: commit bloqueado."). Com `git commit --no-verify` e push, o check `testes`
do PR #3 falhou (https://github.com/rafasdoliveira/reserva-salas/actions/runs/50372718759/job/155403548368) e o GitHub marcou o PR como `BLOCKED`: a proteção da `main` exige o check `testes`,
inclusive para administradores. O bug foi desfeito com `git revert`, para o histórico guardar a prova.
