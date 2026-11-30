CREATE TABLE problemas_desafio (
    objeto UUID PRIMARY KEY,
    tecnologia VARCHAR(30) NOT NULL,
    versao INTEGER NOT NULL,
    titulo VARCHAR(160) NOT NULL,
    enunciado TEXT NOT NULL,
    exemplos TEXT NOT NULL,
    codigo_inicial TEXT NOT NULL,
    referencia TEXT NOT NULL,
    rubrica TEXT NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (tecnologia, titulo, versao)
);

CREATE TABLE desafios_diarios (
    objeto UUID PRIMARY KEY,
    data_local DATE NOT NULL,
    tecnologia VARCHAR(30) NOT NULL,
    codigo_objeto_problemas_desafio UUID NOT NULL REFERENCES problemas_desafio(objeto),
    versao_modelo VARCHAR(160),
    versao_prompt VARCHAR(80),
    publicado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (data_local, tecnologia)
);

CREATE TABLE tentativas_desafio (
    objeto UUID PRIMARY KEY,
    codigo_objeto_desafios_diarios UUID NOT NULL REFERENCES desafios_diarios(objeto),
    codigo_objeto_perfis_aluno UUID NOT NULL REFERENCES perfis_aluno(objeto),
    codigo_objeto_contas_instituicao UUID REFERENCES contas(objeto),
    data_local DATE NOT NULL,
    tecnologia VARCHAR(30) NOT NULL,
    situacao VARCHAR(24) NOT NULL DEFAULT 'EM_ANDAMENTO',
    codigo TEXT NOT NULL DEFAULT '',
    revisao INTEGER NOT NULL DEFAULT 0,
    iniciada_em TIMESTAMPTZ NOT NULL,
    prazo_em TIMESTAMPTZ NOT NULL,
    enviada_em TIMESTAMPTZ,
    nota_base NUMERIC(5,2),
    multiplicador NUMERIC(3,1),
    pontos INTEGER,
    feedback TEXT,
    criterios JSONB,
    versao_modelo VARCHAR(160),
    versao_prompt VARCHAR(80),
    tentativas_avaliacao INTEGER NOT NULL DEFAULT 0,
    processando_ate TIMESTAMPTZ,
    avaliada_em TIMESTAMPTZ,
    CONSTRAINT uq_tentativa_desafio_aluno_dia UNIQUE (codigo_objeto_perfis_aluno, data_local, tecnologia),
    CONSTRAINT ck_tentativa_desafio_estado CHECK
      (situacao IN ('EM_ANDAMENTO','EM_AVALIACAO','PROCESSANDO','CONCLUIDO','FALHA_TECNICA')),
    CONSTRAINT ck_tentativa_desafio_pontos CHECK (pontos IS NULL OR pontos BETWEEN 0 AND 300),
    CONSTRAINT ck_tentativa_desafio_nota CHECK (nota_base IS NULL OR nota_base BETWEEN 0 AND 100)
);

CREATE INDEX ix_tentativas_desafio_pendentes ON tentativas_desafio (situacao, processando_ate);
CREATE INDEX ix_tentativas_desafio_ranking ON tentativas_desafio
    (codigo_objeto_contas_instituicao, data_local, tecnologia, pontos DESC)
    WHERE situacao = 'CONCLUIDO';

INSERT INTO problemas_desafio (objeto, tecnologia, versao, titulo, enunciado, exemplos, codigo_inicial, referencia, rubrica) VALUES
('bee00000-0000-4000-8000-000000000001','java',1,'Primeiro valor único',
'Implemente primeiroUnico(int[] valores), que devolve o primeiro inteiro que aparece exatamente uma vez no vetor. Devolva -1 se não existir. Considere vetor vazio, valores negativos e entradas grandes. Explique a complexidade da solução em comentário.',
'[4, 2, 4, 3, 2] → 3; [7, 7] → -1',
'public class Solucao {\n    public static int primeiroUnico(int[] valores) {\n        // Sua solução\n        return -1;\n    }\n}',
'Contar ocorrências em um mapa e percorrer o vetor original até encontrar contagem 1; retornar -1 caso contrário. Tempo O(n), espaço O(n).',
'Lógica e correção: 60%; atendimento ao contrato: 25%; casos limite e complexidade: 15%.'),
('bee00000-0000-4000-8000-000000000002','java',1,'Intervalos sobrepostos',
'Implemente mesclar(int[][] intervalos). Cada par contém início e fim, com início menor ou igual ao fim. Una intervalos que se interceptam, inclusive quando apenas se tocam, e devolva os pares ordenados pelo início. Considere entrada vazia e intervalos fora de ordem.',
'[[1,3],[2,6],[8,10]] → [[1,6],[8,10]]; [[1,2],[2,4]] → [[1,4]]',
'public class Solucao {\n    public static int[][] mesclar(int[][] intervalos) {\n        // Sua solução\n        return new int[0][0];\n    }\n}',
'Ordenar pelo início e percorrer acumulando o intervalo atual; se o próximo início for <= fim atual, unir; senão, emitir atual. Tempo O(n log n).',
'Lógica e correção: 60%; atendimento ao contrato: 25%; casos limite e complexidade: 15%.'),
('bee00000-0000-4000-8000-000000000003','python',1,'Primeiro valor único',
'Implemente primeiro_unico(valores: list[int]) -> int. Retorne o primeiro inteiro que aparece exatamente uma vez; se não houver, retorne -1. Considere lista vazia, negativos e entradas grandes. Explique a complexidade em comentário.',
'[4, 2, 4, 3, 2] → 3; [7, 7] → -1',
'def primeiro_unico(valores: list[int]) -> int:\n    # Sua solução\n    return -1',
'Contar ocorrências com dict/Counter e percorrer a lista original até encontrar contagem 1; retornar -1 caso contrário. Tempo O(n), espaço O(n).',
'Lógica e correção: 60%; atendimento ao contrato: 25%; casos limite e complexidade: 15%.'),
('bee00000-0000-4000-8000-000000000004','python',1,'Intervalos sobrepostos',
'Implemente mesclar(intervalos: list[list[int]]) -> list[list[int]]. Una pares que se interceptam, inclusive quando apenas se tocam, e retorne os intervalos ordenados pelo início. Considere lista vazia e intervalos fora de ordem.',
'[[1,3],[2,6],[8,10]] → [[1,6],[8,10]]; [[1,2],[2,4]] → [[1,4]]',
'def mesclar(intervalos: list[list[int]]) -> list[list[int]]:\n    # Sua solução\n    return []',
'Ordenar pelo início e percorrer acumulando o intervalo atual; se o próximo início for <= fim atual, unir; senão, emitir atual. Tempo O(n log n).',
'Lógica e correção: 60%; atendimento ao contrato: 25%; casos limite e complexidade: 15%.');

UPDATE problemas_desafio SET codigo_inicial = replace(codigo_inicial, '\n', chr(10));
