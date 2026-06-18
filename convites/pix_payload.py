"""Geração do payload Pix (BR Code / copia e cola) conforme padrão EMV."""

import unicodedata


def _campo(tag: str, valor: str) -> str:
    return f"{tag}{len(valor):02d}{valor}"


def _sem_acentos(texto: str) -> str:
    normalizado = unicodedata.normalize("NFKD", texto)
    return "".join(c for c in normalizado if not unicodedata.combining(c))


def _crc16(payload: str) -> str:
    crc = 0xFFFF
    for char in payload:
        crc ^= ord(char) << 8
        for _ in range(8):
            if crc & 0x8000:
                crc = (crc << 1) ^ 0x1021
            else:
                crc <<= 1
            crc &= 0xFFFF
    return f"{crc:04X}"


def gerar_payload_pix(
    chave: str,
    nome_recebedor: str,
    valor: str | float,
    cidade: str = "ANANINDEUA",
    txid: str = "CHADEPANELA",
) -> str:
    nome = _sem_acentos(nome_recebedor.strip())[:25].upper()
    cidade = _sem_acentos(cidade.strip())[:15].upper()
    valor_formatado = f"{float(valor):.2f}"

    conta_pix = _campo("00", "br.gov.bcb.pix") + _campo("01", chave.strip())
    dados_adicionais = _campo("05", txid[:25])

    payload = (
        _campo("00", "01")
        + _campo("26", conta_pix)
        + _campo("52", "0000")
        + _campo("53", "986")
        + _campo("54", valor_formatado)
        + _campo("58", "BR")
        + _campo("59", nome)
        + _campo("60", cidade)
        + _campo("62", dados_adicionais)
        + "6304"
    )

    return payload + _crc16(payload)
