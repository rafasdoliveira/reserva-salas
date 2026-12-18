# Plano · SPEC-002 · CA-8 (secretaria cancela) · card A

- **Quem fez:** subagente planejador, contexto separado, 18/12 · **Aprovação:** delegada ao agente pelo aluno ("faça").

## Perguntas
Nenhuma bloqueia. Pendência de processo: registrar na SPEC que o CA-8 foi decidido pelo agente.

## Plano por critério
**CA-8** · `src/reservas.js`, `cancelarReserva`: o 403 passa a ser `responsavel !== reserva.responsavel && responsavel !== 'secretaria'`
(comparação exata; `Secretaria` recebe 403). A ordem 400 → 404 → 403 → 409 → 409 não muda. `src/app.js` não muda.
Testes (`test/reservas.test.js`): secretaria cancela ativa futura (200); já cancelada (409 "cancelada"); começa exatamente agora (409 "começou");
`Secretaria` → 403 citando prof.ana. HTTP (`test/app.test.js`): secretaria cancela e GET mostra cancelada.

## Fora de escopo
Outros papéis, login, desfazer, motivo, lote ou série, e-mail, auditoria.

## Riscos
Qualquer um que envie "secretaria" cancela (mesma confiança do `responsavel`). O teste de `Secretaria` nasce verde: provar por mutação (`.toLowerCase()`).

## Ordem dos passos
1. Testes 200 e 409 (o 200 falha) · 2. Exceção da secretaria · 3. `Secretaria` → 403 por mutação e teste HTTP · 4. SPEC: CA-8 implementado.
