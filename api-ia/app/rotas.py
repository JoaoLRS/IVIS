from fastapi import APIRouter

from app.servico import obter_servico_ativo
from app.desafios import AvaliarCodigoEntrada, AvaliarCodigoResposta, avaliar_codigo
from app.schemas import (
    GerarAvaliacaoEntrada,
    GerarAvaliacaoResposta,
    GerarPerguntaEntrada,
    GerarPerguntaResposta,
)

roteador = APIRouter()


@roteador.post("/perguntas/gerar", response_model=GerarPerguntaResposta)
async def gerar_pergunta(entrada: GerarPerguntaEntrada) -> GerarPerguntaResposta:
    return await obter_servico_ativo().gerar_pergunta(entrada)


@roteador.post("/avaliacoes/gerar", response_model=GerarAvaliacaoResposta)
async def gerar_avaliacao(
    entrada: GerarAvaliacaoEntrada,
) -> GerarAvaliacaoResposta:
    return await obter_servico_ativo().gerar_avaliacao(entrada)


@roteador.post("/desafios/avaliar", response_model=AvaliarCodigoResposta)
async def avaliar_desafio(entrada: AvaliarCodigoEntrada) -> AvaliarCodigoResposta:
    obter_servico_ativo()
    return await avaliar_codigo(entrada)
