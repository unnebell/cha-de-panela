from django.contrib import admin

from .models import ConfiguracaoEvento, Mimo


@admin.register(ConfiguracaoEvento)
class ConfiguracaoEventoAdmin(admin.ModelAdmin):
    list_display = ("nome_noiva", "nome_noivo", "data_evento", "ativo")


@admin.register(Mimo)
class MimoAdmin(admin.ModelAdmin):
    list_display = ("nome", "valor", "ordem", "ativo")
    list_editable = ("ordem", "ativo")
