# SPEC-003 e SPEC-004 · crítica com o subagente `critico` (desafio difícil da aula 2)

- **Data:** 2026-12-18 · contexto separado, somente leitura · **Notas:** SPEC-003 6/10 · SPEC-004 6/10

## SPEC-003
- **Bloqueio:** o "dia" é no fuso da faculdade ou em UTC? Define o filtro do CA-1. → decidido: -03:00, e entra no dia em que começa.
- **Falso verde:** reservas às 09h e 14h caem no mesmo dia em UTC e em -03:00; o CA-1 não prova a regra. → CA-4 (22h de 01/12).
- O título prometia "por sala" sem parâmetro de sala → título ajustado e "pedir uma sala só" foi para fora de escopo.
- Data inexistente (`2026-02-30`) não era coberta → entrou no CA-3.

## SPEC-004
- **A borda 5 citava uma regra que não existe** (limite de 4 horas, CA-5 da SPEC-001). Na verdade ela existe, mas na branch dos desafios da aula 1, que ainda não foi mesclada: o crítico leu a `main`. → virou a lição L-04.
- Faltava o contrato do `POST /reservas/semanal` e o formato da data no 409 → seção Contrato.
- Primeira ocorrência no passado e série sobre reserva cancelada não viraram CA → CA-4 e CA-5.
- Tudo ou nada e o limite de 20 semanas continuam como perguntas para a coordenação (não bloqueiam: não há código nesta entrega).
