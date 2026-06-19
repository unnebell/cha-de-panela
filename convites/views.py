import json
from decimal import Decimal, InvalidOperation

from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.http import require_http_methods

from evento.models import ConfiguracaoEvento, Mimo

from .models import ConfirmacaoPresenca
from .pix_payload import gerar_payload_pix


def landing_page(request):
    evento = ConfiguracaoEvento.objects.filter(ativo=True).first()
    mimos = Mimo.objects.filter(ativo=True)
    return render(
        request,
        "convites/landing.html",
        {"evento": evento, "mimos": mimos},
    )


@require_http_methods(["POST"])
def identificar_convidado(request):
    try:
        data = json.loads(request.body)
        nome_cru = data.get("nome", "").strip()

        if not nome_cru:
            return JsonResponse(
                {"sucesso": False, "erro": "Por favor, digite seu nome para continuar."},
                status=400,
            )

        # Buscar ou criar. Se o nome do convidado já existir, recupera o mesmo
        # para que ele dê continuidade ao fluxo.
        confirmacao, criada = ConfirmacaoPresenca.objects.get_or_create(
            nome=nome_cru,
            defaults={
                "quantidade_pessoas": 1,
                "valor_convite": Decimal("0.00"),
                "valor_mimos": Decimal("0.00"),
                "valor_total": Decimal("0.00"),
            }
        )

        return JsonResponse(
            {
                "sucesso": True,
                "confirmacao_id": confirmacao.id,
                "nome": confirmacao.nome,
                "quantidade_pessoas": confirmacao.quantidade_pessoas,
                "menores_de_16": confirmacao.menores_de_16,
                "valor_convite": str(confirmacao.valor_convite),
                "pix_gerado": confirmacao.pix_gerado,
            }
        )
    except (json.JSONDecodeError, TypeError):
        return JsonResponse(
            {"sucesso": False, "erro": "Dados inválidos."},
            status=400,
        )


@require_http_methods(["POST"])
def salvar_presenca(request):
    try:
        evento = ConfiguracaoEvento.objects.filter(ativo=True).first()
        if not evento:
            return JsonResponse({"sucesso": False, "erro": "Evento não configurado."}, status=400)

        data = json.loads(request.body)
        confirmacao_id = data.get("confirmacao_id")
        quantidade = int(data.get("quantidade_pessoas", 0))
        menores = int(data.get("menores_de_16", 0))

        if not confirmacao_id:
            return JsonResponse({"sucesso": False, "erro": "Identificação do convidado ausente."}, status=400)

        # Validações de segurança no backend
        if quantidade < 1:
            return JsonResponse(
                {"sucesso": False, "erro": "Quantidade mínima é de 1 pessoa."},
                status=400,
            )

        if menores < 0:
            return JsonResponse(
                {"sucesso": False, "erro": "A quantidade de menores de 16 anos não pode ser negativa."},
                status=400,
            )

        if menores > quantidade:
            return JsonResponse(
                {"sucesso": False, "erro": "A quantidade de menores não pode ser maior que o total de pessoas no grupo."},
                status=400,
            )

        pessoas_pagantes = quantidade - menores
        if pessoas_pagantes < 1:
            return JsonResponse(
                {"sucesso": False, "erro": "É necessário pelo menos 1 adulto (a partir de 16 anos) no grupo."},
                status=400,
            )

        try:
            confirmacao = ConfirmacaoPresenca.objects.get(id=confirmacao_id)
        except ConfirmacaoPresenca.DoesNotExist:
            return JsonResponse(
                {"sucesso": False, "erro": "Confirmação de presença não encontrada."},
                status=404,
            )

        # CÁLCULO SEGURO NO BACKEND DOS VALORES
        valor_convite = Decimal(pessoas_pagantes) * evento.valor_por_pessoa
        valor_total = valor_convite + confirmacao.valor_mimos

        confirmacao.quantidade_pessoas = quantidade
        confirmacao.menores_de_16 = menores
        confirmacao.valor_convite = valor_convite
        confirmacao.valor_total = valor_total
        confirmacao.save()

        return JsonResponse(
            {
                "sucesso": True,
                "confirmacao_id": confirmacao.id,
                "quantidade_pessoas": confirmacao.quantidade_pessoas,
                "menores_de_16": confirmacao.menores_de_16,
                "valor_convite": str(confirmacao.valor_convite),
                "valor_total": str(confirmacao.valor_total),
            }
        )
    except (json.JSONDecodeError, ValueError, InvalidOperation, TypeError):
        return JsonResponse(
            {"sucesso": False, "erro": "Dados inválidos."},
            status=400,
        )



@require_http_methods(["POST"])
def gerar_pix(request):
    try:
        data = json.loads(request.body)
        confirmacao_id = data.get("confirmacao_id")
        mimos_enviados = data.get("mimos_selecionados", [])

        confirmacao = ConfirmacaoPresenca.objects.get(id=confirmacao_id)
        
        # CÁLCULO SEGURO NO BACKEND DOS MIMOS
        valor_mimos = Decimal("0.00")
        mimos_validados = []
        for mimo in mimos_enviados:
            try:
                mimo_id = mimo.get("id")
                mimo_obj = Mimo.objects.get(id=mimo_id, ativo=True)
                valor_mimos += mimo_obj.valor
                mimos_validados.append({"id": mimo_obj.id, "nome": mimo_obj.nome, "valor": float(mimo_obj.valor)})
            except Mimo.DoesNotExist:
                continue

        valor_total = confirmacao.valor_convite + valor_mimos

        confirmacao.mimos_selecionados = mimos_validados
        confirmacao.valor_mimos = valor_mimos
        confirmacao.valor_total = valor_total
        confirmacao.pix_gerado = True
        confirmacao.save()

        evento = ConfiguracaoEvento.objects.filter(ativo=True).first()
        chave_pix = evento.chave_pix if evento else ""
        nome_recebedor = evento.nome_recebedor_pix if evento else ""
        payload_pix = gerar_payload_pix(
            chave=chave_pix,
            nome_recebedor=nome_recebedor,
            valor=valor_total,
            txid=f"CP{confirmacao_id}",
        )

        return JsonResponse(
            {
                "sucesso": True,
                "chave_pix": chave_pix,
                "nome_recebedor": nome_recebedor,
                "valor_total": str(valor_total),
                "payload_pix": payload_pix,
            }
        )
    except ConfirmacaoPresenca.DoesNotExist:
        return JsonResponse(
            {"sucesso": False, "erro": "Confirmação não encontrada."},
            status=404,
        )
    except (json.JSONDecodeError, ValueError, InvalidOperation, TypeError):
        return JsonResponse(
            {"sucesso": False, "erro": "Dados inválidos."},
            status=400,
        )
