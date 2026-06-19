from decimal import Decimal
from django.shortcuts import render, redirect
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.core.exceptions import PermissionDenied
from convites.models import ConfirmacaoPresenca
from .models import ConfiguracaoEvento


def login_admin(request):
    erro = None
    if request.method == "POST":
        usuario = request.POST.get("username", "").strip()
        senha = request.POST.get("password", "")

        user = authenticate(request, username=usuario, password=senha)
        if user is not None:
            if user.is_staff:
                login(request, user)
                return redirect("dashboard_admin")
            else:
                logout(request)
                erro = "Acesso restrito a administradores."
        else:
            erro = "Usuário ou senha incorretos."

    return render(request, "evento/login.html", {"erro": erro})


@login_required(login_url="login_admin")
def dashboard_admin(request):
    if not request.user.is_staff:
        raise PermissionDenied("Acesso restrito a administradores.")

    confirmados = ConfirmacaoPresenca.objects.filter(pago=True).order_by("-atualizado_em")
    pendentes = ConfirmacaoPresenca.objects.filter(pix_gerado=True, pago=False).order_by("-atualizado_em")
    apenas_cadastrados = ConfirmacaoPresenca.objects.filter(pix_gerado=False, pago=False).order_by("-criado_em")

    return render(
        request,
        "evento/dashboard.html",
        {
            "confirmados": confirmados,
            "pendentes": pendentes,
            "apenas_cadastrados": apenas_cadastrados,
        },
    )


@login_required(login_url="login_admin")
def salvar_convidado(request, id=None):
    if not request.user.is_staff:
        raise PermissionDenied("Acesso restrito a administradores.")

    if request.method == "POST":
        nome = request.POST.get("nome", "").strip()
        try:
            quantidade = int(request.POST.get("quantidade_pessoas", 1))
            menores = int(request.POST.get("menores_de_16", 0))
        except ValueError:
            quantidade = 1
            menores = 0

        status = request.POST.get("status", "cadastrado")
        if status == "pago":
            pix_gerado = True
            pago = True
        elif status == "pendente":
            pix_gerado = True
            pago = False
        else:
            pix_gerado = False
            pago = False

        if not nome:
            from django.contrib import messages
            messages.error(request, "O nome do convidado é obrigatório.")
            return redirect("dashboard_admin")

        if id:
            try:
                confirmacao = ConfirmacaoPresenca.objects.get(id=id)
            except ConfirmacaoPresenca.DoesNotExist:
                from django.contrib import messages
                messages.error(request, "Convidado não encontrado.")
                return redirect("dashboard_admin")
        else:
            confirmacao = ConfirmacaoPresenca(nome=nome)

        # Validações de coerência e segurança no servidor
        if quantidade < 1:
            quantidade = 1
        if menores < 0:
            menores = 0
        if menores > quantidade:
            menores = quantidade
        if quantidade - menores < 1:
            menores = quantidade - 1

        evento = ConfiguracaoEvento.objects.filter(ativo=True).first()
        valor_por_pessoa = evento.valor_por_pessoa if evento else Decimal("90.00")
        pessoas_pagantes = quantidade - menores
        valor_convite = Decimal(pessoas_pagantes) * valor_por_pessoa

        confirmacao.nome = nome
        confirmacao.quantidade_pessoas = quantidade
        confirmacao.menores_de_16 = menores
        confirmacao.valor_convite = valor_convite
        confirmacao.pix_gerado = pix_gerado
        confirmacao.pago = pago
        confirmacao.valor_total = valor_convite + confirmacao.valor_mimos
        confirmacao.save()

        from django.contrib import messages
        messages.success(request, "Convidado salvo com sucesso!")

    return redirect("dashboard_admin")


@login_required(login_url="login_admin")
def excluir_convidado(request, id):
    if not request.user.is_staff:
        raise PermissionDenied("Acesso restrito a administradores.")

    if request.method == "POST":
        try:
            confirmacao = ConfirmacaoPresenca.objects.get(id=id)
            confirmacao.delete()
            from django.contrib import messages
            messages.success(request, "Convidado excluído com sucesso!")
        except ConfirmacaoPresenca.DoesNotExist:
            from django.contrib import messages
            messages.error(request, "Convidado não encontrado.")

    return redirect("dashboard_admin")


@login_required(login_url="login_admin")
def confirmar_pagamento(request, id):
    if not request.user.is_staff:
        raise PermissionDenied("Acesso restrito a administradores.")

    if request.method == "POST":
        try:
            confirmacao = ConfirmacaoPresenca.objects.get(id=id)
            confirmacao.pix_gerado = True
            confirmacao.pago = True
            confirmacao.save()
            from django.contrib import messages
            messages.success(request, f"Pagamento de {confirmacao.nome} confirmado com sucesso!")
        except ConfirmacaoPresenca.DoesNotExist:
            from django.contrib import messages
            messages.error(request, "Convidado não encontrado.")

    return redirect("dashboard_admin")



