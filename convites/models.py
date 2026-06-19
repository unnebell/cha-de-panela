from django.db import models


class ConfirmacaoPresenca(models.Model):
    nome = models.CharField(max_length=150, null=True, blank=True, unique=True, verbose_name="Nome do Convidado")
    quantidade_pessoas = models.PositiveIntegerField()
    menores_de_16 = models.PositiveIntegerField(default=0, verbose_name="Menores de 16 anos")
    valor_convite = models.DecimalField(max_digits=10, decimal_places=2)
    mimos_selecionados = models.JSONField(default=list, blank=True)
    valor_mimos = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    valor_total = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    pix_gerado = models.BooleanField(default=False)
    pago = models.BooleanField(default=False)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Confirmação de Presença"
        verbose_name_plural = "Confirmações de Presença"
        ordering = ["-criado_em"]

    def __str__(self):
        nome_exibicao = self.nome if self.nome else "Convidado Sem Nome"
        return f"{nome_exibicao} — {self.quantidade_pessoas} pessoa(s) — R$ {self.valor_total}"

    @property
    def quantidade_adultos(self):
        return self.quantidade_pessoas - self.menores_de_16


