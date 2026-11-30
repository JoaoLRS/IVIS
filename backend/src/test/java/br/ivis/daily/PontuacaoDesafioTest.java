package br.ivis.daily;

import static org.junit.jupiter.api.Assertions.assertEquals;
import java.math.BigDecimal;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class PontuacaoDesafioTest {
    private static final Instant INICIO = Instant.parse("2026-11-29T12:00:00Z");

    @Test void aplicaFaixasNosLimitesInclusivos() {
        assertEquals(300, pontos("100", 300));
        assertEquals(200, pontos("100", 301));
        assertEquals(200, pontos("100", 600));
        assertEquals(150, pontos("100", 601));
        assertEquals(150, pontos("100", 900));
        assertEquals(100, pontos("100", 901));
        assertEquals(100, pontos("100", 1200));
    }

    @Test void bonusExigeSetentaPorCentoSemArredondarOlimiar() {
        assertEquals(210, pontos("70", 300));
        assertEquals(255, pontos("85", 240));
        assertEquals(70, pontos("69.50", 300));
        assertEquals(60, pontos("60", 120));
    }

    @Test void arredondaMetadeParaCimaEAplicaTeto() {
        assertEquals(106, pontos("70.50", 900));
        assertEquals(300, pontos("100", 1));
    }

    @Test void fracaoDeSegundoAposCincoMinutosSaiDaPrimeiraFaixa() {
        assertEquals(200, PontuacaoDesafio.calcular(new BigDecimal("100"), INICIO,
                INICIO.plusSeconds(300).plusMillis(1)).pontos());
    }

    private static int pontos(String nota, long segundos) {
        return PontuacaoDesafio.calcular(new BigDecimal(nota), INICIO,
                INICIO.plusSeconds(segundos)).pontos();
    }
}
