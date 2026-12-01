CREATE TABLE metas_habilidade (
    objeto UUID PRIMARY KEY,
    codigo_objeto_perfis_aluno UUID NOT NULL REFERENCES perfis_aluno(objeto),
    codigo_objeto_habilidades UUID REFERENCES habilidades(objeto) ON DELETE SET NULL,
    nome_habilidade VARCHAR(120) NOT NULL,
    nivel_habilidade SMALLINT NOT NULL,
    nota_alvo SMALLINT NOT NULL,
    prazo DATE NOT NULL,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_metas_nota_alvo CHECK (nota_alvo BETWEEN 1 AND 100),
    CONSTRAINT ck_metas_nivel CHECK (nivel_habilidade BETWEEN 1 AND 5)
);

CREATE INDEX ix_metas_habilidade_aluno_criacao
    ON metas_habilidade (codigo_objeto_perfis_aluno, criado_em DESC);

CREATE INDEX ix_metas_treinos_avaliados
    ON treinamentos (codigo_objeto_perfis_aluno, finalizado_em)
    WHERE tipo_contexto = 'HABILIDADES' AND situacao = 'CONCLUIDO';
