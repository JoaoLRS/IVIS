# CDU-22 — Consultar indicadores da turma (RM-09)

## Atores e pré-condições

- Gestor institucional autenticado com alunos vinculados. O aluno autenticado pode consultar apenas seus próprios indicadores.
- Treinos e desafios avaliados estão persistidos.

## Fluxo principal

1. O gestor abre **Indicadores da turma** pela gestão institucional.
2. O sistema apresenta participação, quantidade de avaliações, médias técnicas, atividade por dia e desempenho por habilidade.
3. O gestor escolhe turma e período e aplica os filtros. Os cartões e gráficos passam a usar o mesmo recorte.
4. O gestor abre um aluno vinculado e consulta os indicadores individuais desse aluno.
5. O aluno abre **Meu desempenho** e consulta suas próprias métricas e gráficos.

## Regras e exceções

- Os gráficos identificam eixo, unidade, série e significado da barra; média de treino usa escala de 0 a 100.
- O período considera as datas das avaliações concluídas. Sem registros, o painel informa ausência de dados sem inventar médias.
- O gestor vê apenas os alunos da sua instituição; um aluno não acessa métricas de outros alunos ou da turma.
- A edição de e-mail e senha do aluno vinculado é uma ação de gestão relacionada, independente do cálculo dos indicadores.

## Pós-condição e cobertura

O painel reflete os filtros sem alterar avaliações. O fluxo de interface está em [CDU-22-indicadores-de-desempenho.cy.js](../../cypress/e2e/cdu/CDU-22-indicadores-de-desempenho.cy.js); as ações Cypress ficam em `funcoes/indicadores-instituicao.js`.
