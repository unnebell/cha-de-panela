from django.db import models


class ConfiguracaoEvento(models.Model):
    nome_noiva = models.CharField(max_length=100, default="Jordana")
    nome_noivo = models.CharField(max_length=100, default="Fábio")
    data_evento = models.DateField()
    horario = models.TimeField()
    local = models.TextField()
    valor_por_pessoa = models.DecimalField(max_digits=8, decimal_places=2, default=90.00)
    chave_pix = models.CharField(max_length=200)
    nome_recebedor_pix = models.CharField(max_length=200)
    ativo = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Configuração do Evento"
        verbose_name_plural = "Configurações do Evento"

    def __str__(self):
        return f"Chá de Panela — {self.nome_noiva} & {self.nome_noivo}"


class Mimo(models.Model):
    nome = models.CharField(max_length=100)
    valor = models.DecimalField(max_digits=8, decimal_places=2)
    ordem = models.PositiveIntegerField(default=0)
    ativo = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Mimo"
        verbose_name_plural = "Mimos"
        ordering = ["ordem", "nome"]

    def __str__(self):
        return f"{self.nome} — R$ {self.valor}"
