# CDU-23 — Controlar o tempo de cada pergunta (RM-01)

## Ator e pré-condições

Aluno autenticado, com acesso ativo e entrevista iniciada com 5, 10 ou 20 perguntas.

## Fluxo principal

1. O sistema mostra 03:00 ao apresentar uma pergunta e reduz o tempo restante a cada segundo.
2. O aluno responde dentro do prazo; ao avançar, a próxima pergunta recebe seu próprio prazo de três minutos.
3. Se o prazo termina sem resposta, o sistema registra a pergunta como expirada, avança para a próxima e reinicia o cronômetro.

## Exceções e pós-condição

- O prazo é calculado a partir do horário persistido pelo servidor; recarregar a página não o reinicia.
- Uma resposta enviada após o vencimento não substitui a expiração registrada.
- Ao vencer a última pergunta, o sistema tenta concluir a entrevista sem duplicar a avaliação.

O Cypress verifica início, contagem e avanço por expiração em [CDU-23-cronometro-da-entrevista.cy.js](../../cypress/e2e/cdu/CDU-23-cronometro-da-entrevista.cy.js). Os comandos ficam em `funcoes/requisitos-entrevista.js`.
