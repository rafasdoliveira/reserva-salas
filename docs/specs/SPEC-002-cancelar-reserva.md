# SPEC-002 · Cancelar reserva

- **Situação:** implementada no Lab 4 (branch `feat/spec-002-cancelar`, CA-1 a CA-7 com teste; CA-8 na branch `feat/card-a-secretaria`, com teste), depois do CA-2 da SPEC-001 · decisões propostas pelo agente e **confirmadas pelo aluno em 18/12/2026** (resposta "faça" ao resumo que pedia essa confirmação)
- **Dono:** coordenação do curso

## Problema
Quando um professor desiste de uma aula, a sala continua reservada no sistema. Outro professor
que precisa do horário recebe conflito (409) e precisa pedir à secretaria que apague a reserva à mão.

## Quem usa
Professores que fizeram a reserva. Poucas vezes por semana.

## Contrato
`POST /reservas/:id/cancelar` com corpo `{ "responsavel": "prof.ana" }`.
Resposta de sucesso: 200 com a reserva e `situacao: "cancelada"`. Reserva nova nasce com `situacao: "ativa"`.
Ordem das verificações: 400 (sem responsavel) → 404 (id) → 403 (outra pessoa) → 409 (já cancelada) → 409 (já começou).

## Critérios de aceite
- **CA-1** · Dado uma reserva ativa de prof.ana que começa às 14h e agora são 08h, quando prof.ana pede o cancelamento,
  então recebe 200 com `situacao: "cancelada"`, e `GET /reservas` continua mostrando a reserva, agora cancelada.
- **CA-2** · Dado uma reserva **cancelada** no lab-1 das 14h às 16h, quando prof.bruno pede o lab-1 das 14h às 16h,
  então recebe 201. E dado a mesma reserva **ativa**, o mesmo pedido recebe 409.
- **CA-3** · Dado uma reserva de prof.ana, quando prof.bruno pede o cancelamento, então recebe 403 com uma mensagem
  que cita `prof.ana`, e `GET /reservas` continua mostrando a reserva com `situacao: "ativa"`. A comparação é exata (`Prof.Ana` não é `prof.ana`).
- **CA-4** · Dado que não existe reserva 99, quando peço o cancelamento de 99 ou de `abc`, então recebo 404 citando o id. Só um id formado só por dígitos é procurado (`1abc`, `1.0` e ` 1` dão 404).
- **CA-5** · Dado uma reserva que começa às 08h e agora são 08h (ou mais tarde), quando a dona pede o cancelamento,
  então recebe 409 com uma mensagem que contém "começou". Começar exatamente agora conta como começada.
- **CA-6** · Dado uma reserva já cancelada, quando a dona pede o cancelamento de novo, então recebe 409 com uma mensagem que contém "cancelada".
- **CA-7** · Dado um pedido sem `responsavel` (ausente, vazio, só espaços ou que não é texto, como `123`), quando peço o cancelamento, então recebo 400
  com uma mensagem que contém "responsavel".
- **CA-8** · Dado uma reserva ativa de prof.ana que ainda não começou, quando o pedido vem com `responsavel: "secretaria"`,
  então recebe 200 com `situacao: "cancelada"`. A secretaria segue os mesmos 409 (já cancelada, já começou). Só o texto exato
  `secretaria` vale (`Secretaria` recebe 403). *(Regra dada pelo desafio médio da aula 4; os detalhes (mesmos 409, texto exato) foram decididos pelo agente, dentro do "faça" do aluno para os desafios.)* **Implementado** em `cancelarReserva` (`src/reservas.js`), testes `CA-8 (SPEC-002)` em `test/reservas.test.js` e `test/app.test.js`.

## Fora de escopo
Outros papéis além da secretaria, login de verdade, desfazer cancelamento, motivo do cancelamento,
cancelamento em lote ou de série recorrente, notificação por e-mail, auditoria de quem cancelou e quando.

## Riscos e perguntas
Decisões tomadas na rodada 1 da crítica (`docs/revisoes/SPEC-002-critica-1.md`). Propostas pelo agente, por delegação do aluno, e confirmadas por ele em 18/12/2026.
- **Histórico:** a reserva cancelada fica na lista com `situacao: "cancelada"`. Remover repetiria ids (`id = reservas.length + 1`).
- **Já começou:** não pode cancelar (409). Começar "exatamente agora" conta como começada, por isso `inicio <= agora`,
  o inverso do `<` do CA-3 da SPEC-001 (lá, começar agora ainda não é passado).
- **Quem cancela:** campo `responsavel` no corpo, comparado de forma exata, sem trim nem maiúsculas. Não é autenticação; é a mesma confiança da reserva.
- **403 e não 404** para outra pessoa: o id não é segredo, `GET /reservas` já mostra todas.
- **Função pura:** `cancelarReserva` não altera o array; devolve uma cópia com `situacao: "cancelada"`, e o `app.js` troca na lista.
- **Risco conhecido:** a SPEC-001 aceita `responsavel: "   "`; uma reserva assim não pode ser cancelada pela dona (CA-7). Fica registrado, sem mudança agora.
- **Pré-requisito:** o CA-2 só prova algo depois que o conflito (CA-2 da SPEC-001) existir. Por isso a implementação é no Lab 4, depois do Lab 3.
