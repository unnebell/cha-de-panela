from django.db import models


class ConfirmacaoPresenca(models.Model):
    quantidade_pessoas = models.PositiveIntegerField()
    valor_convite = models.DecimalField(max_digits=10, decimal_places=2)
    mimos_selecionados = models.JSONField(default=list, blank=True)
    valor_mimos = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    valor_total = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    pix_gerado = models.BooleanField(default=False)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Confirmação de Presença"
        verbose_name_plural = "Confirmações de Presença"
        ordering = ["-criado_em"]

    def __str__(self):
        return f"{self.quantidade_pessoas} pessoa(s) — R$ {self.valor_total}"
