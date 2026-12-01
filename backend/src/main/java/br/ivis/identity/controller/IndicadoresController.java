package br.ivis.identity.controller;

import br.ivis.identity.service.IndicadoresService;
import br.ivis.identity.service.IndicadoresService.Painel;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1/indicadores")
public class IndicadoresController {
    private final IndicadoresService servico;

    public IndicadoresController(IndicadoresService servico) { this.servico = servico; }

    @GetMapping("/me")
    public Painel meusIndicadores(@AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) LocalDate inicio, @RequestParam(required = false) LocalDate fim) {
        return servico.individual(UUID.fromString(jwt.getSubject()), inicio, fim);
    }

    @GetMapping("/instituicao")
    public Painel turma(@AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) UUID contratoId,
            @RequestParam(required = false) LocalDate inicio, @RequestParam(required = false) LocalDate fim) {
        return servico.turma(UUID.fromString(jwt.getSubject()), contratoId, inicio, fim);
    }

    @GetMapping("/instituicao/alunos/{vinculoId}")
    public Painel aluno(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID vinculoId,
            @RequestParam(required = false) LocalDate inicio, @RequestParam(required = false) LocalDate fim) {
        return servico.alunoVinculado(UUID.fromString(jwt.getSubject()), vinculoId, inicio, fim);
    }
}
