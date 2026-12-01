package br.ivis.daily;

import br.ivis.common.error.ExcecaoNegocio;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1/desafios")
public class DesafioController {
    private final DesafioService servico;

    public DesafioController(DesafioService servico) { this.servico = servico; }

    @GetMapping("/hoje")
    public List<Map<String, Object>> hoje(@AuthenticationPrincipal Jwt jwt) {
        return servico.hoje(aluno(jwt));
    }

    @GetMapping("/hoje/{tecnologia}")
    public Map<String, Object> apresentar(@AuthenticationPrincipal Jwt jwt,
            @PathVariable String tecnologia) {
        return servico.apresentar(aluno(jwt), tecnologia);
    }

    @PostMapping("/hoje/{tecnologia}/tentativa")
    public Map<String, Object> iniciar(@AuthenticationPrincipal Jwt jwt,
            @PathVariable String tecnologia) {
        return servico.iniciar(aluno(jwt), tecnologia);
    }

    @GetMapping("/tentativas/{id}")
    public Map<String, Object> consultar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return servico.consultar(aluno(jwt), id);
    }

    @PutMapping("/tentativas/{id}/codigo")
    public Map<String, Object> salvar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
            @RequestBody Codigo entrada) {
        if (entrada == null || entrada.revisao() == null)
            throw new ExcecaoNegocio(HttpStatus.BAD_REQUEST, "codigo_invalido", "Informe código e revisão.");
        return servico.salvar(aluno(jwt), id, entrada.revisao(), entrada.codigo());
    }

    @PostMapping("/tentativas/{id}/submeter")
    public Map<String, Object> submeter(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return servico.submeter(aluno(jwt), id);
    }

    @PostMapping("/tentativas/{id}/reavaliar")
    public Map<String, Object> reavaliar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return servico.repetirAvaliacao(aluno(jwt), id);
    }

    @GetMapping("/ranking")
    public Map<String, Object> ranking(@AuthenticationPrincipal Jwt jwt,
            @RequestParam String tecnologia, @RequestParam LocalDate data) {
        return servico.ranking(aluno(jwt), tecnologia, data);
    }

    @GetMapping("/ranking/geral")
    public Map<String, Object> rankingGeral(@AuthenticationPrincipal Jwt jwt) {
        return servico.rankingGeral(aluno(jwt));
    }

    @GetMapping("/historico")
    public List<DesafioRepository.Historico> historico(@AuthenticationPrincipal Jwt jwt) {
        return servico.historico(aluno(jwt));
    }

    public record Codigo(String codigo, Integer revisao) { }

    private static UUID aluno(Jwt jwt) { return UUID.fromString(jwt.getSubject()); }
}
