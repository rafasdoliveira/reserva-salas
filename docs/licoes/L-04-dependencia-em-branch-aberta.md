# L-04 · O crítico disse que uma regra "não existe" porque ela estava numa branch ainda não mesclada

- **Data e lab:** 18/12, desafios da aula 2
- **Ferramenta e modelo:** Claude Code, Opus 5.5 (subagente `critico`)

**O que aconteceu (com evidência):** a SPEC-004 citava "o limite de 4 horas (CA-5)" da SPEC-001. O crítico respondeu: "a SPEC-001 só tem CA-1 a CA-3, e `criarReserva` não limita a duração. Isso é regra nova sem dono" (`docs/revisoes/SPEC-003-004-critico.md`). O CA-5 existia, mas na branch `desafios/aula-1`: um 503 do GitHub atrasou o PR, e a branch da aula 2 saiu da `main` sem ele.

**Esperado:** o achado dizer "depende do CA-5, que está na branch `desafios/aula-1`, ainda não mesclada", e não "não existe".

**Por que aconteceu:** quem julga lê só a branch em que está. Dois cards em paralelo fazem uma referência válida parecer inventada.

**Sugestão:** antes de afirmar que algo não existe, o revisor (e o crítico) procura nas branches abertas (`git branch -a`, `git log --all -S`) e, se achar, registra a dependência em vez de bloquear.

**Virou regra?** sim: `.claude/agents/revisor.md`, passo 6, e o mesmo item no `critico.md` (commit que cita a L-04).
