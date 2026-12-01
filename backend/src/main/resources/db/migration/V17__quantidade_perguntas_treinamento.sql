ALTER TABLE treinamentos
    ADD COLUMN total_perguntas SMALLINT NOT NULL DEFAULT 5;

ALTER TABLE treinamentos
    ADD CONSTRAINT ck_treinamentos_total_perguntas
    CHECK (total_perguntas IN (5, 10, 20));
