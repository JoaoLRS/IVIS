ALTER TABLE perguntas_entrevista
    DROP CONSTRAINT ck_perguntas_numero;

ALTER TABLE perguntas_entrevista
    ADD CONSTRAINT ck_perguntas_numero
    CHECK (numero_sequencial BETWEEN 1 AND 20);
