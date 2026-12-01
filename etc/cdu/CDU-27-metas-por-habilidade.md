# CDU-27 — Metas de evolução por habilidade (RM-08)

## Objetivo

Permitir ao aluno definir uma nota alvo de 1 a 100 para uma habilidade cadastrada e um prazo de até um ano, acompanhando o avanço conforme seus treinos são avaliados.

## Fluxo principal

1. O aluno abre **Metas por habilidade** pelo menu de desenvolvimento ou pela página inicial.
2. Seleciona uma habilidade do próprio perfil, informa a nota desejada e um prazo entre hoje e um ano.
3. O sistema cria a meta e mostra a nota atual, a nota alvo, o progresso percentual e o número de avaliações consideradas.
4. Após um treino por habilidades ser concluído e avaliado, a página recalcula o progresso a partir da melhor nota obtida nos treinos daquela habilidade desde a criação da meta.
5. Ao atingir a nota alvo até o fim do prazo, a meta passa para **Concluída**. Se o prazo terminar sem atingir a nota, passa para **Prazo encerrado**.

## Regras e exceções

- Apenas o aluno autenticado pode listar, criar e excluir as próprias metas. A habilidade escolhida deve pertencer a ele.
- O nome e o nível da habilidade são registrados na criação. Assim, metas anteriores permanecem legíveis mesmo se a habilidade for excluída. Os treinos novos também registram o identificador da habilidade, para manter o vínculo com a meta se o aluno a renomear.
- Contam apenas avaliações de treinos com contexto **Habilidades**, concluídos após a criação da meta e até o fim do prazo no fuso `America/Sao_Paulo`. Treinos por vaga e desafios diários ficam fora do cálculo.
- A nota exibida é a **melhor nota** dessas avaliações, de 0 a 100. O progresso é `min(100, arredondar(melhorNota × 100 / notaAlvo))`. A meta concluída permanece concluída após o prazo.
- Uma habilidade sem avaliações após a criação começa com nota e progresso zero. A exclusão da meta não apaga treinos nem avaliações.
- Prazo anterior a hoje ou posterior a um ano, nota fora de 1 a 100 e habilidade de outro aluno são recusados pelo servidor.

## Verificação

- `cypress/e2e/cdu/CDU-27-metas-por-habilidade.cy.js` cobre formulário, payload de criação, progresso exibido e exclusão com respostas simuladas.
- `MetaHabilidadeIntegracaoTest` verifica o cálculo no PostgreSQL com avaliações reais, isolamento por aluno e continuidade após renomear a habilidade. `MetaHabilidadeServiceTest` verifica prazo, titularidade e exclusão não autorizada.
- A consulta SQL do backend é a fonte do progresso: não depende de atualização manual no navegador ou de processamento em segundo plano. A suíte não foi executada pelo assistente; a execução cabe ao usuário.
