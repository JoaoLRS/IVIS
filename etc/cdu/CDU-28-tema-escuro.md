# CDU-28 — Tema escuro (RM-04)

## Objetivo

Permitir que o usuário alterne entre o tema claro e o escuro em toda a plataforma. O switch fica antes de **Minha conta** no cabeçalho e também no menu mobile.

## Fluxo

1. O usuário abre qualquer página. Na ausência de uma preferência salva, a interface usa o tema claro.
2. Ao acionar **Tema escuro**, o sistema muda fundos, textos, bordas, formulários, menus e gráficos para a paleta escura.
3. A preferência permanece após navegação e recarregamento. O usuário pode voltar ao tema claro no mesmo controle.

## Regras

- A preferência é salva no `localStorage` do navegador, independentemente da conta. O switch tem papel `switch`, estado acessível e foco visível.
- A escolha é aplicada antes de montar o Vue, para reduzir a troca visual na abertura. Outra aba aberta acompanha a alteração pelo evento `storage`.
- O layout de autenticação já usa superfícies escuras; páginas públicas, compra e área autenticada recebem as cores correspondentes sem modificar dados do servidor.
- As cores dos gráficos Apache ECharts acompanham a preferência, incluindo eixos, legenda, rótulos e tooltip.

## Verificação

O spec `cypress/e2e/cdu/CDU-28-tema-escuro.cy.js` verifica a posição do switch, a mudança visual, a persistência e o controle mobile com sessão simulada. A execução dos testes cabe ao usuário.
