# SPEC-004 · Reservar a mesma sala toda semana

- **Situação:** implementada (desafio final da aula 5, branch `feat/spec-004-reserva-semanal`, CA-1 a CA-5 com teste, CA-1 e CA-2 também pela API) · decisões tomadas pelo agente, por delegação expressa do aluno em 18/12/2026 ("tome as decisões")
- **Dono:** coordenação do curso

## Problema
Uma disciplina semestral ocupa a mesma sala no mesmo horário por 16 a 20 semanas. Hoje o professor faz
uma reserva por semana; ele esquece algumas, e outra turma pega a sala no meio do semestre.

## Quem usa
Professores, no começo do semestre (cerca de 80 pedidos em duas semanas).

## Critérios de aceite
- **CA-1** · Dado o lab-1 livre às terças das 14h às 16h, quando peço `POST /reservas/semanal` de 01/12/2026 por 4 semanas,
  então recebo 201 com 4 reservas (01, 08, 15 e 22/12), todas ativas e com o mesmo `serie`.
- **CA-2** · Dado o lab-1 ocupado em 15/12 das 15h às 17h, quando peço a série acima, então recebo 409 citando 15/12
  e **nenhuma** das 4 reservas é criada (tudo ou nada).
- **CA-3** · Dado um pedido com `semanas` 0, 21 ou que não é inteiro, quando peço a série, então recebo 400 com uma mensagem
  que contém "1 a 20 semanas".

- **CA-4** · Dado a primeira ocorrência antes de agora, quando peço a série, então recebo 400 com "passado" e nenhuma reserva é criada.
- **CA-5** · Dado uma reserva **cancelada** no lab-1 em 15/12 das 14h às 16h, quando peço a série de 4 semanas, então recebo 201 com 4 reservas.

## Contrato
`POST /reservas/semanal` com `{ "sala", "inicio", "fim", "responsavel", "semanas" }` (`semanas` inteiro, não texto) →
201 com `{ "serie": <id>, "reservas": [ … ] }`. O 409 cita a **primeira** data em conflito no formato `15/12/2026`.

## Casos de borda (levantados antes de qualquer código)
1. Exatamente 20 semanas: aceito (o limite é "mais de 20").
2. A primeira ocorrência no passado: 400, como o CA-3 da SPEC-001; as outras não salvam a série.
3. Conflito em só uma das semanas: tudo ou nada (CA-2), e a mensagem diz qual data conflita.
4. Feriado ou recesso no meio da série: o sistema não conhece feriados; a série cria a reserva mesmo assim.
5. Cada ocorrência respeita as regras da SPEC-001, inclusive o limite de 4 horas (CA-5, mesclado no PR #5).

## Fora de escopo
**Este é o ponto da SPEC.** Não entra agora: cancelar a série inteira de uma vez (cada ocorrência se cancela pela SPEC-002),
editar o horário da série, recorrência diferente de semanal (quinzenal, mensal, "toda terça e quinta"), calendário de feriados,
série sem data de fim, reserva parcial que pula as semanas em conflito, horário de verão.

## Riscos e perguntas
Decididas em 18/12/2026 (agente, por delegação expressa do aluno):
- **Tudo ou nada (CA-2): mantido.** Criar só parte da série deixaria o professor com um semestre furado sem perceber; com o 409 citando a data, ele escolhe outro horário ou outra sala e pede de novo.
- **Limite de 20 semanas: é da coordenação** (dona desta SPEC), igual para todos os cursos. Um semestre tem cerca de 18 semanas; 20 dá folga sem permitir série sem fim.
- **`serie`:** o id da primeira reserva da série. Não precisa de contador novo e já identifica a série em `GET /reservas`.
- **Ids:** cada ocorrência recebe o id seguinte (`reservas.length + 1`, `+ 2`, …), como se fossem criadas uma a uma.
- **Rota:** `POST /reservas/semanal`; a regra é uma função pura `criarSerieSemanal` em `src/reservas.js`, que reaproveita `criarReserva` para cada ocorrência (as regras da SPEC-001 valem sem cópia).
- **Ordem:** `semanas` é validado antes de tudo; pedido com `semanas: 0` e outro erro recebe "1 a 20 semanas".
- **Mensagens:** os 400/404 da 1ª ocorrência (campos, sala, datas, 4 h, passado) passam como vêm de `criarReserva`; só o 409 ganha
  o prefixo "Em 15/12/2026, " (data no fuso -03:00), para dizer qual semana conflitou.
