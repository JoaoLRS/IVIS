# CDU-24 — Contar caracteres da resposta (RM-02)

## Ator e pré-condição

Aluno autenticado diante de uma pergunta de entrevista ativa.

## Fluxo principal

1. O campo mostra 4.000 caracteres restantes antes da digitação.
2. Ao digitar, editar ou apagar, o contador reflete o texto presente no campo.
3. O campo impede mais de 4.000 caracteres. Ao abrir a próxima pergunta, o contador volta ao limite inicial.

## Exceções e pós-condição

- O contador usa o conteúdo efetivo da resposta, inclusive após uma falha de envio que preserva o texto.
- Resposta vazia não é enviada pelo formulário.

O Cypress verifica a contagem e o limite em [CDU-24-contador-de-caracteres.cy.js](../../cypress/e2e/cdu/CDU-24-contador-de-caracteres.cy.js). Os comandos ficam em `funcoes/requisitos-entrevista.js`.
