package br.ivis.identity.controller;

import br.ivis.identity.service.MetaHabilidadeService;
import br.ivis.identity.service.MetaHabilidadeService.Criacao;
import br.ivis.identity.service.MetaHabilidadeService.Meta;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1/metas-habilidade")
public class MetaHabilidadeController {
    private final MetaHabilidadeService servico;

    public MetaHabilidadeController(MetaHabilidadeService servico) {
        this.servico = servico;
    }

    @GetMapping
    public List<Meta> listar(@AuthenticationPrincipal Jwt jwt) {
        return servico.listar(UUID.fromString(jwt.getSubject()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Meta criar(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody Criacao entrada) {
        return servico.criar(UUID.fromString(jwt.getSubject()), entrada);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        servico.excluir(UUID.fromString(jwt.getSubject()), id);
    }
}
