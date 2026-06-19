from decimal import Decimal
from django.test import TestCase, Client
from django.urls import reverse
from evento.models import ConfiguracaoEvento
from convites.models import ConfirmacaoPresenca


class ConfirmacaoPresencaTests(TestCase):
    def setUp(self):
        self.client = Client()
        self.evento = ConfiguracaoEvento.objects.create(
            nome_noiva="Jordana",
            nome_noivo="Fábio",
            data_evento="2028-02-12",
            horario="15:00:00",
            local="Local de Teste",
            valor_por_pessoa=Decimal("90.00"),
            chave_pix="fabiokaua13hs@gmail.com",
            nome_recebedor_pix="Fábio Kauã",
            ativo=True
        )

    def test_identificar_convidado_sucesso(self):
        url = reverse("identificar_convidado")
        response = self.client.post(
            url,
            data={"nome": "João da Silva"},
            content_type="application/json"
        )
        self.assertEqual(response.status_code, 200)
        dados = response.json()
        self.assertTrue(dados["sucesso"])
        self.assertEqual(dados["nome"], "João da Silva")
        self.assertTrue(ConfirmacaoPresenca.objects.filter(nome="João da Silva").exists())

    def test_identificar_convidado_recupera_existente(self):
        # Cria um primeiro registro
        ConfirmacaoPresenca.objects.create(
            nome="Maria Souza",
            quantidade_pessoas=3,
            valor_convite=Decimal("270.00")
        )
        
        url = reverse("identificar_convidado")
        response = self.client.post(
            url,
            data={"nome": "Maria Souza"},
            content_type="application/json"
        )
        self.assertEqual(response.status_code, 200)
        dados = response.json()
        self.assertTrue(dados["sucesso"])
        self.assertEqual(dados["quantidade_pessoas"], 3)
        self.assertEqual(ConfirmacaoPresenca.objects.filter(nome="Maria Souza").count(), 1)

    def test_identificar_convidado_nome_vazio(self):
        url = reverse("identificar_convidado")
        response = self.client.post(
            url,
            data={"nome": "   "},
            content_type="application/json"
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(response.json()["sucesso"])

    def test_salvar_presenca_sucesso_sem_criancas(self):
        # 1. Identifica
        confirmacao = ConfirmacaoPresenca.objects.create(nome="Lucas Oliveira", quantidade_pessoas=1, valor_convite=Decimal("0.00"))
        
        url = reverse("salvar_presenca")
        # Lucas Oliveira vem sozinho (1 adulto, 0 menores)
        response = self.client.post(
            url,
            data={
                "confirmacao_id": confirmacao.id,
                "quantidade_pessoas": 1,
                "menores_de_16": 0
            },
            content_type="application/json"
        )
        self.assertEqual(response.status_code, 200)
        dados = response.json()
        self.assertTrue(dados["sucesso"])
        self.assertEqual(dados["valor_convite"], "90.00")
        
        # Confirma banco
        confirmacao.refresh_from_db()
        self.assertEqual(confirmacao.quantidade_pessoas, 1)
        self.assertEqual(confirmacao.menores_de_16, 0)
        self.assertEqual(confirmacao.valor_convite, Decimal("90.00"))

    def test_salvar_presenca_sucesso_com_criancas_isentas(self):
        confirmacao = ConfirmacaoPresenca.objects.create(nome="Ana Pereira", quantidade_pessoas=1, valor_convite=Decimal("0.00"))
        
        url = reverse("salvar_presenca")
        # Grupo de 4 pessoas: 2 adultos e 2 crianças (menores de 16)
        # Pagantes: 2. Isentos: 2. Valor total do convite: 2 * 90.00 = 180.00
        response = self.client.post(
            url,
            data={
                "confirmacao_id": confirmacao.id,
                "quantidade_pessoas": 4,
                "menores_de_16": 2
            },
            content_type="application/json"
        )
        self.assertEqual(response.status_code, 200)
        dados = response.json()
        self.assertTrue(dados["sucesso"])
        self.assertEqual(dados["valor_convite"], "180.00")
        
        # Confirma banco
        confirmacao.refresh_from_db()
        self.assertEqual(confirmacao.quantidade_pessoas, 4)
        self.assertEqual(confirmacao.menores_de_16, 2)
        self.assertEqual(confirmacao.valor_convite, Decimal("180.00"))

    def test_salvar_presenca_erro_zero_adultos(self):
        confirmacao = ConfirmacaoPresenca.objects.create(nome="Grupo Sem Adulto", quantidade_pessoas=1, valor_convite=Decimal("0.00"))
        
        url = reverse("salvar_presenca")
        # Grupo de 3 pessoas sendo todas as 3 menores de 16 anos (0 adultos)
        response = self.client.post(
            url,
            data={
                "confirmacao_id": confirmacao.id,
                "quantidade_pessoas": 3,
                "menores_de_16": 3
            },
            content_type="application/json"
        )
        self.assertEqual(response.status_code, 400)
        dados = response.json()
        self.assertFalse(dados["sucesso"])
        self.assertIn("É necessário pelo menos 1 adulto", dados["erro"])

    def test_salvar_presenca_erro_mais_menores_que_pessoas(self):
        confirmacao = ConfirmacaoPresenca.objects.create(nome="Incoerencia", quantidade_pessoas=1, valor_convite=Decimal("0.00"))
        
        url = reverse("salvar_presenca")
        # Total de 2 pessoas, mas informou 3 menores (incoerente)
        response = self.client.post(
            url,
            data={
                "confirmacao_id": confirmacao.id,
                "quantidade_pessoas": 2,
                "menores_de_16": 3
            },
            content_type="application/json"
        )
        self.assertEqual(response.status_code, 400)
        dados = response.json()
        self.assertFalse(dados["sucesso"])
        self.assertIn("não pode ser maior que o total de pessoas", dados["erro"])

