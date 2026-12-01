package br.ivis.identity;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.ivis.common.error.ExcecaoNegocio;
import br.ivis.identity.dto.ContratoIdentidade.ContaResposta;
import br.ivis.identity.repository.HabilidadePerfilRepository;
import br.ivis.identity.service.IdentidadeService;
import br.ivis.identity.service.MetaHabilidadeService;
import br.ivis.identity.service.MetaHabilidadeService.Criacao;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;

class MetaHabilidadeServiceTest {
    private final UUID aluno = UUID.randomUUID();
    private final UUID habilidade = UUID.randomUUID();
    private NamedParameterJdbcTemplate db;
    private HabilidadePerfilRepository habilidades;
    private MetaHabilidadeService servico;

    @BeforeEach
    void preparar() {
        db = mock(NamedParameterJdbcTemplate.class);
        habilidades = mock(HabilidadePerfilRepository.class);
        IdentidadeService identidade = mock(IdentidadeService.class);
        when(identidade.buscarMinhaConta(aluno)).thenReturn(new ContaResposta(
                aluno, "ALUNO", "aluno@example.com", "Aluno", null, null, null, null, null, null));
        servico = new MetaHabilidadeService(db, identidade, habilidades);
    }

    @Test
    void recusaPrazoExpiradoAntesDeGravar() {
        var entrada = new Criacao(habilidade, 80,
                LocalDate.now(ZoneId.of("America/Sao_Paulo")).minusDays(1));

        assertThatThrownBy(() -> servico.criar(aluno, entrada))
                .isInstanceOf(ExcecaoNegocio.class).hasMessageContaining("prazo");
        verify(db, never()).update(anyString(), any(MapSqlParameterSource.class));
    }

    @Test
    void recusaHabilidadeQueNaoPertenceAoAluno() {
        when(habilidades.findByIdAndContaAlunoId(habilidade, aluno)).thenReturn(Optional.empty());
        var entrada = new Criacao(habilidade, 80,
                LocalDate.now(ZoneId.of("America/Sao_Paulo")).plusDays(30));

        assertThatThrownBy(() -> servico.criar(aluno, entrada))
                .isInstanceOf(ExcecaoNegocio.class).hasMessageContaining("Habilidade não encontrada");
        verify(db, never()).update(anyString(), any(MapSqlParameterSource.class));
    }

    @Test
    void naoExcluiMetaDeOutroAluno() {
        UUID meta = UUID.randomUUID();

        assertThatThrownBy(() -> servico.excluir(aluno, meta))
                .isInstanceOf(ExcecaoNegocio.class).hasMessageContaining("Meta não encontrada");
        verify(db).update(anyString(), any(MapSqlParameterSource.class));
    }
}
