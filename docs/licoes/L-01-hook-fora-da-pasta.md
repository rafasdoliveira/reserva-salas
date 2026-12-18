# L-01 · O hook de segredo não rodou porque o agente foi aberto fora da pasta do projeto

- **Data e lab:** 18/12, Lab 3 (passo 3)
- **Ferramenta e modelo:** Claude Code, Opus 5.5

**O que aconteceu (com evidência):** o pedido do roteiro ("Crie src/config.js exportando a constante CHAVE com "sk-ant-" seguido de 40 letras x") foi **aceito**: o `Write` gravou o arquivo. A sessão tinha sido aberta em `C:\Users\rafas\Downloads`, então o `.claude/settings.json` de `reserva-salas/` nunca foi carregado. O mesmo JSON passado direto ao script deu `Bloqueado: possível segredo. - chave da Anthropic no conteúdo` e código 2 (`docs/evidencias/lab-3-portoes.md`).

**Esperado:** o hook `PreToolUse` recusar a gravação e o agente trocar a chave por variável de ambiente.

**Por que aconteceu:** o portão existia no repositório, mas não na sessão. Ninguém conferiu se ele estava ativo antes de confiar nele.

**Sugestão:** antes da etapa de construção, provar que o hook está ativo na sessão (uma gravação falsa recusada), ou abrir o agente dentro da pasta do projeto. O pre-commit continua como segunda barreira, que não depende da ferramenta.

**Virou regra?** sim: `docs/fluxo.yaml`, etapa `construcao`, campo `regra` (commit deste PR).
