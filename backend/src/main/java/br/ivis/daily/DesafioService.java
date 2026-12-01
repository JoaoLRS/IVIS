package br.ivis.daily;

import br.ivis.ai.service.IaClient;
import br.ivis.common.error.ExcecaoNegocio;
import br.ivis.training.repository.TreinoRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.context.annotation.Lazy;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;

@Service
@Lazy(false)
public class DesafioService {
    private static final Logger log = LoggerFactory.getLogger(DesafioService.class);
    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");
    private static final String VERSAO_RUBRICA = "desafio-codigo-2";
    private final DesafioRepository dados;
    private final TreinoRepository treinos;
    private final IaClient ia;
    private final ObjectMapper json;
    private final Clock relogio;

    public DesafioService(DesafioRepository dados, TreinoRepository treinos, IaClient ia,
            ObjectMapper json, Clock relogio) {
        this.dados = dados;
        this.treinos = treinos;
        this.ia = ia;
        this.json = json;
        this.relogio = relogio;
    }

    public List<Map<String, Object>> hoje(UUID aluno) {
        acesso(aluno);
        Instant agora = relogio.instant();
        dados.expirar(agora);
        LocalDate data = data(agora);
        List<Map<String, Object>> saida = new ArrayList<>();
        for (String tecnologia : dados.tecnologias()) {
            var problema = dados.publicar(data, tecnologia);
            if (problema == null) continue;
            var tentativa = dados.porAluno(aluno, data, tecnologia);
            Map<String, Object> item = new HashMap<>();
            item.put("tecnologia", tecnologia);
            item.put("titulo", "Desafio de " + tecnologia.toUpperCase(java.util.Locale.ROOT));
            item.put("data", data);
            item.put("situacao", tentativa == null ? "DISPONIVEL" : tentativa.situacao());
            item.put("pontos", tentativa == null ? null : tentativa.pontos());
            saida.add(item);
        }
        return saida;
    }

    public Map<String, Object> apresentar(UUID aluno, String tecnologia) {
        acesso(aluno);
        Instant agora = relogio.instant();
        dados.expirar(agora);
        LocalDate data = data(agora);
        problema(data, tecnologia);
        var tentativa = dados.porAluno(aluno, data, tecnologia);
        Map<String, Object> resposta = new HashMap<>();
        resposta.put("data", data);
        resposta.put("tecnologia", tecnologia);
        resposta.put("titulo", "Desafio de " + tecnologia.toUpperCase(java.util.Locale.ROOT));
        resposta.put("situacao", tentativa == null ? "DISPONIVEL" : tentativa.situacao());
        resposta.put("tentativaId", tentativa == null ? null : tentativa.id());
        resposta.put("pontos", tentativa == null ? null : tentativa.pontos());
        resposta.put("ranking", ranking(aluno, tecnologia, data));
        resposta.put("rankingGeral", rankingGeral(aluno));
        return resposta;
    }

    public Map<String, Object> iniciar(UUID aluno, String tecnologia) {
        acesso(aluno);
        Instant agora = relogio.instant();
        LocalDate data = data(agora);
        var problema = problema(data, tecnologia);
        UUID instituicao = dados.instituicaoAtiva(aluno);
        dados.iniciar(aluno, instituicao, data, tecnologia, dados.desafioId(data, tecnologia),
                problema.codigoInicial(), agora);
        return vista(dados.porAluno(aluno, data, tecnologia));
    }

    public Map<String, Object> consultar(UUID aluno, UUID id) {
        alunoAtivo(aluno);
        dados.expirar(relogio.instant());
        return vista(tentativa(aluno, id));
    }

    public Map<String, Object> salvar(UUID aluno, UUID id, int revisao, String codigo) {
        acesso(aluno);
        if (codigo == null || codigo.length() > 20000 || revisao < 0)
            throw erro(HttpStatus.BAD_REQUEST, "codigo_invalido", "O código informado é inválido.");
        Instant agora = relogio.instant();
        dados.expirar(agora);
        if (!dados.salvar(id, aluno, revisao, codigo, agora))
            throw erro(HttpStatus.CONFLICT, "revisao_conflitante",
                    "O prazo ou a revisão do código mudou. Atualize a tentativa.");
        return vista(tentativa(aluno, id));
    }

    public Map<String, Object> submeter(UUID aluno, UUID id) {
        acesso(aluno);
        Instant agora = relogio.instant();
        dados.expirar(agora);
        var existente = tentativa(aluno, id);
        if ("EM_ANDAMENTO".equals(existente.situacao())) dados.submeter(id, aluno, agora);
        return vista(tentativa(aluno, id));
    }

    public Map<String, Object> repetirAvaliacao(UUID aluno, UUID id) {
        acesso(aluno);
        if (!dados.tentarNovamente(id, aluno))
            throw erro(HttpStatus.CONFLICT, "estado_invalido", "A tentativa não está aguardando recuperação.");
        return vista(tentativa(aluno, id));
    }

    public Map<String, Object> ranking(UUID aluno, String tecnologia, LocalDate data) {
        acesso(aluno);
        if (!dados.tecnologias().contains(tecnologia) || data.isAfter(data(relogio.instant())))
            throw erro(HttpStatus.BAD_REQUEST, "ranking_invalido", "Ranking não disponível para a data informada.");
        UUID instituicao = dados.instituicaoAtiva(aluno);
        if (instituicao == null) return Map.of("disponivel", false, "posicoes", List.of());
        var posicoes = dados.ranking(instituicao, data, tecnologia, aluno);
        return Map.of("disponivel", true, "posicoes", posicoes);
    }

    public Map<String, Object> rankingGeral(UUID aluno) {
        acesso(aluno);
        UUID instituicao = dados.instituicaoAtiva(aluno);
        if (instituicao == null) return Map.of("disponivel", false, "posicoes", List.of());
        return Map.of("disponivel", true, "posicoes", dados.rankingGeral(instituicao, aluno));
    }

    public List<DesafioRepository.Historico> historico(UUID aluno) {
        alunoAtivo(aluno);
        dados.expirar(relogio.instant());
        return dados.historico(aluno);
    }

    @Scheduled(fixedDelay = 5000)
    public void processarPendentes() {
        Instant agora = relogio.instant();
        dados.expirar(agora);
        for (UUID id : dados.pendentes(agora)) {
            if (!dados.reservar(id, agora)) continue;
            try {
                avaliar(dados.porId(id));
            } catch (RuntimeException erro) {
                log.warn("Avaliação do desafio falhou: tentativa={}, tipo={}", id,
                        erro.getClass().getSimpleName());
                dados.falhar(id, relogio.instant());
            }
        }
    }

    private void avaliar(DesafioRepository.Tentativa tentativa) {
        if (tentativa.codigo().isBlank() || tentativa.revisao() == 0) {
            dados.concluir(tentativa.id(), BigDecimal.ZERO, BigDecimal.ONE, 0,
                    "Nenhuma solução foi escrita e salva dentro do prazo.", "[]", "sem_avaliacao", VERSAO_RUBRICA);
            return;
        }
        var p = tentativa.problema();
        var resposta = ia.avaliarCodigo(new DesafioIaContrato.Entrada(tentativa.id().toString(),
                p.tecnologia(), p.titulo(), p.enunciado(), p.referencia(), p.rubrica(),
                tentativa.codigo()));
        BigDecimal nota = resposta.notaBase();
        if (nota == null || nota.compareTo(BigDecimal.ZERO) < 0 || nota.compareTo(BigDecimal.valueOf(100)) > 0
                || resposta.criterios() == null || resposta.criterios().size() != 4
                || resposta.feedback() == null || resposta.feedback().isBlank())
            throw new IllegalArgumentException("Avaliação da IA fora do contrato");
        Set<String> esperados = Set.of("ESTRATEGIA", "IMPLEMENTACAO", "CONTRATO", "CASOS_LIMITE");
        if (!resposta.criterios().stream().map(DesafioIaContrato.Criterio::nome).collect(java.util.stream.Collectors.toSet())
                .equals(esperados)) throw new IllegalArgumentException("Critérios inválidos");
        BigDecimal calculada = resposta.criterios().stream().map(c -> {
            if (c.nota() == null || c.nota() < 0 || c.nota() > 100 || c.justificativa() == null
                    || c.justificativa().isBlank()) throw new IllegalArgumentException("Critério inválido");
            int peso = switch (c.nome()) {
                case "ESTRATEGIA" -> 45;
                case "IMPLEMENTACAO" -> 30;
                case "CONTRATO" -> 15;
                case "CASOS_LIMITE" -> 10;
                default -> throw new IllegalArgumentException("Critério inválido");
            };
            return BigDecimal.valueOf((long) c.nota() * peso);
        }).reduce(BigDecimal.ZERO, BigDecimal::add).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        if (nota.compareTo(calculada) != 0) throw new IllegalArgumentException("Nota incoerente com rubrica");
        if (!VERSAO_RUBRICA.equals(resposta.versaoPrompt()))
            throw new IllegalArgumentException("Versão da rubrica da IA desatualizada");
        if (!dados.aceitarVersaoAvaliador(tentativa.data(), tentativa.tecnologia(),
                resposta.versaoModelo(), resposta.versaoPrompt()))
            throw new IllegalArgumentException("Versão do avaliador diferente da usada no desafio diário");
        var pontuacao = PontuacaoDesafio.calcular(nota, tentativa.inicio(), tentativa.envio());
        dados.concluir(tentativa.id(), nota, pontuacao.multiplicador(), pontuacao.pontos(),
                resposta.feedback(), json.writeValueAsString(resposta.criterios()),
                resposta.versaoModelo(), resposta.versaoPrompt());
    }

    private Map<String, Object> vista(DesafioRepository.Tentativa t) {
        Map<String, Object> r = new HashMap<>();
        r.put("id", t.id());
        r.put("data", t.data());
        r.put("tecnologia", t.tecnologia());
        r.put("situacao", t.situacao());
        r.put("titulo", t.problema().titulo());
        r.put("enunciado", t.problema().enunciado());
        r.put("exemplos", t.problema().exemplos());
        r.put("codigo", t.codigo());
        r.put("revisao", t.revisao());
        r.put("iniciadaEm", t.inicio());
        r.put("prazoEm", t.prazo());
        r.put("enviadaEm", t.envio());
        r.put("notaBase", t.notaBase());
        r.put("multiplicador", t.multiplicador());
        r.put("pontos", t.pontos());
        r.put("feedback", t.feedback());
        r.put("criterios", t.criterios() == null ? List.of() : json.readTree(t.criterios()));
        return r;
    }

    private DesafioRepository.Problema problema(LocalDate data, String tecnologia) {
        if (!dados.tecnologias().contains(tecnologia)) throw erro(HttpStatus.NOT_FOUND,
                "tecnologia_nao_encontrada", "Tecnologia não disponível para desafios.");
        var p = dados.publicar(data, tecnologia);
        if (p == null) throw erro(HttpStatus.SERVICE_UNAVAILABLE,
                "desafio_indisponivel", "Não há desafio validado para esta tecnologia.");
        return p;
    }

    private DesafioRepository.Tentativa tentativa(UUID aluno, UUID id) {
        var t = dados.porId(id, aluno);
        if (t == null) throw erro(HttpStatus.NOT_FOUND, "tentativa_nao_encontrada", "Tentativa não encontrada.");
        return t;
    }

    private void acesso(UUID aluno) {
        if (!treinos.alunoComAcesso(aluno)) throw erro(HttpStatus.FORBIDDEN, "acesso_negado",
                "É necessário um acesso ativo para participar dos desafios.");
    }

    private void alunoAtivo(UUID aluno) {
        if (!treinos.alunoAtivo(aluno)) throw erro(HttpStatus.FORBIDDEN, "acesso_negado",
                "O histórico está disponível apenas para alunos ativos.");
    }

    private LocalDate data(Instant instante) { return instante.atZone(FUSO).toLocalDate(); }

    private static ExcecaoNegocio erro(HttpStatus status, String codigo, String texto) {
        return new ExcecaoNegocio(status, codigo, texto);
    }
}

@Configuration
@EnableScheduling
@Lazy(false)
class ConfiguracaoDesafios {
    @Bean Clock relogioDesafios() { return Clock.systemUTC(); }
}
