# SPEC-002 · crítica 1 (/revisar-spec, rascunho)

- **Data:** 2026-12-18 · **Quem rodou:** subagente com contexto separado, somente leitura · **Nota:** 6/10

## Principais achados
1. **Critérios não testáveis:** CA-1 não diz rota, corpo nem estado final; CA-3 diz "erro" sem código; CA-4 sem rota nem mensagem.
2. **Falso verde no CA-2:** o conflito (CA-2 da SPEC-001) ainda não existe, então "a reserva nova é criada" passa sem nenhum código. O teste precisa dos dois lados: cancelada → 201, ativa → 409.
3. **Ambiguidades:** histórico ou remoção (remover repete ids, porque `id = reservas.length + 1`); reserva que já começou; como identificar quem cancela sem login; secretaria pode cancelar?; verbo e rota.
4. **Bordas esquecidas:** cancelar duas vezes; começar exatamente agora; id inválido (`abc`); pedido sem `responsavel`; listagem depois de cancelar.
5. **Escopo:** papéis/secretaria, motivo, cancelamento em lote e auditoria vão para "Fora de escopo".

> "6/10. O problema é claro e os critérios estão em Dado/Quando/Então, mas faltam os códigos HTTP (CA-3), o contrato da rota, a forma de identificar quem cancela e as duas decisões principais (histórico e reserva já começada)."
