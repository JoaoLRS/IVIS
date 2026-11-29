"""Comparação conservadora de perguntas já apresentadas na entrevista."""

from difflib import SequenceMatcher
import re
import unicodedata


_PALAVRAS_COMUNS = {
    "a", "ao", "aos", "as", "com", "como", "considerando", "da", "das",
    "de", "do", "dos", "e", "em", "entre", "esse", "essa", "este",
    "exemplo", "explique", "java", "na", "no", "nos", "o", "os", "ou",
    "para", "por", "qual", "quais", "que", "seria", "seu", "sua", "um",
    "uma", "voce", "pode", "classe", "classes", "metodo", "metodos",
    "objeto", "objetos", "nivel", "tecnico", "tecnica",
}


def _normalizar(texto: str) -> str:
    sem_acentos = "".join(
        caractere for caractere in unicodedata.normalize("NFKD", texto.casefold())
        if not unicodedata.combining(caractere)
    )
    return " ".join(re.findall(r"[a-z0-9]+", sem_acentos))


def _conteudo(texto: str) -> set[str]:
    return {
        palavra for palavra in _normalizar(texto).split()
        if len(palavra) > 2 and palavra not in _PALAVRAS_COMUNS
    }


def _identificadores(texto: str) -> set[str]:
    marcados = re.findall(r"`([^`]+)`", texto)
    metodos = re.findall(r"\b([\w]+)\s*\(", texto)
    return {
        palavra for trecho in [*marcados, *metodos]
        for palavra in _normalizar(trecho).split()
        if len(palavra) > 2 and palavra not in _PALAVRAS_COMUNS
    }


def pergunta_repetida(texto: str, anteriores: list[str]) -> bool:
    atual = _normalizar(texto)
    termos_atuais = _conteudo(texto)
    identificadores_atuais = _identificadores(texto)
    for anterior in anteriores:
        antigo = _normalizar(anterior)
        if atual == antigo or SequenceMatcher(None, atual, antigo).ratio() >= 0.83:
            return True
        termos_antigos = _conteudo(anterior)
        comuns = termos_atuais & termos_antigos
        if len(comuns) >= 4 and len(comuns) / min(len(termos_atuais), len(termos_antigos)) >= 0.65:
            return True
        identificadores_antigos = _identificadores(anterior)
        repetidos = identificadores_atuais & identificadores_antigos
        if len(repetidos) >= 2 and len(repetidos) / min(
            len(identificadores_atuais), len(identificadores_antigos)
        ) >= 0.5:
            return True
    return False
