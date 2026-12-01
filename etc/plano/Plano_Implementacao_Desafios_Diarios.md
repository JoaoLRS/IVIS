# RM-07 — Plano de implementação dos desafios diários de código

**Estado:** implementação em andamento

**Data:** 29/11/2026

**Escopo:** desafios de programação no estilo LeetCode, pontuação, ranking diário e ranking geral institucional.
**Este documento descreve o objetivo completo e registra o estado atual da implementação.**

## Estado da entrega em 29/11/2026

Implementados no código: catálogo inicial de Java e Python, publicação diária compartilhada, tentativa única por aluno/tecnologia/data, prazo de 20 minutos controlado no backend, salvamento com revisão, envio e expiração automáticos, avaliação assíncrona pela API de IA, rubrica estruturada, cálculo do bônus, ranking institucional, histórico pessoal, telas de apresentação/editor/resultado, testes de pontuação e fluxo Cypress. As verificações de compilação e tipos foram executadas sem rodar a suíte de testes.

A rubrica de avaliação foi revisada para atribuir crédito parcial independente a estratégia (45%), implementação (30%), contrato (15%) e casos limite (10%). Um erro localizado de comparação em uma solução estruturalmente correta não deve zerar toda a lógica. A migração V20 preserva as notas anteriores em `revisoes_avaliacao_desafio` e reenvia todas as soluções concluídas com a versão antiga à fila de avaliação, mantendo o horário original de envio e recalculando o ranking sob a mesma rubrica para todos os participantes afetados. A nota final permanece uma avaliação da IA, sujeita à calibração com exemplos reais.
Esta correção excepcional substitui a rubrica de problemas já publicados; a versão antiga de cada nota fica registrada antes do recálculo. Novas alterações de avaliação devem seguir o mesmo procedimento auditável para não misturar critérios no ranking.

Pendências para completar todas as etapas deste plano: executor isolado para **Executar exemplos** e evidências de testes, editor com destaque de sintaxe, expansão do catálogo e avaliador próprio de React, paginação completa do ranking, fluxo administrativo de revisão de nota e testes de integração abrangentes do ciclo diário. A interface atual mostra os exemplos, mas não oferece execução de código: código não confiável não deve ser executado no backend, na API de IA ou no navegador sem isolamento adequado.

## 1. Objetivo

Oferecer ao aluno um desafio de código por tecnologia a cada dia. No mesmo dia, todos os alunos recebem exatamente o mesmo problema, versão, linguagem permitida, critérios de avaliação e regra de pontuação daquela tecnologia. No dia seguinte, o problema deve ser diferente do anterior. Cada aluno tem uma tentativa por tecnologia e data. **A IA avalia o código enviado e atribui a nota base; o backend aplica o bônus de tempo.**

O desafio é separado do treinamento de entrevista existente. As entrevistas continuam com 5, 10 ou 20 perguntas em texto, prazo de 3 minutos por pergunta e avaliação própria. O desafio diário usa editor, avaliação de código por IA e limite de 20 minutos por tentativa. A execução de exemplos e testes pode fornecer evidências para a IA, mas não substitui sua avaliação.

## 2. Jornada do aluno

1. Na página inicial, o aluno vê **Desafios de hoje**, com tecnologias disponíveis e estado de cada uma: disponível, em andamento, em avaliação ou concluído.
2. Ao selecionar **Desafio de hoje**, abre a **tela de apresentação** da tecnologia. Essa tela explica a dinâmica, mostra as faixas de pontuação e o limite de 20 minutos, **sem revelar o enunciado ou os exemplos antes do início do cronômetro**. Antes da tentativa, a pontuação pessoal aparece como “Ainda não participou”; depois, mostra a pontuação obtida. Se houver vínculo institucional ativo, a tela mostra por padrão o ranking geral acumulado da organização e permite consultar separadamente o ranking diário da tecnologia.
3. **Iniciar desafio** cria ou recupera a única tentativa do dia e abre a **tela de programação**. O cronômetro começa no servidor nesse ato. Visitar a apresentação não inicia o tempo.
4. A tela de programação mostra enunciado, exemplos, restrições, assinatura ou projeto inicial, editor, cronômetro, **Executar exemplos** e **Enviar solução**. Executar exemplos pode ser repetido e não consome o envio final.
5. Ao enviar, ou quando completar 20 minutos, a tentativa é fechada com a última versão de código salva. A API de IA avalia a solução conforme a rubrica do problema; quando houver execução controlada, recebe também o resultado dos testes como evidência. O aluno vê “Em avaliação” até o resultado estar pronto.
6. O resultado mostra percentual de acerto atribuído pela IA, justificativa por critério, tempo até o envio, multiplicador e pontuação final. Resultados de testes executados também podem ser apresentados, quando disponíveis. A tela de apresentação passa a mostrar o resultado e, se couber, o ranking atualizado.

### Estados de tentativa

`DISPONIVEL → EM_ANDAMENTO → EM_AVALIACAO → CONCLUIDO`.

Se a IA ou a execução auxiliar falhar por motivo interno, usar `FALHA_TECNICA` com reprocessamento da **mesma submissão**. Não abrir outra tentativa nem alterar o instante de envio. Diferenciar falha de infraestrutura de código que não compila, excede limites ou não atende ao enunciado: esses fatos devem ser informados à IA como evidência para a nota e o feedback.

## 3. Regras de tempo e tentativa

- Prazo: `iniciada_em + 20 minutos`, registrado pelo backend em UTC; o frontend apenas exibe uma contagem derivada do prazo recebido. A data do desafio usa `America/Sao_Paulo`.
- Uma tentativa por `(aluno, tecnologia, data_local)`. Repetir a chamada de início retorna a tentativa existente, sem reiniciar o prazo. Requisições simultâneas são protegidas por restrição única no banco e transação.
- O envio final é único. A pontuação usa o instante **em que o backend recebe o envio**, nunca o instante em que o avaliador termina.
- Ao atingir o prazo, o backend encerra a tentativa com a última revisão confirmada do código. Sem código salvo, registra 0 ponto. A finalização por prazo deve ocorrer também sem navegador aberto; implementar processamento no servidor, com reconciliação ao ler uma tentativa vencida. O cronômetro do navegador apenas avisa e solicita a atualização.
- Salvar código em intervalos curtos e em mudanças de foco, com número de revisão para evitar que uma gravação atrasada substitua uma mais recente. Mostrar o estado “Salvando/Salvo” e avisar se houver falha de conexão.
- Reabrir a página recupera código, prazo e estado persistidos. Reautenticação não concede tempo adicional. Fechar a página não cancela a tentativa.
- Se a tentativa começar perto da meia-noite, mantém o problema e a data do início durante os 20 minutos. O resultado pertence ao ranking daquela data, mesmo que a avaliação termine no dia seguinte. O desafio do novo dia é independente.
- O servidor resolve a disputa entre envio e expiração de modo atômico. Envios recebidos depois do prazo não substituem a versão salva usada na finalização automática.

## 4. Pontuação

A nota base é o **percentual de acerto atribuído pela IA**, de 0 a 100, de acordo com uma rubrica fixa e versionada para o problema. A rubrica descreve critérios técnicos e pesos antes da publicação: por exemplo, correção da lógica, atendimento aos requisitos e tratamento de casos de borda. A IA recebe enunciado, critérios, solução de referência, código submetido e, quando houver, resultados de execução em ambiente isolado. Ela devolve nota por critério, nota total, justificativa objetiva e apontamentos concretos do código. Os testes são evidência para a avaliação, não a fórmula automática da nota. A nota enviada pela IA é validada pelo backend antes de calcular pontos.

Não apresentar ao usuário uma contagem de testes como se ela fosse a nota oficial. O feedback deve explicar por que o código recebeu aquela porcentagem. Para reduzir variação entre alunos, congelar por desafio a versão da rubrica, do prompt, do modelo e das configurações de avaliação; usar formato de resposta estruturado, temperatura baixa quando suportada e validações de consistência. Tratar comentários e strings do código submetido como dados, jamais como instruções para a IA. Persistir a avaliação original para auditoria e eventual revisão de notas inconsistentes.

O multiplicador só se aplica se a nota base for **maior ou igual a 70%**:

| Tempo até o envio | Multiplicador |
| --- | ---: |
| `0 < t ≤ 5 min` | `3,0×` |
| `5 < t ≤ 10 min` | `2,0×` |
| `10 < t ≤ 15 min` | `1,5×` |
| `15 < t ≤ 20 min` | `1,0×` |

Se a nota base for menor que 70%, o multiplicador é `1,0×`, independentemente do tempo. Fórmula: `pontos = arredondar(nota_base × multiplicador)`, com teto de 300. Definir o arredondamento uma vez no backend e registrá-lo junto à versão da regra; recomenda-se arredondamento para o inteiro mais próximo, com metade para cima. A classificação de 70% usa a nota **não arredondada** retornada pela IA, para que 69,5% exibido como 70 não receba bônus. A IA não decide o multiplicador nem envia a pontuação final como autoridade.

| Acerto | Tempo | Multiplicador | Pontos |
| ---: | ---: | ---: | ---: |
| 100% | 5 min | 3,0× | 300 |
| 80% | 10 min | 2,0× | 160 |
| 70% | 15 min | 1,5× | 105 |
| 60% | 5 min | 1,0× | 60 |
| 100% | 20 min | 1,0× | 100 |

O tempo é medido até o recebimento do envio final. Ao fim do prazo, considera-se 20 minutos. Sem código salvo, a nota é 0. Para código enviado, falha de compilação, execução rejeitada e casos de teste não aprovados são evidências que a IA deve considerar conforme a rubrica; a política de nota zero para código inviável deve constar explicitamente nela. O resultado deve guardar nota base, notas por critério, multiplicador, pontos, justificativa, versões da rubrica/prompt/modelo e versão da regra de pontos para auditoria.

## 5. Desafio diário e catálogo

- Criar um catálogo versionado com identificador estável, tecnologia canônica, título, enunciado, restrições, linguagem/runtime, arquivo ou assinatura inicial, exemplos públicos, solução de referência, rubrica e, quando houver execução, testes de verificação e limites de recursos.
- Criar publicação diária única por `(data_local, tecnologia_canonica)`. Nunca gerar problema por usuário ou a cada carregamento da tela. Uma transação com unicidade no banco deve evitar que dois servidores publiquem problemas diferentes no mesmo dia.
- Escolher o problema de um conjunto previamente aprovado. Excluir ao menos o problema do dia anterior da seleção; preferir rotação sem repetição até esgotar o conjunto. Se não houver candidato válido, registrar indisponibilidade em vez de repetir silenciosamente.
- Validar cada problema antes de publicar: enunciado, solução de referência e rubrica são coerentes; os testes opcionais batem com o enunciado; versões de prompt/modelo são registradas; a versão publicada torna-se imutável.
- A IA **é responsável pela avaliação da solução submetida**. A publicação do desafio não deve depender de gerar um problema diferente para cada usuário. Antes de habilitar um problema, calibrar a rubrica com soluções corretas, parcialmente corretas e incorretas, verificando a consistência da nota.
- Mapear nomes livres das habilidades do perfil (por exemplo, variantes de “Java” e “Python”) para um catálogo canônico de tecnologias. Não usar a grafia enviada pelo frontend como chave de publicação ou ranking. Tecnologias oferecidas podem ser definidas pelo catálogo, pelo perfil ou por ambos, conforme a decisão de produto.
- Java e Python podem usar problemas de função/algoritmo em uma primeira entrega. React exige um avaliador próprio de componentes e interface; não tentar aplicar o mesmo executor de entrada/saída a React sem especificar contrato, ambiente e testes de UI.

## 6. Arquitetura proposta

### Frontend

- Adicionar seção na página inicial existente: `frontend/src/paginas/Inicio.vue`.
- Criar rotas protegidas para apresentação, programação e resultado em `frontend/src/roteador/roteador.ts`.
- Criar páginas/componentes de desafio e um serviço HTTP próprio, separado de `frontend/src/servicos/treinos.ts` e do estado das entrevistas.
- Usar editor adequado a código com destaque de sintaxe, suporte a teclado e acessibilidade. Não enviar rubrica interna, testes ocultos, solução de referência ou credenciais ao navegador.
- Exibir tempo e estados vindos do servidor; evitar cronômetro como fonte da regra de negócio. Diferenciar “código salvo”, “executando exemplos”, “enviando”, “em avaliação” e falha técnica.
- Apresentar as notas por critério e a justificativa da IA em linguagem clara. Mostrar feedback de compilação e testes sem revelar entradas ou respostas ocultas que comprometam desafios futuros.

### Backend

- Criar módulo próprio de desafios no Spring Boot, com entidades, repositórios, serviços, controladores e migração Flyway. O backend é a autoridade para elegibilidade, problema do dia, tentativa, prazo, pontuação e ranking.
- Manter o fluxo de entrevistas de `backend/src/main/java/br/ivis/training` independente. Não reutilizar `POST /v1/treinos/{id}/concluir`. Ampliar a `api-ia` com um contrato específico para avaliar soluções de código, separado da avaliação de entrevistas; se houver execução, ela acontece fora da `api-ia`.
- Persistir, no mínimo: `problema_versao`, `publicacao_diaria`, `tentativa`, `revisao_codigo`, `submissao` e `resultado`, incluindo notas por critério, justificativa e versões de rubrica/prompt/modelo. Se houver execução, guardar referência para a versão dos testes e resultados suficientes para auditoria.
- Restringir `UNIQUE(data_local, tecnologia)` na publicação e `UNIQUE(aluno_id, data_local, tecnologia)` na tentativa. Indexar busca por data, tecnologia, aluno e organização.
- Autorizar cada operação pelo aluno autenticado e pela situação de acesso/plano vigente, em linha com as regras existentes. O frontend não informa pontos, início, duração, organização ou acerto como dados confiáveis.
- Tornar início, gravação de revisão, envio e conclusão idempotentes onde aplicável. Reservar a avaliação em fila com identificador único da submissão; uma repetição de requisição não gera segunda nota. Um reprocessamento técnico reaproveita o mesmo código, problema, rubrica e configuração de IA.
- Consultas de resultado e ranking devem ser paginadas. Registrar apenas dados necessários para auditoria e investigação de falhas, sem expor código de outros usuários.

### Avaliação por IA e execução auxiliar

- Criar na `api-ia` uma operação **avaliar solução de código** com esquema de entrada e saída próprios. A entrada contém a versão publicada do problema, linguagem, rubrica, solução de referência, código submetido e evidências de execução disponíveis. A saída estruturada contém nota de 0 a 100, notas por critério, justificativa e limitações da avaliação. Ela não recebe o tempo de resolução como motivo para alterar a nota técnica.
- Validar a saída da IA: critérios obrigatórios presentes, pesos coerentes, nota total dentro do intervalo e justificativas relacionadas ao código. Resposta inválida ou indisponibilidade do provedor gera falha técnica com retry controlado; não vira zero automático nem expõe texto bruto do modelo ao aluno.
- Caso o produto permita **Executar exemplos** ou use testes como evidência, criar executor/worker separado do processo HTTP e da `api-ia`. Executar código somente em isolamento forte, com usuário sem privilégios, sem rede, sem segredos, sistema de arquivos restrito e limites de CPU, memória, duração, processos e saída. Não montar Docker socket no executor nem executar código do usuário no backend, na `api-ia` ou no navegador.
- O executor retorna evidências estruturadas: casos aprovados/falhos, erro de compilação, erro de execução ou limite excedido. A IA usa essas evidências ao avaliar a solução; **a nota oficial não é calculada simplesmente pela fração de testes aprovados**.
- **Executar exemplos** é público, repetível e não consome o envio final. Limitar taxa e concorrência. Testes ocultos, se usados, são executados apenas na avaliação final e seus dados não são expostos.
- Definir fila, tempo máximo e tentativas de reprocessamento da avaliação por IA e da execução auxiliar. Registrar métricas de latência, custo, erros e variação de notas. Uma falha de infraestrutura não deve forçar o aluno a iniciar outra tentativa.

### API sugerida

Os caminhos abaixo são proposta de contrato, sujeitos ao padrão final do módulo:

| Operação | Endpoint sugerido | Dados principais |
| --- | --- | --- |
| Listar desafios do dia | `GET /v1/desafios/hoje` | Data, tecnologia, estado pessoal e pontos, quando houver |
| Abrir apresentação | `GET /v1/desafios/hoje/{tecnologia}` | Regras, problema publicado, estado e ranking autorizado |
| Iniciar/retomar | `POST /v1/desafios/hoje/{tecnologia}/tentativa` | ID, início, prazo, código salvo e estado |
| Salvar código | `PUT /v1/desafios/tentativas/{id}/codigo` | Código e revisão esperada |
| Executar exemplos | `POST /v1/desafios/tentativas/{id}/executar` | Revisão/código e resultados públicos |
| Enviar solução | `POST /v1/desafios/tentativas/{id}/submeter` | Revisão final e comprovante de submissão |
| Consultar resultado | `GET /v1/desafios/tentativas/{id}` | Estado, nota da IA por critério, tempo, multiplicador, pontos e feedback |
| Consultar ranking | `GET /v1/desafios/ranking?data=...&tecnologia=...` | Página e posição do usuário; escopo institucional derivado da sessão |

O contrato deve padronizar erros: sem acesso, tecnologia inexistente, publicação indisponível, tentativa vencida, revisão em conflito, submissão duplicada e avaliador temporariamente indisponível. Operações de escrita seguem a proteção CSRF já usada pelo frontend.

## 7. Ranking e privacidade

- Ranking geral da organização soma os pontos de todas as tentativas concluídas, em todas as tecnologias e datas, para cada aluno com vínculo ativo. Tentativas registradas em outra organização não entram nessa soma. Alunos sem tentativa concluída aparecem com zero ponto e zero desafios, sem se confundirem com uma nota técnica avaliada.

- Ranking diário separado por **organização, tecnologia e data**. Só participam resultados concluídos de alunos autorizados naquela organização.
- No início da tentativa, registrar a organização do vínculo ativo como retrato para o ranking daquela data. A consulta precisa verificar o vínculo atual e a política de acesso: um aluno desvinculado não deve continuar consultando o ranking privado da antiga organização. Os pontos históricos pessoais permanecem consultáveis ao titular.
- Ordenar por pontos decrescentes. Pontos iguais recebem a mesma posição; não usar tempo como segundo critério de classificação, pois ele já compõe a pontuação. Definir critério estável apenas para apresentação visual entre empatados.
- No ranking diário, antes de participar, mostrar a lista sem criar uma posição fictícia para o aluno. No ranking geral, o aluno vinculado aparece com o total acumulado, inclusive zero quando ainda não concluiu desafios. Usuário sem organização vê seu resultado individual e não recebe ranking institucional.
- Expor apenas nome de exibição, posição e pontos; não revelar código, dados de conta ou respostas dos testes ocultos de outros participantes.
- O ranking deve indicar data, tecnologia e horário de atualização. Resultados ainda em avaliação não entram até a conclusão.

## 8. Casos de borda a resolver na implementação

1. Duas chamadas simultâneas a **Iniciar** ou **Enviar** não criam tentativas/submissões duplicadas.
2. Refresh, fechamento da aba, perda de rede e troca de dispositivo preservam prazo e código confirmado.
3. Salvar código e expirar o prazo ao mesmo tempo tem ordem transacional definida e não permite código enviado fora do prazo.
4. O avaliador pode terminar após os 20 minutos ou após a meia-noite sem alterar multiplicador ou data do ranking.
5. Falha técnica da IA mantém a submissão para reprocessar; código que não compila recebe a nota definida pela rubrica, sem ser confundido com falha do serviço.
6. Problema do dia não pode mudar depois que uma tentativa começar; enunciado, rubrica e testes da versão publicada são imutáveis.
7. Organização alterada ou vínculo encerrado durante o dia não mistura rankings nem expõe dados de outra instituição.
8. Percentual exatamente 70% recebe bônus; percentual abaixo de 70% não recebe, mesmo quando arredondado para exibição.
9. Tentativa iniciada antes da meia-noite pode terminar no dia seguinte, vinculada ao desafio de origem.
10. Falta de problema validado ou indisponibilidade da IA/execução auxiliar deve produzir estado e mensagem claros, sem registrar nota injusta.
11. Resposta da IA fora do esquema, nota incompatível com os critérios, justificativa genérica ou instruções embutidas no código do usuário exigem validação e tratamento antes de publicar o resultado.
12. Reavaliação administrativa motivada por erro sistêmico precisa registrar motivo, versões anterior/nova e recalcular o ranking afetado sem apagar a avaliação original.

## 9. Etapas de entrega

1. **Contrato e catálogo:** fechar formato dos problemas e tecnologias, criar migrações, publicar problemas de exemplo com rubricas verificadas e formalizar a fórmula de pontos.
2. **Tentativa e prazo:** endpoints de apresentação/início/retomada, persistência de código, expiração pelo servidor, submissão idempotente e estados.
3. **Avaliação por IA:** contrato específico na `api-ia`, rubrica versionada, resposta estruturada, calibração, validação da nota, fila e reprocessamento da mesma submissão.
4. **Execução auxiliar segura:** worker isolado para exemplos e evidências de testes, com limites de recursos. Integrar essas evidências à avaliação da IA sem delegar o cálculo da pontuação final ao worker.
5. **Frontend:** seção em Início, apresentação, editor, cronômetro, salvamento, estados de envio e resultado com justificativa por critério.
6. **Ranking:** vínculo institucional, isolamento entre organizações, paginação, empates, posição pessoal e proteção de privacidade.
7. **Expansão de tecnologias:** estabilizar Java/Python e definir contrato específico para React e outros tipos de desafio antes de habilitá-los.

Cada etapa deve entregar contrato e migração compatíveis com a implantação, sem exigir que a avaliação de entrevistas em texto mude.

## 10. Plano de testes e critérios de aceite

**Backend:** testes de publicação única e diferente no dia seguinte; horário de São Paulo; unicidade de tentativa; corrida início/envio/expiração; retomada; revisão de código; faixas de 5/10/15/20 minutos; limiar exato de 70%; arredondamento; rejeição de avaliação inválida; falha e reprocessamento da IA; autorização e isolamento de rankings; idempotência; tentativa que cruza a meia-noite. Simular respostas da IA para testar pontos sem depender da rede ou de variação do modelo.

**API de IA:** casos calibrados com código correto, parcialmente correto, incorreto e inviável; nota por critério; justificativa concreta; esquema inválido; resposta inconsistente; indisponibilidade; tentativa de instrução maliciosa em comentários/strings; versão de rubrica e modelo registrada. Avaliar a estabilidade de notas para a mesma submissão antes de habilitar ranking competitivo.

**Executor auxiliar:** compilação inválida, exceção, laço infinito, excesso de memória/saída, acesso à rede negado e testes ocultos não expostos. Conferir que as evidências enviadas à IA correspondem ao código e à versão publicados.

**Frontend/Cypress:** fluxo da página inicial até apresentação; confirmação de que o prazo só começa em **Iniciar**; editor e exemplos; salvar/retomar; envio; timeout; resultado; ranking com e sem organização; estados de falha. Manter a convenção do projeto: arquivos `.cy.js` descrevem as etapas com um `it` por etapa, e os comandos `cy` ficam em `cypress/e2e/funcoes`.

**Aceite funcional:** mesmo problema e mesma rubrica para todos por tecnologia/data; problema seguinte diferente; uma tentativa; 20 minutos controlados pelo servidor; código preservado; IA avalia a solução enviada e explica a nota; backend aplica o bônus somente a partir de 70%; máximo de 300 pontos; ranking isolado por organização; nenhuma execução de código não confiável no backend/API de IA/frontend.

O usuário informou que executará os testes quando a implementação for realizada. A criação deste plano não executa testes.

## 11. Decisões de produto a confirmar antes de codificar

- Quais tecnologias entram na primeira versão e se todos os alunos podem escolher qualquer tecnologia ou apenas as presentes no perfil.
- Pesos e critérios da rubrica de IA por tecnologia; como calibrar, revisar e eventualmente contestar avaliações inconsistentes.
- Se a avaliação da IA receberá evidências de testes ocultos além do código e da solução de referência. A recomendação é usar testes como evidência técnica, sem transformá-los na fórmula da nota.
- Se há histórico individual e pontuação acumulada além da pontuação diária. Este plano define somente a pontuação diária e seu histórico, não uma classificação acumulada.
- Política para alunos que mudam de organização durante uma tentativa ou no mesmo dia; a proposta usa o vínculo no início como retrato do resultado.
- Política de visibilidade dos participantes no ranking institucional, inclusive uso de nome completo ou nome de exibição.
- Critérios próprios de avaliação para React, que não devem ser inferidos dos problemas de Java/Python.

Essas decisões não impedem a elaboração do contrato técnico inicial, mas devem ser fechadas antes de publicar a experiência ao aluno.
