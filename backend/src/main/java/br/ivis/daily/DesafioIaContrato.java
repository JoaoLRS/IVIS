package br.ivis.daily;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.DecimalMax;
import java.math.BigDecimal;
import java.util.List;

public final class DesafioIaContrato {
    private DesafioIaContrato() { }

    public record Entrada(@JsonProperty("id_correlacao") String idCorrelacao,
            String tecnologia, String titulo, String enunciado,
            String referencia, String rubrica, String codigo) { }

    public record Criterio(@NotBlank String nome, @NotNull @Min(0) @Max(100) Integer nota,
            @NotBlank @Size(max = 500) String justificativa) { }

    public record Resposta(@NotNull @DecimalMin("0") @DecimalMax("100")
            @JsonProperty("nota_base") BigDecimal notaBase,
            @NotNull @Size(min = 4, max = 4) List<@Valid Criterio> criterios,
            @NotBlank @Size(max = 1500) String feedback,
            @NotBlank @Size(max = 160) @JsonProperty("versao_modelo") String versaoModelo,
            @NotBlank @Size(max = 80) @JsonProperty("versao_prompt") String versaoPrompt) { }
}
