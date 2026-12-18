# SPEC-001 · Reservar sala

- **Situação:** aprovada · CA-1 pronto · CA-3 pronto (Lab 1) · CA-2 pronto (Lab 3)
- **Dono:** coordenação do curso

## Problema
Professores reservam salas por e-mail com a secretaria. Toda semana há duas turmas marcadas
na mesma sala e no mesmo horário, e a aula começa com 15 minutos de improviso.

## Quem usa
Professores (fazem a reserva) e secretaria (consulta a agenda). Cerca de 80 professores, 3 salas.

## Critérios de aceite
- **CA-1** · Dado uma sala livre, quando reservo das 14h às 16h, então a reserva é criada (201).
- **CA-2** · Dado uma reserva no lab-1 das 14h às 16h, quando outra pessoa pede o lab-1 das 15h às 17h,
  então recebe 409 com a mensagem do conflito. Horário encostado (16h às 18h) **não** é conflito.
  Outra sala no mesmo horário **não** é conflito.
- **CA-3** · Dado o horário atual, quando peço uma reserva que começa no passado, então recebo 400 com uma mensagem que diz a hora atual
  e o que fazer ("agora são 08:00. Escolha um início a partir desse horário.").
- **CA-4** · Dado reservas no lab-1 e no auditório, quando peço `GET /reservas?sala=lab-1`, então recebo 200 só com as do lab-1.
  Sem o filtro, recebo todas. Com uma sala que não existe (`?sala=lab-9`), recebo 404 citando a sala
  e apontando `GET /salas`. Sala existente sem reservas dá 200 com `[]`.
- **CA-5** · Dado uma sala livre, quando peço uma reserva com **mais de 4 horas** (14h às 18h01), então recebo 400 com uma mensagem
  que contém "4 horas" e diz o que fazer. Exatamente 4 horas (14h às 18h) é aceito; 22h às 01h (3 h) também.
- **CA-6** · Dado o lab-1 com capacidade 30, quando peço uma reserva com `pessoas: 31`, então recebo 400 com uma mensagem que cita
  a capacidade (30) e sugere uma sala maior. Com `pessoas: 30` é aceito. `pessoas` é opcional; se vier, precisa ser inteiro maior que zero
  (`0`, `-1`, `2.5`, `"30"` dão 400).

## Fora de escopo
Filtro por data ou por responsável, paginação, limite de duração diferente por sala.
Cancelamento (SPEC-002), reserva recorrente, aprovação, notificação por e-mail, login.

## Riscos e perguntas
- Fuso horário: todas as datas em ISO 8601 com fuso (ex.: `-03:00`).
- Reserva que começa agora, neste minuto, é passado? (Decidido: só é passado se `inicio < agora`.)
- **Ordem das validações (CA-5):** campos → sala → datas → fim depois do início → **CA-5 duração** → CA-3 passado → CA-2 conflito.
  Duração é erro do próprio pedido: quem pede 5 h no passado, ou 5 h em horário ocupado, recebe a mensagem das 4 horas.
  (Decidido pelo agente, por delegação do aluno, na crítica de 18/12.)
- **Filtro (CA-4):** `?sala=` vazio é o mesmo que sem filtro; a comparação é exata (`LAB-1` dá 404); canceladas aparecem, com a `situacao`,
  como na lista sem filtro. (Decidido pelo agente, por delegação do aluno.)
- **Capacidade (CA-6):** `pessoas` é opcional para não quebrar quem já usa a API; entra na ordem logo depois do CA-5.
