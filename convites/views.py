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
def salvar_presenca(request):
    try:
        evento = ConfiguracaoEvento.objects.filter(ativo=True).first()
        if not evento:
            return JsonResponse({"sucesso": False, "erro": "Evento não configurado."}, status=400)

        data = json.loads(request.body)
        quantidade = int(data.get("quantidade_pessoas", 0))

        if quantidade < 1:
            return JsonResponse(
                {"sucesso": False, "erro": "Quantidade mínima é 1 pessoa."},
                status=400,
            )

        # CÁLCULO SEGURO NO BACKEND
        valor_convite = Decimal(quantidade) * evento.valor_por_pessoa

        confirmacao = ConfirmacaoPresenca.objects.create(
            quantidade_pessoas=quantidade,
            valor_convite=valor_convite,
        )

        return JsonResponse(
            {
                "sucesso": True,
                "confirmacao_id": confirmacao.id,
                "quantidade_pessoas": confirmacao.quantidade_pessoas,
                "valor_convite": str(confirmacao.valor_convite),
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
