from app.perguntas import pergunta_repetida


def test_detecta_repeticao_literal_e_reformulacao_do_mesmo_tema() -> None:
    anterior = "Como implementar equals() e hashCode() em Java ao usar HashMap?"

    assert pergunta_repetida(anterior, [anterior])
    assert pergunta_repetida(
        "Por que equals() e hashCode() precisam ser consistentes em um HashMap?",
        [anterior],
    )


def test_permite_assuntos_diferentes_da_mesma_habilidade() -> None:
    assert not pergunta_repetida(
        "Como utilizar Streams para filtrar uma lista?",
        ["Como implementar equals() e hashCode() em Java ao usar HashMap?"],
    )
