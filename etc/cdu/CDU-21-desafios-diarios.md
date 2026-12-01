# CDU-21 — Resolver o desafio diário (RM-07)

## Atores e pré-condições

- Aluno autenticado com acesso ativo. A organização vinculada é opcional.
- Há um desafio publicado para a tecnologia e a data atual.

## Fluxo principal

1. O aluno vê o desafio de hoje na página inicial e abre sua apresentação.
2. O sistema explica o prazo de 20 minutos, a tentativa única, a avaliação pela IA e a pontuação acumulada. Se houver organização, mostra ranking diário e geral separadamente.
3. Ao iniciar, o sistema registra o horário de início e revela o problema e o editor.
4. O aluno escreve e salva o código, podendo retomar a tentativa dentro do prazo.
5. Ao enviar, o sistema registra o horário de envio e solicita a avaliação à IA. A interface mostra que a avaliação está em andamento.
6. O sistema exibe a nota técnica, a justificativa, os critérios, o multiplicador aplicável e os pontos obtidos. Se houver organização, atualiza o ranking do dia.

## Regras e exceções

- Até 5 minutos: 3×; até 10: 2×; até 15: 1,5×; até 20: 1×. O bônus acima de 1× exige nota técnica de pelo menos 70%.
- A nota técnica também compõe os pontos base; o limite é 300 pontos.
- A tentativa não reinicia ao fechar ou recarregar a página. Após 20 minutos, o envio é encerrado conforme a situação persistida no servidor.
- Se a IA ainda não terminou, a tentativa fica em avaliação. Uma falha não deve criar outra tentativa nem perder o código enviado.
- O ranking diário considera o desafio do dia; o geral acumula desafios anteriores da organização.

## Pós-condição e cobertura

O resultado e a tentativa ficam disponíveis no histórico do aluno. O fluxo de interface está em [CDU-21-desafios-diarios.cy.js](../../cypress/e2e/cdu/CDU-21-desafios-diarios.cy.js); as ações Cypress ficam em `funcoes/desafios.js`.
