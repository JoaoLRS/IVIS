import asyncio
import logging
import re

from fastapi import HTTPException
from pydantic import ValidationError

from app.config import configuracoes
from app.perguntas import pergunta_repetida
from app.provedor import ProvedorIA
from app.provedor_nvidia import ProvedorNvidia
from app.schemas import (
    AvaliacaoPergunta,
    CriterioAvaliacao,
    GerarAvaliacaoEntrada,
    GerarAvaliacaoResposta,
    GerarPerguntaEntrada,
    GerarPerguntaResposta,
    calcular_nota_rubrica,
)

log = logging.getLogger(__name__)
_ARTEFATO_FEEDBACK = re.compile(
    r"\*\*\s*note\s*:|json de sa[ií]da|"
    r"[a-zà-ÿ0-9]+(?:_[a-zà-ÿ0-9]+){2,}",
    re.IGNORECASE,
)


def _texto_feedback_valido(texto: str) -> bool:
    limpo = texto.strip()
    return (bool(limpo) and limpo.upper() not in {"N/A", "NA", "N.D.", "-"}
            and not limpo.startswith((")", "]", "}"))
            and not _ARTEFATO_FEEDBACK.search(limpo))


def _pergunta_sem_resposta(interacao) -> AvaliacaoPergunta:
    return AvaliacaoPergunta(
        numero=interacao.numero,
        pergunta=interacao.pergunta,
        criterios=[
            CriterioAvaliacao(
                criterio=nome,
                nota=0,
                justificativa="Pergunta não respondida no prazo de 3 minutos.",
                trecho_resposta="",
            )
            for nome in ("CORRECAO_TECNICA", "COMPLETUDE", "CLAREZA")
        ],
        nivel_confianca="BAIXA",
        limitacao="Não houve resposta para avaliar.",
    )


class ServicoIA:
    def __init__(self, provedor: ProvedorIA) -> None:
        self._provedor = provedor

    async def _avaliar_lote(self, entrada: GerarAvaliacaoEntrada, lote: list) -> GerarAvaliacaoResposta:
        entrada_provedor = entrada.model_copy(update={"interacoes": lote})
        for tentativa in range(2):
            resultado = await self._provedor.gerar_avaliacao(entrada_provedor)
            try:
                return GerarAvaliacaoResposta.model_validate(resultado)
            except ValidationError:
                if tentativa == 1:
                    raise
                log.warning(
                    "Repetindo avaliação fora do esquema: id_correlacao=%r posicao=%d",
                    entrada.id_correlacao, lote[0].numero,
                )
        raise AssertionError("Fluxo de tentativas sem resultado")

    async def gerar_pergunta(
        self,
        entrada: GerarPerguntaEntrada,
    ) -> GerarPerguntaResposta:
        try:
            resultado = await self._provedor.gerar_pergunta(entrada)
            pergunta = GerarPerguntaResposta.model_validate(resultado)
            if pergunta_repetida(
                pergunta.pergunta.texto,
                [interacao.pergunta for interacao in entrada.interacoes],
            ):
                log.warning("Pergunta repetida rejeitada: id_correlacao=%r", entrada.id_correlacao)
                raise HTTPException(
                    status_code=502,
                    detail={"codigo": "pergunta_repetida", "mensagem": "O provedor repetiu uma pergunta anterior."},
                )
            return pergunta
        except ValidationError as erro:
            raise HTTPException(
                status_code=502,
                detail={
                    "codigo": "saida_invalida",
                    "mensagem": "O provedor retornou uma resposta inválida.",
                },
            ) from erro

    async def gerar_avaliacao(
        self,
        entrada: GerarAvaliacaoEntrada,
    ) -> GerarAvaliacaoResposta:
        if not entrada.interacoes:
            raise HTTPException(
                status_code=422,
                detail={"codigo": "sem_interacoes", "mensagem": "Informe ao menos uma pergunta."},
            )
        respondidas = [item for item in entrada.interacoes if item.resposta.strip()]
        if not respondidas and entrada.interacoes:
            avaliacoes = [_pergunta_sem_resposta(item) for item in entrada.interacoes]
            return GerarAvaliacaoResposta(
                nota=0,
                pontos_fortes=["Não houve respostas para identificar pontos fortes."],
                pontos_melhoria=["Responder às perguntas dentro do prazo de 3 minutos."],
                avaliacoes_por_pergunta=avaliacoes,
                avaliacao_qualitativa=True,
                nivel_confianca="BAIXA",
                limitacoes="Não houve respostas para avaliação técnica.",
                versao_modelo="sistema",
                versao_prompt="prazo-1",
            )
        try:
            resultados = []
            avaliacoes_respondidas = {}
            # Uma resposta por chamada evita que o provedor omita avaliações
            # quando recebe várias respostas longas no mesmo pedido.
            lotes = [[item] for item in respondidas]
            limite_chamadas = asyncio.Semaphore(5)

            async def avaliar_com_limite(lote):
                async with limite_chamadas:
                    return await self._avaliar_lote(entrada, lote)

            resultados_provedor = await asyncio.gather(*(
                avaliar_com_limite(lote)
                for lote in lotes
            ))
            for lote, avaliacao in zip(lotes, resultados_provedor):
                fortes = [item for item in avaliacao.pontos_fortes if _texto_feedback_valido(item)]
                melhorias = [item for item in avaliacao.pontos_melhoria if _texto_feedback_valido(item)]
                if len(fortes) != len(avaliacao.pontos_fortes) or len(melhorias) != len(avaliacao.pontos_melhoria):
                    log.warning(
                        "Avaliação corrigida: categoria=texto_feedback id_correlacao=%r",
                        entrada.id_correlacao,
                    )
                    avaliacao = avaliacao.model_copy(update={
                        "pontos_fortes": fortes or ["Não foi possível identificar pontos fortes com segurança."],
                        "pontos_melhoria": melhorias or ["Revise os conceitos das perguntas e pratique com exemplos concretos."],
                    })
                if len(avaliacao.avaliacoes_por_pergunta) != len(lote):
                    log.warning(
                        "Avaliação inválida: categoria=quantidade_perguntas id_correlacao=%r esperadas=%d recebidas=%d",
                        entrada.id_correlacao,
                        len(lote),
                        len(avaliacao.avaliacoes_por_pergunta),
                    )
                    raise ValueError("A avaliação não corresponde às perguntas enviadas.")
                for item, interacao in zip(avaliacao.avaliacoes_por_pergunta, lote):
                    if item.numero != interacao.numero:
                        log.warning(
                            "Avaliação inválida: categoria=numero_pergunta id_correlacao=%r posicao=%d",
                            entrada.id_correlacao,
                            interacao.numero,
                        )
                        raise ValueError("A avaliação não corresponde às perguntas enviadas.")
                    if item.pergunta != interacao.pergunta:
                        log.warning(
                            "Avaliação inválida: categoria=texto_pergunta id_correlacao=%r posicao=%d",
                            entrada.id_correlacao,
                            interacao.numero,
                        )
                        raise ValueError("A avaliação não corresponde às perguntas enviadas.")
                    criterios = []
                    trecho_invalido = False
                    for criterio in item.criterios:
                        trecho = criterio.trecho_resposta
                        if not trecho or trecho not in interacao.resposta:
                            trecho_invalido = True
                            criterio = criterio.model_copy(update={"trecho_resposta": ""})
                        criterios.append(criterio)
                    if trecho_invalido:
                        log.warning(
                            "Avaliação inválida: categoria=evidencia_resposta id_correlacao=%r posicao=%d",
                            entrada.id_correlacao,
                            interacao.numero,
                        )
                        item = item.model_copy(update={
                            "criterios": criterios,
                            "nivel_confianca": "BAIXA",
                            "limitacao": ("Trechos não verificáveis foram omitidos. " + item.limitacao)[:500],
                        })
                    if item.resposta_referencia and not _texto_feedback_valido(item.resposta_referencia):
                        item = item.model_copy(update={"resposta_referencia": None})
                    avaliacoes_respondidas[interacao.numero] = item
                resultados.append(avaliacao)
            avaliacao = resultados[0]
            if len(resultados) > 1:
                if any(not item.avaliacao_qualitativa for item in resultados):
                    raise ValueError("A avaliação qualitativa está incompleta.")
                confianca = {"BAIXA": 0, "MEDIA": 1, "ALTA": 2}
                avaliacao = avaliacao.model_copy(update={
                    "pontos_fortes": list(dict.fromkeys(
                        ponto for item in resultados for ponto in item.pontos_fortes
                    ))[:5],
                    "pontos_melhoria": list(dict.fromkeys(
                        ponto for item in resultados for ponto in item.pontos_melhoria
                    ))[:5],
                    "nivel_confianca": min(
                        (item.nivel_confianca for item in resultados),
                        key=confianca.__getitem__,
                    ),
                    "limitacoes": " ".join(dict.fromkeys(
                        item.limitacoes for item in resultados
                    ))[:1000],
                })
            avaliacoes_completas = [
                avaliacoes_respondidas.get(item.numero) or _pergunta_sem_resposta(item)
                for item in entrada.interacoes
            ]
            atualizacao = {"avaliacoes_por_pergunta": avaliacoes_completas}
            if len(respondidas) < len(entrada.interacoes):
                atualizacao.update({
                    "pontos_melhoria": [
                        *avaliacao.pontos_melhoria[:4],
                        "Responder às perguntas restantes dentro do prazo de 3 minutos.",
                    ],
                    "nivel_confianca": "BAIXA",
                    "limitacoes": (
                        avaliacao.limitacoes + " Algumas perguntas não foram respondidas."
                    )[:1000],
                })
            avaliacao = avaliacao.model_copy(update=atualizacao)
            if avaliacao.avaliacao_qualitativa:
                avaliacao = avaliacao.model_copy(
                    update={
                        "nota": calcular_nota_rubrica(
                            avaliacao.avaliacoes_por_pergunta
                        )
                    }
                )
            return avaliacao
        except ValidationError as erro:
            log.warning(
                "Avaliação inválida: categoria=esquema id_correlacao=%r campos=%s",
                entrada.id_correlacao,
                [item["loc"] for item in erro.errors(include_input=False)],
            )
            raise HTTPException(
                status_code=502,
                detail={
                    "codigo": "saida_invalida",
                    "mensagem": "O provedor retornou uma resposta inválida.",
                },
            ) from erro
        except ValueError as erro:
            raise HTTPException(
                status_code=502,
                detail={
                    "codigo": "saida_invalida",
                    "mensagem": "O provedor retornou uma resposta inválida.",
                },
            ) from erro


_servico_nvidia = ServicoIA(ProvedorNvidia())


def obter_servico_ativo() -> ServicoIA:
    if configuracoes.chave_nvidia is None:
        raise HTTPException(
            status_code=503,
            detail={
                "codigo": "provedor_indisponivel",
                "mensagem": "O provedor NVIDIA não está configurado.",
            },
        )
    return _servico_nvidia
