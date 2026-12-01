package br.ivis.identity;

import static org.assertj.core.api.Assertions.assertThat;

import br.ivis.identity.service.MetaHabilidadeService;
import br.ivis.identity.service.MetaHabilidadeService.Criacao;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

@SpringBootTest
@ActiveProfiles("dev")
@Testcontainers
class MetaHabilidadeIntegracaoTest {
    @Container
    static final PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");

    @DynamicPropertySource
    static void propriedades(DynamicPropertyRegistry registro) {
        registro.add("spring.datasource.url", postgres::getJdbcUrl);
        registro.add("spring.datasource.username", postgres::getUsername);
        registro.add("spring.datasource.password", postgres::getPassword);
        registro.add("ivis.ia.chave-servico", () -> "chave-ia-integracao-com-mais-de-32-caracteres");
        registro.add("ivis.jwt.chave-assinatura",
                () -> java.util.Base64.getEncoder().encodeToString(new byte[32]));
    }

    @Autowired
    JdbcTemplate banco;

    @Autowired
    MetaHabilidadeService metas;

    @Test
    void atualizaProgressoComAvaliacaoDaHabilidadeEIsolaOutrosAlunos() {
        UUID aluno = criarAluno();
        UUID outro = criarAluno();
        UUID habilidade = UUID.randomUUID();
        banco.update("""
                insert into habilidades (objeto,codigo_objeto_perfis_aluno,nome,nome_normalizado,nivel)
                values (?,?,'Java','java',3)
                """, habilidade, aluno);
        var meta = metas.criar(aluno, new Criacao(habilidade, 80,
                LocalDate.now(ZoneId.of("America/Sao_Paulo")).plusDays(30)));

        registrarTreino(aluno, "Java", 3, habilidade, 72);
        registrarTreino(outro, "Java", 3, UUID.randomUUID(), 100);

        var andamento = metas.listar(aluno).getFirst();
        assertThat(andamento.id()).isEqualTo(meta.id());
        assertThat(andamento.melhorNota()).isEqualTo(72);
        assertThat(andamento.avaliacoes()).isEqualTo(1);
        assertThat(andamento.progresso()).isEqualTo(90);
        assertThat(andamento.situacao()).isEqualTo("EM_ANDAMENTO");

        banco.update("update habilidades set nome='Kotlin', nome_normalizado='kotlin' where objeto=?", habilidade);
        registrarTreino(aluno, "Kotlin", 3, habilidade, 84);
        var concluida = metas.listar(aluno).getFirst();
        assertThat(concluida.melhorNota()).isEqualTo(84);
        assertThat(concluida.progresso()).isEqualTo(100);
        assertThat(concluida.avaliacoes()).isEqualTo(2);
        assertThat(concluida.situacao()).isEqualTo("CONCLUIDA");
        assertThat(concluida.alcancadaEm()).isNotNull();
    }

    private UUID criarAluno() {
        UUID id = UUID.randomUUID();
        String email = id + "@example.test";
        banco.update("insert into contas (objeto,tipo_conta,email,email_normalizado,hash_senha) values (?,'ALUNO',?,?,'hash')",
                id, email, email);
        banco.update("insert into perfis_aluno (objeto,codigo_objeto_contas,nome) values (?,?,'Aluno')", id, id);
        return id;
    }

    private void registrarTreino(UUID aluno, String nome, int nivel, UUID habilidade, int nota) {
        UUID treino = UUID.randomUUID();
        String contexto = """
                {"habilidades":[{"nome":"%s","nivel":%d}],"objetosHabilidades":["%s"]}
                """.formatted(nome, nivel, habilidade);
        banco.update("""
                insert into treinamentos (objeto,codigo_objeto_perfis_aluno,tipo_contexto,situacao,
                    contexto_registrado,iniciado_em,finalizado_em)
                values (?,?,'HABILIDADES','CONCLUIDO',?::jsonb,now()-interval '1 minute',now())
                """, treino, aluno, contexto);
        banco.update("""
                insert into avaliacoes_treinamento
                    (codigo_objeto_treinamentos,nota,versao_modelo,versao_prompt)
                values (?,?,'teste','v1')
                """, treino, nota);
    }
}
