from datetime import date, time
from decimal import Decimal

from django.core.management.base import BaseCommand

from evento.models import ConfiguracaoEvento, Mimo


class Command(BaseCommand):
    help = "Popula dados iniciais do Chá de Panela"

    def handle(self, *args, **options):
        if not ConfiguracaoEvento.objects.exists():
            ConfiguracaoEvento.objects.create(
                nome_noiva="Jordana",
                nome_noivo="Fábio",
                data_evento=date(2028, 2, 12),
                horario=time(15, 0),
                local=(
                    "Condomínio Ideal Liberdade 3, Estrada do Aurá, "
                    "Águas Brancas, Ananindeua - PA."
                ),
                valor_por_pessoa=Decimal("90.00"),
                chave_pix="fabiokaua13hs@gmail.com",
                nome_recebedor_pix="Fábio Kauã do Nascimento da Silva",
                ativo=True,
            )
            self.stdout.write(self.style.SUCCESS("Evento criado."))
        else:
            self.stdout.write("Evento já existe.")

        mimos_padrao = [
            ("Liquidificador", Decimal("110.00"), 1),
            ("Airfryer", Decimal("220.00"), 2),
            ("Aspirador", Decimal("200.00"), 3),
        ]

        for nome, valor, ordem in mimos_padrao:
            Mimo.objects.get_or_create(
                nome=nome,
                defaults={"valor": valor, "ordem": ordem, "ativo": True},
            )

        self.stdout.write(self.style.SUCCESS("Mimos verificados."))
