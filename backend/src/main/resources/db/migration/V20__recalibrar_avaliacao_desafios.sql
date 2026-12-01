-- Preserva as notas antigas antes de reavaliar todas as soluções da rubrica anterior.
-- A revisão é aplicada a todos os participantes do mesmo desafio diário.
CREATE TABLE revisoes_avaliacao_desafio (
    objeto UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo_objeto_tentativas_desafio UUID NOT NULL REFERENCES tentativas_desafio(objeto) ON DELETE CASCADE,
    nota_base NUMERIC(5,2),
    multiplicador NUMERIC(3,1),
    pontos INTEGER,
    feedback TEXT,
    criterios JSONB,
    versao_modelo VARCHAR(160),
    versao_prompt VARCHAR(80),
    avaliada_em TIMESTAMPTZ,
    revisada_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (codigo_objeto_tentativas_desafio, versao_prompt)
);

INSERT INTO revisoes_avaliacao_desafio (
    codigo_objeto_tentativas_desafio, nota_base, multiplicador, pontos,
    feedback, criterios, versao_modelo, versao_prompt, avaliada_em
)
SELECT t.objeto, t.nota_base, t.multiplicador, t.pontos,
       t.feedback, t.criterios, t.versao_modelo, t.versao_prompt, t.avaliada_em
FROM tentativas_desafio t
WHERE t.situacao = 'CONCLUIDO' AND t.versao_prompt = 'desafio-codigo-1'
  AND t.revisao > 0 AND length(trim(t.codigo)) > 0;

UPDATE tentativas_desafio SET situacao = 'EM_AVALIACAO',
    nota_base = NULL, multiplicador = NULL, pontos = NULL,
    feedback = NULL, criterios = NULL, versao_modelo = NULL,
    versao_prompt = NULL, tentativas_avaliacao = 0,
    processando_ate = NULL, avaliada_em = NULL
WHERE objeto IN (SELECT codigo_objeto_tentativas_desafio FROM revisoes_avaliacao_desafio);

-- Uma versão do avaliador deve ser compartilhada por todo o ranking do dia.
UPDATE desafios_diarios SET versao_modelo = NULL, versao_prompt = NULL
WHERE versao_prompt = 'desafio-codigo-1';

UPDATE problemas_desafio SET rubrica =
    'Estratégia e decomposição: 45%; implementação e correção localizada: 30%; '
    || 'contrato e comportamento: 15%; casos limite e complexidade: 10%. '
    || 'Conceder crédito parcial pelas etapas corretas sem penalizar o mesmo erro integralmente em vários critérios.'
WHERE rubrica = 'Lógica e correção: 60%; atendimento ao contrato: 25%; casos limite e complexidade: 15%.';
