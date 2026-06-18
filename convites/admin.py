from django.contrib import admin

from .models import ConfirmacaoPresenca


@admin.register(ConfirmacaoPresenca)
class ConfirmacaoPresencaAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "quantidade_pessoas",
        "valor_convite",
        "valor_mimos",
        "valor_total",
        "pix_gerado",
        "criado_em",
    )
    list_filter = ("pix_gerado", "criado_em")
    readonly_fields = ("criado_em", "atualizado_em")
