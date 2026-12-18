---
name: mensagem-de-erro
description: Como escrever mensagem de erro neste projeto (diz o que aconteceu e o que fazer). Use sempre que criar ou alterar um retorno { status, erro } em src/.
---
# Escrever mensagem de erro no padrão do projeto

## Regras
- Duas partes, nesta ordem: **o que aconteceu** e **o que a pessoa pode fazer**. Ex.: "A sala lab-1 já está reservada das 14:00 às 16:00. Escolha outro horário ou outra sala."
- Cite o dado que a pessoa mandou (a sala, o id, a data), para ela achar o erro sem abrir o log.
- Português, frase curta, sem jargão de programação ("null", "undefined", "exception", stack trace).
- Horário no fuso da faculdade (`America/Fortaleza`), no formato `14:00`. Nunca mostre ISO com `Z` para a pessoa.
- Nunca exponha dado de outra pessoa além do necessário (o `responsavel` da reserva, sim; nada além disso).
- O status HTTP diz a categoria (400 pedido errado, 403 sem permissão, 404 não existe, 409 conflito com o estado atual); a mensagem diz o detalhe.

## Modelo
```js
// Ruim: não diz o que fazer
return { status: 404, erro: 'Not found' };

// Bom: o que aconteceu + o dado + o que fazer
return { status: 404, erro: `Reserva ${id} não encontrada. Confira o id em GET /reservas.` };
```

## No teste
O teste confere a parte que importa da mensagem com `assert.match`, não o texto inteiro:
```js
assert.match(r.erro, /Reserva 99 não encontrada/);
```
