# CDU-26 — Informar avaliação da entrevista em andamento (RM-05)

## Ator e pré-condição

Aluno autenticado que concluiu todas as perguntas de uma entrevista.

## Fluxo principal

1. O aluno escolhe **Finalizar e ver feedback**.
2. Enquanto o backend solicita e registra a avaliação da IA, a interface exibe **Avaliando a sua entrevista** e impede novo envio.
3. Quando a resposta chega, o sistema fecha a mensagem e abre o feedback da entrevista.

## Exceções e pós-condição

- Se a IA falha, a interface remove o estado de espera, informa o erro e permite tentar novamente com as respostas preservadas.
- A avaliação não deve criar uma segunda entrevista nem perder as respostas já registradas.

O Cypress verifica a mensagem durante a requisição e o redirecionamento em [CDU-26-mensagem-de-avaliacao.cy.js](../../cypress/e2e/cdu/CDU-26-mensagem-de-avaliacao.cy.js). Os comandos ficam em `funcoes/requisitos-entrevista.js`.
