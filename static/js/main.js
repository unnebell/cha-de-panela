/* ===== Variáveis globais (estado da sessão) ===== */
let quantidadePessoas = 1;
let valorConvite = 90.0;
let confirmacaoId = null;
let mimosSelecionados = [];
let valorTotal = 90.0;

const VALOR_POR_PESSOA = window.EVENTO_DATA.valorPorPessoa;
const DATA_EVENTO = new Date(window.EVENTO_DATA.dataEvento);

/* ===== Utilitários ===== */
function formatarMoeda(valor) {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function pluralPessoa(qtd) {
    return qtd === 1 ? 'pessoa' : 'pessoas';
}

function obterCsrfToken() {
    const meta = document.querySelector('meta[name="csrf-token"]');
    return meta ? meta.getAttribute('content') : '';
}

function scrollTopo() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function trocarTela(idDestino) {
    document.querySelectorAll('.tela').forEach(function (tela) {
        tela.classList.remove('tela-ativa');
    });
    document.getElementById(idDestino).classList.add('tela-ativa');
    scrollTopo();
    observarAnimacoes();
}

/* ===== Contador regressivo ===== */
function atualizarCountdown() {
    const agora = new Date();
    const diff = DATA_EVENTO - agora;

    if (diff <= 0) {
        document.getElementById('cd-dias').textContent = '00';
        document.getElementById('cd-horas').textContent = '00';
        document.getElementById('cd-minutos').textContent = '00';
        document.getElementById('cd-segundos').textContent = '00';
        return;
    }

    const dias = Math.floor(diff / (1000 * 60 * 60 * 24));
    const horas = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutos = Math.floor((diff / (1000 * 60)) % 60);
    const segundos = Math.floor((diff / 1000) % 60);

    document.getElementById('cd-dias').textContent = String(dias).padStart(2, '0');
    document.getElementById('cd-horas').textContent = String(horas).padStart(2, '0');
    document.getElementById('cd-minutos').textContent = String(minutos).padStart(2, '0');
    document.getElementById('cd-segundos').textContent = String(segundos).padStart(2, '0');
}

/* ===== Tela 1 — Presença ===== */
function atualizarTotalPresenca() {
    valorConvite = VALOR_POR_PESSOA * quantidadePessoas;
    document.getElementById('quantidade-display').textContent = quantidadePessoas;
    document.getElementById('total-presenca').textContent =
        'Total: ' + formatarMoeda(valorConvite) + ' para ' +
        quantidadePessoas + ' ' + pluralPessoa(quantidadePessoas);
}

function diminuirQuantidade() {
    if (quantidadePessoas > 1) {
        quantidadePessoas--;
        atualizarTotalPresenca();
    }
}

function aumentarQuantidade() {
    quantidadePessoas++;
    atualizarTotalPresenca();
}

async function avancarParaCarrinho() {
    const btn = document.getElementById('btn-avancar');
    btn.disabled = true;
    btn.textContent = 'Salvando...';

    try {
        const resposta = await fetch('/api/presenca/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': obterCsrfToken(),
            },
            body: JSON.stringify({
                quantidade_pessoas: quantidadePessoas,
                valor_convite: valorConvite.toFixed(2),
            }),
        });

        const dados = await resposta.json();

        if (dados.sucesso) {
            confirmacaoId = dados.confirmacao_id;
            prepararTelaCarrinho();
            trocarTela('tela-carrinho');
        } else {
            alert(dados.erro || 'Erro ao salvar presença.');
        }
    } catch (err) {
        alert('Não foi possível salvar. Tente novamente.');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Avançar →';
    }
}

/* ===== Tela 2 — Carrinho ===== */
function prepararTelaCarrinho() {
    document.getElementById('resumo-mensagem').textContent =
        'Seu convite para ' + quantidadePessoas + ' ' +
        pluralPessoa(quantidadePessoas) + ' está garantido 🌸';
    document.getElementById('subtotal-convite').textContent = formatarMoeda(valorConvite);
    mimosSelecionados = [];
    valorTotal = valorConvite;
    atualizarTotalGeral();
    resetarMimosVisuais();
}

function resetarMimosVisuais() {
    document.querySelectorAll('.mimo-card').forEach(function (card) {
        card.classList.remove('selecionado');
    });
}

function calcularValorMimos() {
    return mimosSelecionados.reduce(function (acc, mimo) {
        return acc + mimo.valor;
    }, 0);
}

function atualizarTotalGeral() {
    const valorMimos = calcularValorMimos();
    valorTotal = valorConvite + valorMimos;
    document.getElementById('total-geral').textContent =
        'Total: ' + formatarMoeda(valorTotal);
}

function toggleMimo(id, nome, valor) {
    const card = document.querySelector('.mimo-card[data-mimo-id="' + id + '"]');
    const indice = mimosSelecionados.findIndex(function (m) {
        return m.id === id;
    });

    if (indice >= 0) {
        mimosSelecionados.splice(indice, 1);
        card.classList.remove('selecionado');
    } else {
        mimosSelecionados.push({ id: id, nome: nome, valor: valor });
        card.classList.add('selecionado');
    }

    atualizarTotalGeral();
}

async function gerarPix() {
    if (!confirmacaoId) {
        alert('Confirme sua presença antes de gerar o Pix.');
        return;
    }

    const btn = document.getElementById('btn-gerar-pix');
    btn.disabled = true;
    btn.textContent = 'Gerando...';

    const valorMimos = calcularValorMimos();

    try {
        const resposta = await fetch('/api/pix/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': obterCsrfToken(),
            },
            body: JSON.stringify({
                confirmacao_id: confirmacaoId,
                mimos_selecionados: mimosSelecionados,
                valor_mimos: valorMimos.toFixed(2),
                valor_total: valorTotal.toFixed(2),
            }),
        });

        const dados = await resposta.json();

        if (dados.sucesso) {
            exibirSecaoPix(dados);
        } else {
            alert(dados.erro || 'Erro ao gerar Pix.');
        }
    } catch (err) {
        alert('Não foi possível gerar o Pix. Tente novamente.');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Gerar Pix';
    }
}

function renderizarQrCodePix(payload) {
    const container = document.getElementById('pix-qrcode');
    container.innerHTML = '';

    if (!payload || typeof qrcode !== 'function') {
        return;
    }

    const qr = qrcode(0, 'M');
    qr.addData(payload);
    qr.make();

    const tamanhoModulo = 5;
    const margem = 2;
    const count = qr.getModuleCount();
    const canvas = document.createElement('canvas');
    const size = (count + margem * 2) * tamanhoModulo;

    canvas.width = size;
    canvas.height = size;

    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#3D2B2B';

    for (let row = 0; row < count; row++) {
        for (let col = 0; col < count; col++) {
            if (qr.isDark(row, col)) {
                ctx.fillRect(
                    (col + margem) * tamanhoModulo,
                    (row + margem) * tamanhoModulo,
                    tamanhoModulo,
                    tamanhoModulo
                );
            }
        }
    }

    container.appendChild(canvas);
}

function exibirSecaoPix(dados) {
    document.getElementById('pix-valor').textContent = formatarMoeda(parseFloat(dados.valor_total));
    document.getElementById('pix-favorecido').textContent = dados.nome_recebedor;
    document.getElementById('pix-chave').textContent = dados.chave_pix;
    
    const btnCopiar = document.getElementById('btn-copiar-chave');
    btnCopiar.dataset.payload = dados.payload_pix;

    renderizarQrCodePix(dados.payload_pix);

    const secao = document.getElementById('secao-pix');
    secao.classList.remove('hidden');
    secao.classList.add('fade-in-section');
    secao.classList.remove('visivel');

    requestAnimationFrame(function () {
        secao.classList.add('visivel');
    });

    secao.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function copiarChavePix() {
    const btn = document.getElementById('btn-copiar-chave');
    const chave = btn.dataset.payload || document.getElementById('pix-chave').textContent;
    const textoOriginal = btn.textContent === 'Copiado!' ? 'Copiar Pix Copia e Cola' : btn.textContent;

    function sucesso() {
        btn.textContent = 'Copiado!';
        btn.classList.add('copiado');
        setTimeout(function () {
            btn.textContent = textoOriginal;
            btn.classList.remove('copiado');
        }, 2500);
    }

    function falha() {
        alert('Não foi possível copiar automaticamente. Selecione e copie a chave manualmente!');
    }

    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(chave).then(sucesso).catch(falha);
    } else {
        const textArea = document.createElement("textarea");
        textArea.value = chave;
        textArea.style.position = "fixed";
        textArea.style.top = "0";
        textArea.style.left = "0";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        
        textArea.focus();
        textArea.select();

        try {
            const executou = document.execCommand('copy');
            if (executou) {
                sucesso();
            } else {
                falha();
            }
        } catch (err) {
            falha();
        }

        document.body.removeChild(textArea);
    }
}

/* ===== Intersection Observer (animações) ===== */
let observerAnimacao = null;

function observarAnimacoes() {
    if (observerAnimacao) {
        observerAnimacao.disconnect();
    }

    observerAnimacao = new IntersectionObserver(
        function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visivel');
                    observerAnimacao.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.15 }
    );

    document.querySelectorAll('.fade-in-section:not(.visivel)').forEach(function (el) {
        observerAnimacao.observe(el);
    });
}

/* ===== Inicialização ===== */
document.addEventListener('DOMContentLoaded', function () {
    atualizarTotalPresenca();
    atualizarCountdown();
    setInterval(atualizarCountdown, 1000);
    observarAnimacoes();

    document.getElementById('btn-menos').addEventListener('click', diminuirQuantidade);
    document.getElementById('btn-mais').addEventListener('click', aumentarQuantidade);
    document.getElementById('btn-avancar').addEventListener('click', avancarParaCarrinho);
    document.getElementById('btn-gerar-pix').addEventListener('click', gerarPix);
    document.getElementById('btn-copiar-chave').addEventListener('click', copiarChavePix);

    document.querySelectorAll('.btn-mimo').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const card = btn.closest('.mimo-card');
            const id = parseInt(card.dataset.mimoId, 10);
            const nome = card.dataset.mimoNome;
            const valor = parseFloat(card.dataset.mimoValor);
            toggleMimo(id, nome, valor);
        });
    });
});
