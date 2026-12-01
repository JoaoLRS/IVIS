package br.ivis.daily;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class DesafioRepository {
    private final JdbcTemplate db;

    public DesafioRepository(JdbcTemplate db) { this.db = db; }

    public record Problema(UUID id, String tecnologia, String titulo, String enunciado,
            String exemplos, String codigoInicial, String referencia, String rubrica) { }
    public record Tentativa(UUID id, UUID alunoId, UUID instituicaoId, LocalDate data,
            String tecnologia, String situacao, String codigo, int revisao, Instant inicio,
            Instant prazo, Instant envio, BigDecimal notaBase, BigDecimal multiplicador,
            Integer pontos, String feedback, String criterios, String versaoModelo,
            String versaoPrompt, Problema problema) { }
    public record Posicao(int posicao, String nome, int pontos, boolean propria) { }
    public record PosicaoGeral(int posicao, String nome, long pontos,
            int desafiosConcluidos, boolean propria) { }
    public record Historico(UUID tentativaId, LocalDate data, String tecnologia,
            String titulo, String situacao, Integer pontos) { }

    public List<String> tecnologias() {
        return db.queryForList("select distinct tecnologia from problemas_desafio where ativo=true order by tecnologia",
                String.class);
    }

    public Problema publicar(LocalDate data, String tecnologia) {
        var existentes = db.query("""
                select p.* from desafios_diarios d join problemas_desafio p on p.objeto=d.codigo_objeto_problemas_desafio
                where d.data_local=? and d.tecnologia=?
                """, (rs, n) -> problema(rs), data, tecnologia);
        if (!existentes.isEmpty()) return existentes.getFirst();
        List<UUID> ids = db.query("select objeto from problemas_desafio where tecnologia=? and ativo=true order by objeto",
                (rs, n) -> rs.getObject(1, UUID.class), tecnologia);
        if (ids.size() < 2) return null;
        var anteriores = db.query("""
                select codigo_objeto_problemas_desafio from desafios_diarios
                where data_local=? and tecnologia=?
                """, (rs, n) -> rs.getObject(1, UUID.class), data.minusDays(1), tecnologia);
        int indice = Math.floorMod(data.toEpochDay(), ids.size());
        if (!anteriores.isEmpty() && ids.get(indice).equals(anteriores.getFirst()))
            indice = (indice + 1) % ids.size();
        db.update("""
                insert into desafios_diarios(objeto,data_local,tecnologia,codigo_objeto_problemas_desafio)
                values (?,?,?,?) on conflict (data_local,tecnologia) do nothing
                """, UUID.randomUUID(), data, tecnologia, ids.get(indice));
        return db.queryForObject("""
                select p.* from desafios_diarios d join problemas_desafio p on p.objeto=d.codigo_objeto_problemas_desafio
                where d.data_local=? and d.tecnologia=?
                """, (rs, n) -> problema(rs), data, tecnologia);
    }

    public UUID instituicaoAtiva(UUID aluno) {
        var lista = db.query("""
                select c.codigo_objeto_contas from vinculos_institucionais v
                join contratos c on c.objeto=v.codigo_objeto_contratos
                where v.codigo_objeto_perfis_aluno=? and v.situacao='ATIVO' and v.desvinculado_em is null
                  and c.situacao='ATIVO' and c.encerrado_em is null
                  and (c.expira_em is null or c.expira_em>now()) limit 1
                """, (rs, n) -> rs.getObject(1, UUID.class), aluno);
        return lista.isEmpty() ? null : lista.getFirst();
    }

    public Tentativa porAluno(UUID aluno, LocalDate data, String tecnologia) {
        var lista = db.query(base() + " where t.codigo_objeto_perfis_aluno=? and t.data_local=? and t.tecnologia=?",
                (rs, n) -> tentativa(rs), aluno, data, tecnologia);
        return lista.isEmpty() ? null : lista.getFirst();
    }

    public Tentativa porId(UUID id, UUID aluno) {
        var lista = db.query(base() + " where t.objeto=? and t.codigo_objeto_perfis_aluno=?",
                (rs, n) -> tentativa(rs), id, aluno);
        return lista.isEmpty() ? null : lista.getFirst();
    }

    public Tentativa porId(UUID id) {
        return db.queryForObject(base() + " where t.objeto=?", (rs, n) -> tentativa(rs), id);
    }

    public void iniciar(UUID aluno, UUID instituicao, LocalDate data, String tecnologia,
            UUID desafio, String codigoInicial, Instant inicio) {
        db.update("""
                insert into tentativas_desafio(objeto,codigo_objeto_desafios_diarios,
                  codigo_objeto_perfis_aluno,codigo_objeto_contas_instituicao,data_local,tecnologia,
                  codigo,iniciada_em,prazo_em)
                values (?,?,?,?,?,?,?,?,?) on conflict (codigo_objeto_perfis_aluno,data_local,tecnologia) do nothing
                """, UUID.randomUUID(), desafio, aluno, instituicao, data, tecnologia, codigoInicial,
                Timestamp.from(inicio), Timestamp.from(inicio.plusSeconds(1200)));
    }

    public UUID desafioId(LocalDate data, String tecnologia) {
        return db.queryForObject("select objeto from desafios_diarios where data_local=? and tecnologia=?",
                UUID.class, data, tecnologia);
    }

    public boolean aceitarVersaoAvaliador(LocalDate data, String tecnologia, String modelo, String prompt) {
        db.update("""
                update desafios_diarios set versao_modelo=?,versao_prompt=?
                where data_local=? and tecnologia=? and versao_modelo is null
                """, modelo, prompt, data, tecnologia);
        return db.queryForObject("""
                select versao_modelo=? and versao_prompt=? from desafios_diarios
                where data_local=? and tecnologia=?
                """, Boolean.class, modelo, prompt, data, tecnologia);
    }

    public boolean salvar(UUID id, UUID aluno, int revisao, String codigo, Instant agora) {
        return db.update("""
                update tentativas_desafio set codigo=?, revisao=revisao+1
                where objeto=? and codigo_objeto_perfis_aluno=? and revisao=?
                  and situacao='EM_ANDAMENTO' and prazo_em>?
                """, codigo, id, aluno, revisao, Timestamp.from(agora)) == 1;
    }

    public void expirar(Instant agora) {
        db.update("""
                update tentativas_desafio set situacao='EM_AVALIACAO', enviada_em=prazo_em
                where situacao='EM_ANDAMENTO' and prazo_em<=?
                """, Timestamp.from(agora));
    }

    public boolean submeter(UUID id, UUID aluno, Instant agora) {
        return db.update("""
                update tentativas_desafio set situacao='EM_AVALIACAO', enviada_em=?
                where objeto=? and codigo_objeto_perfis_aluno=?
                  and situacao='EM_ANDAMENTO' and prazo_em>=?
                """, Timestamp.from(agora), id, aluno, Timestamp.from(agora)) == 1;
    }

    public List<UUID> pendentes(Instant agora) {
        return db.query("""
                select objeto from tentativas_desafio
                where situacao='EM_AVALIACAO' or
                  (situacao in ('PROCESSANDO','FALHA_TECNICA') and processando_ate<?
                   and tentativas_avaliacao<3)
                order by enviada_em limit 10
                """, (rs, n) -> rs.getObject(1, UUID.class), Timestamp.from(agora));
    }

    public boolean reservar(UUID id, Instant agora) {
        return db.update("""
                update tentativas_desafio set situacao='PROCESSANDO', tentativas_avaliacao=tentativas_avaliacao+1,
                  processando_ate=? where objeto=? and
                  (situacao='EM_AVALIACAO' or
                   (situacao in ('PROCESSANDO','FALHA_TECNICA') and processando_ate<?
                    and tentativas_avaliacao<3))
                """, Timestamp.from(agora.plusSeconds(900)), id, Timestamp.from(agora)) == 1;
    }

    public void concluir(UUID id, BigDecimal nota, BigDecimal multiplicador, int pontos,
            String feedback, String criterios, String modelo, String prompt) {
        db.update("""
                update tentativas_desafio set situacao='CONCLUIDO', nota_base=?, multiplicador=?,
                  pontos=?, feedback=?, criterios=cast(? as jsonb), versao_modelo=?,
                  versao_prompt=?, avaliada_em=now(), processando_ate=null
                where objeto=? and situacao='PROCESSANDO'
                """, nota, multiplicador, pontos, feedback, criterios, modelo, prompt, id);
    }

    public void falhar(UUID id, Instant agora) {
        db.update("""
                update tentativas_desafio set situacao='FALHA_TECNICA',processando_ate=?
                where objeto=? and situacao='PROCESSANDO'
                """, Timestamp.from(agora.plusSeconds(30)), id);
    }

    public boolean tentarNovamente(UUID id, UUID aluno) {
        return db.update("""
                update tentativas_desafio set situacao='EM_AVALIACAO',tentativas_avaliacao=0,
                  processando_ate=null where objeto=? and codigo_objeto_perfis_aluno=?
                  and situacao='FALHA_TECNICA'
                """, id, aluno) == 1;
    }

    public List<Posicao> ranking(UUID instituicao, LocalDate data, String tecnologia, UUID aluno) {
        return db.query("""
                select posicao,nome,pontos,codigo_objeto_perfis_aluno from (
                  select rank() over (order by t.pontos desc)::integer posicao,
                    row_number() over (order by t.pontos desc,p.nome,p.objeto)::integer ordem,
                    p.nome,t.pontos,t.codigo_objeto_perfis_aluno
                  from tentativas_desafio t join perfis_aluno p on p.objeto=t.codigo_objeto_perfis_aluno
                  where t.codigo_objeto_contas_instituicao=? and t.data_local=?
                    and t.tecnologia=? and t.situacao='CONCLUIDO'
                    and exists (select 1 from vinculos_institucionais v
                      join contratos c on c.objeto=v.codigo_objeto_contratos
                      where v.codigo_objeto_perfis_aluno=t.codigo_objeto_perfis_aluno
                        and v.situacao='ATIVO' and v.desvinculado_em is null
                        and c.codigo_objeto_contas=t.codigo_objeto_contas_instituicao
                        and c.situacao='ATIVO' and c.encerrado_em is null
                        and (c.expira_em is null or c.expira_em>now()))
                ) classificados
                where ordem<=100 or codigo_objeto_perfis_aluno=?
                order by ordem
                """, (rs, n) -> new Posicao(rs.getInt("posicao"), rs.getString("nome"),
                        rs.getInt("pontos"), aluno.equals(rs.getObject("codigo_objeto_perfis_aluno", UUID.class))),
                instituicao, data, tecnologia, aluno);
    }

    public List<PosicaoGeral> rankingGeral(UUID instituicao, UUID aluno) {
        return db.query("""
                with membros as (
                  select distinct p.objeto, p.nome from perfis_aluno p
                  join vinculos_institucionais v on v.codigo_objeto_perfis_aluno=p.objeto
                  join contratos c on c.objeto=v.codigo_objeto_contratos
                  where c.codigo_objeto_contas=? and v.situacao='ATIVO'
                    and v.desvinculado_em is null and c.situacao='ATIVO'
                    and c.encerrado_em is null and (c.expira_em is null or c.expira_em>now())
                ), totais as (
                  select m.objeto,m.nome,coalesce(sum(t.pontos),0)::bigint pontos,
                    count(t.objeto)::integer desafios_concluidos
                  from membros m left join tentativas_desafio t
                    on t.codigo_objeto_perfis_aluno=m.objeto
                    and t.codigo_objeto_contas_instituicao=? and t.situacao='CONCLUIDO'
                  group by m.objeto,m.nome
                ), classificados as (
                  select rank() over (order by pontos desc)::integer posicao,
                    row_number() over (order by pontos desc,nome,objeto)::integer ordem,
                    objeto,nome,pontos,desafios_concluidos from totais
                )
                select posicao,nome,pontos,desafios_concluidos,objeto from classificados
                where ordem<=100 or objeto=? order by ordem
                """, (rs, n) -> new PosicaoGeral(rs.getInt("posicao"), rs.getString("nome"),
                        rs.getLong("pontos"), rs.getInt("desafios_concluidos"),
                        aluno.equals(rs.getObject("objeto", UUID.class))),
                instituicao, instituicao, aluno);
    }

    public List<Historico> historico(UUID aluno) {
        return db.query("""
                select t.objeto,t.data_local,t.tecnologia,p.titulo,t.situacao,t.pontos
                from tentativas_desafio t
                join desafios_diarios d on d.objeto=t.codigo_objeto_desafios_diarios
                join problemas_desafio p on p.objeto=d.codigo_objeto_problemas_desafio
                where t.codigo_objeto_perfis_aluno=?
                order by t.data_local desc,t.iniciada_em desc limit 50
                """, (rs, n) -> new Historico(rs.getObject("objeto", UUID.class),
                        rs.getObject("data_local", LocalDate.class), rs.getString("tecnologia"),
                        rs.getString("titulo"), rs.getString("situacao"),
                        (Integer) rs.getObject("pontos")), aluno);
    }

    private static String base() {
        return """
                select t.*,p.objeto as problema_id,p.titulo,p.enunciado,p.exemplos,
                  p.codigo_inicial,p.referencia,p.rubrica
                from tentativas_desafio t join desafios_diarios d on d.objeto=t.codigo_objeto_desafios_diarios
                join problemas_desafio p on p.objeto=d.codigo_objeto_problemas_desafio
                """;
    }

    private static Problema problema(ResultSet rs) throws SQLException {
        return new Problema(rs.getObject("objeto", UUID.class), rs.getString("tecnologia"),
                rs.getString("titulo"), rs.getString("enunciado"), rs.getString("exemplos"),
                rs.getString("codigo_inicial"), rs.getString("referencia"), rs.getString("rubrica"));
    }

    private static Tentativa tentativa(ResultSet rs) throws SQLException {
        Problema p = new Problema(rs.getObject("problema_id", UUID.class), rs.getString("tecnologia"),
                rs.getString("titulo"), rs.getString("enunciado"), rs.getString("exemplos"),
                rs.getString("codigo_inicial"), rs.getString("referencia"), rs.getString("rubrica"));
        return new Tentativa(rs.getObject("objeto", UUID.class),
                rs.getObject("codigo_objeto_perfis_aluno", UUID.class),
                rs.getObject("codigo_objeto_contas_instituicao", UUID.class),
                rs.getObject("data_local", LocalDate.class), rs.getString("tecnologia"),
                rs.getString("situacao"), rs.getString("codigo"), rs.getInt("revisao"),
                rs.getTimestamp("iniciada_em").toInstant(), rs.getTimestamp("prazo_em").toInstant(),
                instante(rs, "enviada_em"), rs.getBigDecimal("nota_base"),
                rs.getBigDecimal("multiplicador"), (Integer) rs.getObject("pontos"),
                rs.getString("feedback"), rs.getString("criterios"),
                rs.getString("versao_modelo"), rs.getString("versao_prompt"), p);
    }

    private static Instant instante(ResultSet rs, String coluna) throws SQLException {
        Timestamp valor = rs.getTimestamp(coluna);
        return valor == null ? null : valor.toInstant();
    }
}
