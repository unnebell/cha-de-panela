# Chá de Panela

Aplicação web desenvolvida para gerenciar confirmações de presença e pagamentos via Pix para eventos.

## Sobre o Projeto

O sistema funciona como uma landing page interativa onde os convidados podem confirmar presença, informar a quantidade de acompanhantes e selecionar presentes opcionais. O backend processa essas informações e gera automaticamente a chave Pix (Copia e Cola) com o valor exato a ser pago.

## Stack Tecnológica

* Backend: Python 3.10+, Django 6.0
* Frontend: HTML5, CSS3, JavaScript (Vanilla), Bootstrap 5
* Banco de Dados: SQLite (desenvolvimento)
* Deploy configurado para: PythonAnywhere

## Funcionalidades Principais

* Landing page responsiva com contador regressivo para a data do evento.
* Controle dinâmico da quantidade de convidados com cálculo em tempo real do valor base.
* Vitrine de itens opcionais que somam ao valor final do convite.
* Geração de payload Pix via backend, blindando contra manipulações no frontend.
* Gerenciamento de configurações do evento, mimos e chaves Pix através do painel de administração do Django.

## Como Executar Localmente

1. Clone o repositório:
```bash
git clone https://github.com/unnebell/cha-de-panela.git
cd cha-de-panela
```

2. Crie e ative o ambiente virtual:
```bash
python -m venv venv
source venv/bin/activate
```
*(No Windows, utilize `venv\Scripts\activate`)*

3. Instale as dependências:
```bash
pip install -r requirements.txt
```

4. Configure as variáveis de ambiente locais:
Crie um arquivo `.env` na raiz do projeto com o seguinte conteúdo para o ambiente de desenvolvimento:
```env
SECRET_KEY=sua-chave-local-aqui
DEBUG=True
ALLOWED_HOSTS=*
```

5. Aplique as migrações no banco de dados:
```bash
python manage.py migrate
```

6. Crie um superusuário para acessar o painel administrativo:
```bash
python manage.py createsuperuser
```

7. Inicie o servidor local:
```bash
python manage.py runserver
```

8. Acesse `http://127.0.0.1:8000/admin` para configurar as informações do evento e os itens antes de acessar a página inicial.

## Deploy em Produção

O projeto está configurado para deploy no PythonAnywhere. Certifique-se de preencher o arquivo `.env` de produção com os valores reais (`DEBUG=False`, `ALLOWED_HOSTS` configurado com o domínio em uso e uma `SECRET_KEY` segura). Lembre-se também de rodar o comando `collectstatic` para gerar a pasta de arquivos estáticos.
