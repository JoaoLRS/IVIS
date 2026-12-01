# CDU-25 — Escolher a quantidade de perguntas (RM-03)

## Ator e pré-condição

Aluno autenticado na tela **Prepare seu treino**, com habilidade ou vaga selecionada.

## Fluxo principal

1. O sistema oferece 5, 10 ou 20 perguntas e seleciona 5 como valor inicial.
2. O aluno escolhe uma opção e inicia a entrevista.
3. O sistema envia a quantidade escolhida ao backend, a persiste na sessão e mostra o progresso com esse total.
4. Cada pergunta tem até três minutos. A entrevista só pode ser finalizada após todas as perguntas respondidas ou expiradas.

## Exceções e pós-condição

- Quantidades fora das três opções são rejeitadas pelo backend.
- Ao retomar a entrevista, o total persistido permanece; não é substituído pela seleção inicial da tela.

O Cypress verifica as três opções e o envio de cada valor em [CDU-25-quantidade-de-perguntas.cy.js](../../cypress/e2e/cdu/CDU-25-quantidade-de-perguntas.cy.js). Os comandos ficam em `funcoes/requisitos-entrevista.js`.
