ALTER TABLE perguntas_entrevista
    ADD COLUMN expirada_em TIMESTAMPTZ;

ALTER TABLE perguntas_entrevista
    ADD CONSTRAINT ck_perguntas_expiracao_resposta
    CHECK (expirada_em IS NULL OR expirada_em >= criado_em);
