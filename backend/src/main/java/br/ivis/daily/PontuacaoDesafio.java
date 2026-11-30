package br.ivis.daily;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;

public final class PontuacaoDesafio {
    private PontuacaoDesafio() { }

    public record Resultado(BigDecimal multiplicador, int pontos) { }

    public static Resultado calcular(BigDecimal notaBase, Instant inicio, Instant envio) {
        if (notaBase == null || notaBase.compareTo(BigDecimal.ZERO) < 0
                || notaBase.compareTo(BigDecimal.valueOf(100)) > 0
                || inicio == null || envio == null || envio.isBefore(inicio))
            throw new IllegalArgumentException("Dados de pontuação inválidos");
        BigDecimal fator = notaBase.compareTo(BigDecimal.valueOf(70)) < 0 ? BigDecimal.ONE
                : !envio.isAfter(inicio.plusSeconds(300)) ? BigDecimal.valueOf(3)
                : !envio.isAfter(inicio.plusSeconds(600)) ? BigDecimal.valueOf(2)
                : !envio.isAfter(inicio.plusSeconds(900)) ? BigDecimal.valueOf(1.5) : BigDecimal.ONE;
        int pontos = notaBase.multiply(fator).setScale(0, RoundingMode.HALF_UP).intValue();
        return new Resultado(fator, Math.min(300, pontos));
    }
}
