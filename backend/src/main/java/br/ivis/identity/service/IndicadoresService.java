package br.ivis.identity.service;

import br.ivis.common.error.ExcecaoNegocio;
import br.ivis.identity.dto.ContratoIdentidade.ContaResposta;
import br.ivis.identity.dto.VinculoInstitucionalResumo;
import java.sql.Date;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.TreeMap;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class IndicadoresService {
    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");
    private final NamedParameterJdbcTemplate db;
    private final IdentidadeService identidade;
    private final VinculoInstitucionalService vinculos;

    public IndicadoresService(NamedParameterJdbcTemplate db, IdentidadeService identidade,
            VinculoInstitucionalService vinculos) {
        this.db = db;
        this.identidade = identidade;
        this.vinculos = vinculos;
    }

    public record Dia(LocalDate data, int treinos, int desafios) { }
    public record Habilidade(String nome, int media, int avaliacoes) { }
    public record Painel(LocalDate inicio, LocalDate fim, int alunos, int participantes,
            int treinos, int mediaTreinos, int desafios, int mediaDesafios, int pontosDesafios,
            List<Dia> atividade, List<Habilidade> habilidades) { }

    @Transactional(readOnly = true)
    public Painel individual(UUID alunoId, LocalDate inicio, LocalDate fim) {
        ContaResposta conta = identidade.buscarMinhaConta(alunoId);
        if (!"ALUNO".equals(conta.tipoConta())) {
            throw new ExcecaoNegocio(HttpStatus.FORBIDDEN, "acesso_negado", "Apenas alunos podem consultar estes indicadores.");
        }
        return agregar(List.of(alunoId), 1, inicio, fim);
    }

    @Transactional(readOnly = true)
    public Painel alunoVinculado(UUID instituicaoId, UUID vinculoId, LocalDate inicio, LocalDate fim) {
        ContaResposta conta = vinculos.buscarAlunoVinculado(instituicaoId, vinculoId);
        return agregar(List.of(conta.id()), 1, inicio, fim);
    }

    @Transactional(readOnly = true)
    public Painel turma(UUID instituicaoId, UUID contratoId, LocalDate inicio, LocalDate fim) {
        List<VinculoInstitucionalResumo> alunos = vinculos.listarAlunos(instituicaoId);
        if (contratoId != null && alunos.stream().noneMatch(item -> contratoId.equals(item.contratoId()))) {
            boolean contratoDaInstituicao = vinculos.resumirCapacidade(instituicaoId).stream()
                    .anyMatch(item -> contratoId.equals(item.contratoId()));
            if (!contratoDaInstituicao) {
                throw new ExcecaoNegocio(HttpStatus.NOT_FOUND, "turma_nao_encontrada", "Turma não encontrada.");
            }
        }
        List<UUID> ids = alunos.stream().filter(item -> contratoId == null || contratoId.equals(item.contratoId()))
                .map(VinculoInstitucionalResumo::contaAlunoId).distinct().toList();
        return agregar(ids, ids.size(), inicio, fim);
    }

    private Painel agregar(List<UUID> ids, int totalAlunos, LocalDate inicioInformado, LocalDate fimInformado) {
        LocalDate fim = fimInformado == null ? LocalDate.now(FUSO) : fimInformado;
        LocalDate inicio = inicioInformado == null ? fim.minusDays(29) : inicioInformado;
        if (inicio.isAfter(fim) || inicio.isBefore(fim.minusDays(365)) || fim.isAfter(LocalDate.now(FUSO))) {
            throw new ExcecaoNegocio(HttpStatus.BAD_REQUEST, "periodo_invalido",
                    "Escolha um período de até 366 dias sem datas futuras.");
        }
        if (ids.isEmpty()) return new Painel(inicio, fim, totalAlunos, 0, 0, 0, 0, 0, 0, diasVazios(inicio, fim), List.of());

        var parametros = new MapSqlParameterSource().addValue("ids", ids)
                .addValue("inicioData", Date.valueOf(inicio)).addValue("fimData", Date.valueOf(fim));
        var eventos = db.query("""
                select t.codigo_objeto_perfis_aluno as aluno, (t.finalizado_em at time zone 'America/Sao_Paulo')::date as dia,
                    a.nota::numeric as nota, 0 as pontos, 'TREINO' as tipo
                from treinamentos t join avaliacoes_treinamento a on a.codigo_objeto_treinamentos=t.objeto
                where t.codigo_objeto_perfis_aluno in (:ids) and t.situacao='CONCLUIDO' and a.nota is not null
                    and (t.finalizado_em at time zone 'America/Sao_Paulo')::date between :inicioData and :fimData
                union all
                select d.codigo_objeto_perfis_aluno as aluno, d.data_local as dia,
                    d.nota_base as nota, d.pontos as pontos, 'DESAFIO' as tipo
                from tentativas_desafio d
                where d.codigo_objeto_perfis_aluno in (:ids) and d.situacao='CONCLUIDO'
                    and d.data_local between :inicioData and :fimData
                """, parametros, (rs, n) -> new Evento(rs.getObject("aluno", UUID.class),
                rs.getDate("dia").toLocalDate(), rs.getBigDecimal("nota").doubleValue(),
                rs.getInt("pontos"), rs.getString("tipo")));
        var participantes = new HashSet<UUID>();
        var atividade = new TreeMap<LocalDate, Contagem>();
        for (LocalDate dia = inicio; !dia.isAfter(fim); dia = dia.plusDays(1)) atividade.put(dia, new Contagem());
        int treinos = 0, desafios = 0, pontos = 0;
        double somaTreinos = 0, somaDesafios = 0;
        for (Evento evento : eventos) {
            participantes.add(evento.aluno());
            Contagem contagem = atividade.get(evento.dia());
            if ("TREINO".equals(evento.tipo())) {
                treinos++;
                somaTreinos += evento.nota();
                contagem.treinos++;
            } else {
                desafios++;
                somaDesafios += evento.nota();
                pontos += evento.pontos();
                contagem.desafios++;
            }
        }
        List<Habilidade> habilidades = db.query("""
                select h.nome as nome, round(avg(a.nota)) as media, count(*) as avaliacoes
                from treinamentos t join avaliacoes_treinamento a on a.codigo_objeto_treinamentos=t.objeto
                cross join lateral jsonb_to_recordset(
                    case when jsonb_typeof(t.contexto_registrado -> 'habilidades')='array'
                        then t.contexto_registrado -> 'habilidades' else '[]'::jsonb end
                ) as h(nome text, nivel integer)
                where t.codigo_objeto_perfis_aluno in (:ids) and t.situacao='CONCLUIDO' and a.nota is not null
                    and (t.finalizado_em at time zone 'America/Sao_Paulo')::date between :inicioData and :fimData
                    and h.nome is not null and h.nome <> ''
                group by h.nome order by avaliacoes desc, h.nome limit 12
                """, parametros, (rs, n) -> new Habilidade(rs.getString("nome"), rs.getInt("media"), rs.getInt("avaliacoes")));
        List<Dia> serie = atividade.entrySet().stream()
                .map(item -> new Dia(item.getKey(), item.getValue().treinos, item.getValue().desafios)).toList();
        return new Painel(inicio, fim, totalAlunos, participantes.size(), treinos,
                treinos == 0 ? 0 : (int) Math.round(somaTreinos / treinos), desafios,
                desafios == 0 ? 0 : (int) Math.round(somaDesafios / desafios), pontos, serie, habilidades);
    }

    private static List<Dia> diasVazios(LocalDate inicio, LocalDate fim) {
        List<Dia> dias = new ArrayList<>();
        for (LocalDate dia = inicio; !dia.isAfter(fim); dia = dia.plusDays(1)) dias.add(new Dia(dia, 0, 0));
        return dias;
    }

    private record Evento(UUID aluno, LocalDate dia, double nota, int pontos, String tipo) { }
    private static class Contagem { int treinos; int desafios; }
}
