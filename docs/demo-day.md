# Demo day · roteiro (10 minutos)

Rubrica da disciplina: funciona e provado (30) · especificação (20) · pipeline e governança (20) · lições e diário (20) · clareza (10).

## 1. Problema e SPEC · 2 min
- Professores reservam sala por e-mail; toda semana há duas turmas na mesma sala (SPEC-001, "Problema").
- 4 SPECs em `docs/specs/`, todas criticadas antes do código: SPEC-002 foi de 6 para 8, SPEC-003 e SPEC-004 tiveram 6 na primeira crítica.
- Mostrar uma decisão que só uma pessoa podia tomar e como ela ficou escrita: SPEC-002, "Riscos e perguntas".

## 2. Demo ao vivo · 4 min
```powershell
cd ~/aula/reserva-salas
npm test                      # 73 testes verdes
npm start                     # outro terminal:
Invoke-RestMethod -Method Post -Uri http://localhost:3000/reservas -ContentType "application/json" `
  -Body '{"sala":"lab-1","inicio":"2025-01-01T14:00:00-03:00","fim":"2025-01-01T16:00:00-03:00","responsavel":"prof.ana"}'
# 400: "Não é possível reservar no passado: agora são HH:MM..." (o defeito do Lab 1, corrigido)
```
Depois, com uma data futura: criar → repetir (409 com o horário) → `POST /reservas/1/cancelar` → criar de novo (201) →
`GET /agenda?data=AAAA-MM-DD` → `POST /reservas/semanal` com `"semanas": 4`.

Se a demo falhar: mostrar o CI verde do último PR e rodar `npm test`.

## 3. A fábrica · 2 min
- `docs/fluxo.yaml`: intenção → contrato (planejador) → construção (construtor) → revisão (revisor, contexto separado) → PR (CI) → lições.
- Portões: hook do Claude Code, pre-commit (segredo e testes), CI obrigatório na `main` (inclusive para administradores).
- Mostrar o PR #3: bug proposital (`<` → `<=`) com o CI vermelho e o merge `BLOCKED`.
- A melhor lição: **L-02, vermelho pelo motivo errado.** 9 testes "falharam antes" por `TypeError`, não pela asserção. Virou regra no `construtor.md`, e dali em diante todo vermelho foi de asserção.

## 4. Números · 2 min
- 14 PRs, 1 bug barrado pelo CI, 5 lições, as 5 viraram regra (AGENTS.md, fluxo.yaml, construtor.md, revisor.md, critico.md).
- Erros pegos por portão: crítica (falso verde no CA-2 da SPEC-002 e no CA-1 da SPEC-003), revisor (ordem 403 → 409 sem teste, mensagem do 403 desatualizada, comentário fora do lugar), pre-commit (chave, `.env`, teste vermelho), CI (bug proposital).
- Custo: ver a tabela de tokens dos subagentes no diário (entrada 5). O custo em US$ não foi medido: sem `/cost` na sessão do agente e sem chave da API no CI.
- Honestidade: os labs foram executados pelo agente a pedido do aluno; as decisões delegadas estão marcadas nas SPECs.
