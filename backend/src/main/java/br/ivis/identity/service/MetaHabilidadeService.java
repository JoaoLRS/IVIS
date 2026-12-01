package br.ivis.identity.service;

import br.ivis.common.error.ExcecaoNegocio;
import br.ivis.identity.model.HabilidadePerfilModel;
import br.ivis.identity.repository.HabilidadePerfilRepository;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.sql.Date;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MetaHabilidadeService {
    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");
    private final NamedParameterJdbcTemplate db;
    private final IdentidadeService identidade;
    private final HabilidadePerfilRepository habilidades;

    public MetaHabilidadeService(NamedParameterJdbcTemplate db, IdentidadeService identidade,
            HabilidadePerfilRepository habilidades) {
        this.db = db;
        this.identidade = identidade;
        this.habilidades = habilidades;
    }

    public record Criacao(@NotNull UUID habilidadeId, @NotNull @Min(1) @Max(100) Integer notaAlvo,
            @NotNull LocalDate prazo) { }

    public record Meta(UUID id, UUID habilidadeId, String habilidade, int nivel, int notaAlvo,
            LocalDate prazo, Instant criadoEm, int melhorNota, int avaliacoes, int progresso,
            Instant alcancadaEm, String situacao) { }

    @Transactional(readOnly = true)
    public List<Meta> listar(UUID alunoId) {
        exigirAluno(alunoId);
        return consultar(alunoId, null);
    }

    @Transactional
    public Meta criar(UUID alunoId, Criacao entrada) {
        exigirAluno(alunoId);
        LocalDate hoje = LocalDate.now(FUSO);
        if (entrada.prazo().isBefore(hoje) || entrada.prazo().isAfter(hoje.plusYears(1))) {
            throw new ExcecaoNegocio(HttpStatus.BAD_REQUEST, "prazo_invalido",
                    "Escolha um prazo entre hoje e um ano a partir de hoje.");
        }
        HabilidadePerfilModel habilidade = habilidades.findByIdAndContaAlunoId(entrada.habilidadeId(), alunoId)
                .orElseThrow(() -> new ExcecaoNegocio(HttpStatus.NOT_FOUND, "habilidade_nao_encontrada",
                        "Habilidade não encontrada no seu perfil."));
        UUID id = UUID.randomUUID();
        db.update("""
                insert into metas_habilidade (objeto, codigo_objeto_perfis_aluno, codigo_objeto_habilidades,
                    nome_habilidade, nivel_habilidade, nota_alvo, prazo)
                values (:id, :aluno, :habilidade, :nome, :nivel, :nota, :prazo)
                """, new MapSqlParameterSource()
                .addValue("id", id).addValue("aluno", alunoId).addValue("habilidade", habilidade.getId())
                .addValue("nome", habilidade.getNome()).addValue("nivel", habilidade.getNivel())
                .addValue("nota", entrada.notaAlvo()).addValue("prazo", Date.valueOf(entrada.prazo())));
        return consultar(alunoId, id).getFirst();
    }

    @Transactional
    public void excluir(UUID alunoId, UUID id) {
        exigirAluno(alunoId);
        int removidas = db.update("""
                delete from metas_habilidade where objeto=:id and codigo_objeto_perfis_aluno=:aluno
                """, new MapSqlParameterSource().addValue("id", id).addValue("aluno", alunoId));
        if (removidas == 0) {
            throw new ExcecaoNegocio(HttpStatus.NOT_FOUND, "meta_nao_encontrada", "Meta não encontrada.");
        }
    }

    private void exigirAluno(UUID alunoId) {
        if (!"ALUNO".equals(identidade.buscarMinhaConta(alunoId).tipoConta())) {
            throw new ExcecaoNegocio(HttpStatus.FORBIDDEN, "acesso_negado",
                    "Apenas alunos podem gerenciar metas por habilidade.");
        }
    }

    private List<Meta> consultar(UUID alunoId, UUID id) {
        return db.query("""
                select m.*, coalesce(p.melhor_nota, 0) as melhor_nota,
                    coalesce(p.avaliacoes, 0) as avaliacoes, p.alcancada_em
                from metas_habilidade m
                left join lateral (
                    select max(a.nota) as melhor_nota, count(*) as avaliacoes,
                        min(t.finalizado_em) filter (where a.nota >= m.nota_alvo) as alcancada_em
                    from treinamentos t
                    join avaliacoes_treinamento a on a.codigo_objeto_treinamentos = t.objeto
                    where t.codigo_objeto_perfis_aluno = m.codigo_objeto_perfis_aluno
                        and t.tipo_contexto = 'HABILIDADES' and t.situacao = 'CONCLUIDO'
                        and t.finalizado_em >= m.criado_em
                        and (t.finalizado_em at time zone 'America/Sao_Paulo')::date <= m.prazo
                        and (
                            exists (
                                select 1 from jsonb_array_elements_text(
                                    case when jsonb_typeof(t.contexto_registrado -> 'objetosHabilidades') = 'array'
                                        then t.contexto_registrado -> 'objetosHabilidades' else '[]'::jsonb end
                                ) as h(objeto) where h.objeto = m.codigo_objeto_habilidades::text
                            )
                            or (jsonb_typeof(t.contexto_registrado -> 'objetosHabilidades') is distinct from 'array'
                              and exists (
                                select 1 from jsonb_to_recordset(
                                    case when jsonb_typeof(t.contexto_registrado -> 'habilidades') = 'array'
                                        then t.contexto_registrado -> 'habilidades' else '[]'::jsonb end
                                ) as h(nome text, nivel integer)
                                where h.nome = m.nome_habilidade and h.nivel = m.nivel_habilidade
                              ))
                        )
                ) p on true
                where m.codigo_objeto_perfis_aluno = :aluno and (cast(:id as uuid) is null or m.objeto = :id)
                order by m.criado_em desc
                """, new MapSqlParameterSource().addValue("aluno", alunoId).addValue("id", id), (rs, row) -> {
                    int alvo = rs.getInt("nota_alvo");
                    int melhor = rs.getInt("melhor_nota");
                    Timestamp alcance = rs.getTimestamp("alcancada_em");
                    LocalDate prazo = rs.getDate("prazo").toLocalDate();
                    String situacao = alcance != null ? "CONCLUIDA"
                            : prazo.isBefore(LocalDate.now(FUSO)) ? "EXPIRADA" : "EM_ANDAMENTO";
                    return new Meta(rs.getObject("objeto", UUID.class),
                            rs.getObject("codigo_objeto_habilidades", UUID.class),
                            rs.getString("nome_habilidade"), rs.getInt("nivel_habilidade"), alvo, prazo,
                            rs.getTimestamp("criado_em").toInstant(), melhor, rs.getInt("avaliacoes"),
                            Math.min(100, (int) Math.round(melhor * 100.0 / alvo)),
                            alcance == null ? null : alcance.toInstant(), situacao);
                });
    }
}
