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
