package br.ivis.security;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import br.ivis.identity.repository.SessaoRepository;

@Configuration(proxyBeanMethods = false)
public class ChavesJwtConfig {

    @Bean
    SecretKey chaveAssinaturaJwt(@Value("${ivis.jwt.chave-assinatura}") String valorBase64) {
        byte[] chave;
        try {
            chave = Base64.getDecoder().decode(valorBase64);
        } catch (IllegalArgumentException excecao) {
            throw new IllegalStateException("IVIS_JWT_CHAVE_ASSINATURA deve conter uma chave Base64 válida.", excecao);
        }
        if (chave.length < 32) {
            throw new IllegalStateException("IVIS_JWT_CHAVE_ASSINATURA deve conter pelo menos 32 bytes.");
        }
        return new SecretKeySpec(chave, "HmacSHA256");
    }

    @Bean
    JwtEncoder codificadorJwt(SecretKey chave) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(chave));
    }

    @Bean
    JwtDecoder decodificadorJwt(SecretKey chave, SessaoRepository sessoes) {
        NimbusJwtDecoder decodificador = NimbusJwtDecoder.withSecretKey(chave)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
        decodificador.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefaultWithIssuer("ivis"),
                jwt -> {
                    try {
                        UUID sessaoId = UUID.fromString(jwt.getClaimAsString("sid"));
                        UUID contaId = UUID.fromString(jwt.getSubject());
                        if (sessoes.findById(sessaoId)
                                .filter(sessao -> sessao.getContaId().equals(contaId) && sessao.estaAtivaEm(Instant.now()))
                                .isPresent()) return OAuth2TokenValidatorResult.success();
                    } catch (IllegalArgumentException | NullPointerException ignorada) {
                        // Um token sem sessão válida não pode autenticar uma requisição.
                    }
                    return OAuth2TokenValidatorResult.failure(new OAuth2Error("sessao_revogada"));
                }));
        return decodificador;
    }
}
