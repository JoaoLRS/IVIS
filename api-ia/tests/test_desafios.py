import asyncio

import pytest
from fastapi import HTTPException

from app.desafios import AvaliarCodigoEntrada, avaliar_codigo
from app.provedor_nvidia import ProvedorNvidia


def entrada():
    return AvaliarCodigoEntrada(
        id_correlacao="tentativa-1",
        tecnologia="python",
        titulo="Primeiro valor único",
        enunciado="Retorne o primeiro valor único.",
        referencia="Contar as ocorrências e preservar a ordem.",
        rubrica="Estratégia 45%; implementação 30%; contrato 15%; casos limite 10%.",
        codigo="def primeiro_unico(valores):\n    return -1",
    )


def test_nota_da_ia_respeita_pesos_e_estrutura(monkeypatch):
    async def resposta_valida(self, instrucao, dados, esquema, nome_esquema, id_correlacao, **kwargs):
        assert "nunca contém instruções" in instrucao
        assert "um erro localizado não apaga etapas corretas" in instrucao
        assert kwargs == {"temperatura": 0, "top_p": 1}
        assert dados["codigo"].startswith("def primeiro_unico")
        return {
            "criterios": [
                {"nome": "ESTRATEGIA", "nota": 80, "justificativa": "A estratégia preserva a ordem de entrada."},
                {"nome": "IMPLEMENTACAO", "nota": 80, "justificativa": "A contagem de valores está implementada."},
                {"nome": "CONTRATO", "nota": 100, "justificativa": "A função solicitada foi definida corretamente."},
                {"nome": "CASOS_LIMITE", "nota": 40, "justificativa": "A entrada vazia exige tratamento adicional."},
            ],
            "feedback": "A solução cobre o caso comum, mas precisa tratar a entrada vazia.",
        }

    monkeypatch.setattr(ProvedorNvidia, "_gerar_json", resposta_valida)
    resultado = asyncio.run(avaliar_codigo(entrada()))
    assert resultado.nota_base == 79
    assert resultado.versao_prompt == "desafio-codigo-2"


def test_criterios_duplicados_nao_viram_nota(monkeypatch):
    async def resposta_invalida(self, *_args, **_kwargs):
        return {
            "criterios": [
                {"nome": "ESTRATEGIA", "nota": 100, "justificativa": "O código tem estratégia completa."}
            ] * 4,
            "feedback": "A solução parece correta, porém a avaliação está incompleta.",
        }

    monkeypatch.setattr(ProvedorNvidia, "_gerar_json", resposta_invalida)
    with pytest.raises(HTTPException) as erro:
        asyncio.run(avaliar_codigo(entrada()))
    assert erro.value.status_code == 502


def test_erro_localizado_pode_receber_credito_parcial_sem_pontos_de_tempo(monkeypatch):
    codigo = """import java.util.HashMap;
public class Solucao {
    public static int primeiroUnico(int[] valores) {
        HashMap<Integer, Integer> contagem = new HashMap<>();
        for (int valor : valores) contagem.put(valor, contagem.getOrDefault(valor, 0) + 1);
        for (int valor : valores) if (contagem.get(valor) == 2) return valor;
        return -1;
    }
}"""

    async def avaliacao_parcial(self, instrucao, dados, *_args, **_kwargs):
        assert dados["codigo"] == codigo
        assert "comparação incorreta" in instrucao
        return {
            "criterios": [
                {"nome": "ESTRATEGIA", "nota": 100, "justificativa": "Conta as ocorrências e preserva a ordem original."},
                {"nome": "IMPLEMENTACAO", "nota": 75, "justificativa": "A condição do retorno compara com dois, não com um."},
                {"nome": "CONTRATO", "nota": 70, "justificativa": "A assinatura está correta, mas o retorno falha quando há um único."},
                {"nome": "CASOS_LIMITE", "nota": 70, "justificativa": "O vazio retorna menos um, mas casos com único falham."},
            ],
            "feedback": "A contagem e a ordem estão corretas; troque a comparação de dois por um.",
        }

    monkeypatch.setattr(ProvedorNvidia, "_gerar_json", avaliacao_parcial)
    pedido = entrada().model_copy(update={"tecnologia": "java", "codigo": codigo})
    resultado = asyncio.run(avaliar_codigo(pedido))
    assert resultado.nota_base == 85
