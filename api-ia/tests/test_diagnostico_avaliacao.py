import asyncio
import logging

import pytest
from fastapi import HTTPException

from app.schemas import GerarAvaliacaoEntrada
from app.servico import ServicoIA


def entrada_avaliacao() -> GerarAvaliacaoEntrada:
    return GerarAvaliacaoEntrada.model_validate({
        "id_correlacao": "treino-123",
        "tipo_contexto": "HABILIDADES",
        "habilidades": [{"nome": "Python", "nivel": 3}],
        "interacoes": [{"numero": 1, "pergunta": "Pergunta privada", "resposta": "Resposta privada"}],
    })


def avaliacao_base() -> dict:
    return {
        "nota": None,
        "pontos_fortes": [],
        "pontos_melhoria": [],
        "avaliacoes_por_pergunta": [{
            "numero": 1,
            "pergunta": "Pergunta privada",
            "criterios": [],
            "nivel_confianca": "BAIXA",
            "limitacao": "Sem avaliação qualitativa.",
        }],
        "avaliacao_qualitativa": False,
        "nivel_confianca": "BAIXA",
        "limitacoes": "Sem avaliação qualitativa.",
        "versao_modelo": "fake-1",
        "versao_prompt": "fake-1",
    }


@pytest.mark.parametrize("categoria,alterar", [
    ("quantidade_perguntas", lambda saida: saida.update(avaliacoes_por_pergunta=[])),
    ("numero_pergunta", lambda saida: saida["avaliacoes_por_pergunta"][0].update(numero=2)),
    ("texto_pergunta", lambda saida: saida["avaliacoes_por_pergunta"][0].update(pergunta="Outra pergunta")),
    ("esquema", lambda saida: saida.update(nivel_confianca="INVALIDO")),
])
def test_diagnostico_de_saida_invalida_sem_conteudo(caplog, categoria, alterar) -> None:
    saida = avaliacao_base()
    alterar(saida)

    class ProvedorFalso:
        async def gerar_avaliacao(self, entrada):
            return saida

    with caplog.at_level(logging.WARNING):
        with pytest.raises(HTTPException) as erro:
            asyncio.run(ServicoIA(ProvedorFalso()).gerar_avaliacao(entrada_avaliacao()))

    assert erro.value.status_code == 502
    assert erro.value.detail["codigo"] == "saida_invalida"
    assert f"categoria={categoria}" in caplog.text
    assert "id_correlacao='treino-123'" in caplog.text
    assert "Pergunta privada" not in caplog.text
    assert "Resposta privada" not in caplog.text


def test_diagnostico_de_evidencia_invalida_sem_expor_resposta(caplog) -> None:
    saida = avaliacao_base()
    saida.update(
        avaliacao_qualitativa=True,
        pontos_fortes=["Ponto forte"],
        pontos_melhoria=["Melhoria"],
    )
    saida["avaliacoes_por_pergunta"][0]["criterios"] = [
        {"criterio": nome, "nota": 3, "justificativa": "Justificativa", "trecho_resposta": "Citação incorreta"}
        for nome in ("CORRECAO_TECNICA", "COMPLETUDE", "CLAREZA")
    ]

    class ProvedorFalso:
        async def gerar_avaliacao(self, entrada):
            return saida

    with caplog.at_level(logging.WARNING):
        resultado = asyncio.run(ServicoIA(ProvedorFalso()).gerar_avaliacao(entrada_avaliacao()))

    assert all(not criterio.trecho_resposta
               for criterio in resultado.avaliacoes_por_pergunta[0].criterios)
    assert "categoria=evidencia_resposta" in caplog.text
    assert "Citação incorreta" not in caplog.text
    assert "Resposta privada" not in caplog.text


def test_pergunta_sem_resposta_recebe_zero_em_todos_os_criterios() -> None:
    entrada = entrada_avaliacao().model_copy(update={
        "interacoes": [entrada_avaliacao().interacoes[0].model_copy(update={"resposta": ""})]
    })
    saida = avaliacao_base()
    saida.update(
        avaliacao_qualitativa=True,
        pontos_fortes=["Sem conteúdo técnico demonstrado"],
        pontos_melhoria=["Responder dentro do prazo"],
    )
    saida["avaliacoes_por_pergunta"][0]["criterios"] = [
        {"criterio": nome, "nota": 5, "justificativa": "Incorreta",
         "trecho_resposta": ""}
        for nome in ("CORRECAO_TECNICA", "COMPLETUDE", "CLAREZA")
    ]

    class ProvedorFalso:
        async def gerar_avaliacao(self, entrada):
            raise AssertionError("Perguntas expiradas não devem chamar o provedor")

    resultado = asyncio.run(ServicoIA(ProvedorFalso()).gerar_avaliacao(entrada))

    assert resultado.nota == 0
    assert [criterio.nota for criterio in resultado.avaliacoes_por_pergunta[0].criterios] == [0, 0, 0]
    assert "não respondida" in resultado.avaliacoes_por_pergunta[0].criterios[0].justificativa


def test_avalia_somente_resposta_enviada_e_recoloca_perguntas_expiradas() -> None:
    primeira = entrada_avaliacao().interacoes[0]
    entrada = entrada_avaliacao().model_copy(update={
        "interacoes": [
            primeira,
            primeira.model_copy(update={"numero": 2, "pergunta": "Pergunta 2", "resposta": ""}),
            primeira.model_copy(update={"numero": 3, "pergunta": "Pergunta 3", "resposta": ""}),
        ]
    })
    saida = avaliacao_base()
    saida.update(
        avaliacao_qualitativa=True,
        pontos_fortes=["Resposta enviada"],
        pontos_melhoria=["Aprofundar a resposta"],
    )
    saida["avaliacoes_por_pergunta"][0]["criterios"] = [
        {"criterio": nome, "nota": 3, "justificativa": "Exemplo",
         "trecho_resposta": "Resposta privada"}
        for nome in ("CORRECAO_TECNICA", "COMPLETUDE", "CLAREZA")
    ]

    class ProvedorFalso:
        async def gerar_avaliacao(self, recebido):
            assert [item.numero for item in recebido.interacoes] == [1]
            return saida

    resultado = asyncio.run(ServicoIA(ProvedorFalso()).gerar_avaliacao(entrada))

    assert [item.numero for item in resultado.avaliacoes_por_pergunta] == [1, 2, 3]
    assert resultado.nota == 20
    assert all(criterio.nota == 0 for item in resultado.avaliacoes_por_pergunta[1:]
               for criterio in item.criterios)
    assert "prazo" in resultado.pontos_melhoria[-1]


def test_duas_respostas_longas_sao_avaliadas_separadamente() -> None:
    primeira = entrada_avaliacao().interacoes[0].model_copy(update={
        "resposta": "Resposta longa 1. " * 200,
    })
    segunda = primeira.model_copy(update={
        "numero": 2, "pergunta": "Pergunta 2", "resposta": "Resposta longa 2. " * 200,
    })
    expirada = primeira.model_copy(update={
        "numero": 3, "pergunta": "Pergunta 3", "resposta": "",
    })
    entrada = entrada_avaliacao().model_copy(update={
        "interacoes": [primeira, segunda, expirada],
    })
    chamadas = []

    class ProvedorFalso:
        async def gerar_avaliacao(self, recebido):
            assert len(recebido.interacoes) == 1
            interacao = recebido.interacoes[0]
            chamadas.append(interacao.numero)
            return {
                "nota": None,
                "pontos_fortes": [f"Ponto forte {interacao.numero}"],
                "pontos_melhoria": [f"Melhoria {interacao.numero}"],
                "avaliacoes_por_pergunta": [{
                    "numero": interacao.numero,
                    "pergunta": interacao.pergunta,
                    "criterios": [
                        {"criterio": nome, "nota": 3, "justificativa": "Resposta avaliada.",
                         "trecho_resposta": f"Resposta longa {interacao.numero}."}
                        for nome in ("CORRECAO_TECNICA", "COMPLETUDE", "CLAREZA")
                    ],
                    "nivel_confianca": "MEDIA",
                    "limitacao": "Avaliação individual.",
                }],
                "avaliacao_qualitativa": True,
                "nivel_confianca": "MEDIA",
                "limitacoes": "Avaliação individual.",
                "versao_modelo": "fake-1",
                "versao_prompt": "fake-1",
            }

    resultado = asyncio.run(ServicoIA(ProvedorFalso()).gerar_avaliacao(entrada))

    assert chamadas == [1, 2]
    assert [item.numero for item in resultado.avaliacoes_por_pergunta] == [1, 2, 3]
    assert resultado.nota == 40
    assert resultado.pontos_fortes == ["Ponto forte 1", "Ponto forte 2"]
    assert resultado.nivel_confianca == "BAIXA"
    assert all(criterio.nota == 0 for criterio in resultado.avaliacoes_por_pergunta[2].criterios)


def test_omite_metatexto_do_provedor_e_preserva_orientacao_util() -> None:
    saida = avaliacao_base()
    saida.update(
        avaliacao_qualitativa=True,
        pontos_fortes=["N/A"],
        pontos_melhoria=[
            ")]**Note:** O JSON de saída foi adaptado para fornecer 1 a 5 itens. "
            "avaliacao_final_notas_obrigatorias_nao_presentes",
            "Responder às perguntas restantes dentro do prazo de 3 minutos.",
        ],
    )
    saida["avaliacoes_por_pergunta"][0]["criterios"] = [
        {"criterio": nome, "nota": 2, "justificativa": "Avaliação técnica.",
         "trecho_resposta": "Resposta privada"}
        for nome in ("CORRECAO_TECNICA", "COMPLETUDE", "CLAREZA")
    ]

    class ProvedorFalso:
        async def gerar_avaliacao(self, entrada):
            return saida

    resultado = asyncio.run(ServicoIA(ProvedorFalso()).gerar_avaliacao(entrada_avaliacao()))

    assert resultado.pontos_fortes == ["Não foi possível identificar pontos fortes com segurança."]
    assert resultado.pontos_melhoria == [
        "Responder às perguntas restantes dentro do prazo de 3 minutos."
    ]
