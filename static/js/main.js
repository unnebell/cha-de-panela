/* ===== Variáveis globais (estado da sessão) ===== */
let nomeConvidado = "";
let quantidadePessoas = 1;
let menoresDe16 = 0;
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
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, 10) === 'csrftoken=') {
                cookieValue = decodeURIComponent(cookie.substring(10));
                break;
            }
        }
    }
    if (!cookieValue) {
        const meta = document.querySelector('meta[name="csrf-token"]');
        cookieValue = meta ? meta.getAttribute('content') : '';
    }
    return cookieValue;
}

function exibirPopup(mensagem, titulo = "Aviso", icone = "⚠️") {
    document.getElementById('modal-alerta-titulo').textContent = titulo;
    document.getElementById('modal-alerta-mensagem').textContent = mensagem;
    document.getElementById('modal-alerta-icone').textContent = icone;
    
    const modalEl = document.getElementById('modal-alerta');
    const modal = new bootstrap.Modal(modalEl);
    modal.show();
}

function scrollTopo() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function revelarElemento(elemento) {
    elemento.classList.remove('hidden');
    elemento.classList.add('fade-in-section');
    requestAnimationFrame(function () {
        elemento.classList.add('visivel');
    });
    elemento.scrollIntoView({ behavior: 'smooth', block: 'center' });
    observarAnimacoes();
}

function ocultarElemento(elemento) {
    elemento.classList.add('hidden');
    elemento.classList.remove('visivel');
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

/* ===== Etapa 1: Nome ===== */
async function avancarEtapaNome() {
    const inputNome = document.getElementById('input-nome-convidado');
    const nome = inputNome.value.trim();
    const btn = document.getElementById('btn-avancar-nome');

    if (!nome) {
        exibirPopup("Por favor, informe como devemos chamar você ou sua família para continuar.", "Identificação", "✏️");
        return;
    }

    btn.disabled = true;
    btn.textContent = 'Verificando...';

    try {
        const resposta = await fetch('/api/identificar/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': obterCsrfToken(),
            },
            body: JSON.stringify({ nome: nome }),
        });

        const dados = await resposta.json();

        if (dados.sucesso) {
            confirmacaoId = dados.confirmacao_id;
            nomeConvidado = dados.nome;
            
            // Preencher dados caso o convidado já tenha um registro anterior
            if (dados.quantidade_pessoas > 1 || dados.menores_de_16 > 0) {
                quantidadePessoas = dados.quantidade_pessoas;
                menoresDe16 = dados.menores_de_16;
                atualizarTotalPresenca();
                atualizarTotalMenores();
            }

            // Transição visual
            document.getElementById('resumo-nome-valor').textContent = nomeConvidado;
            ocultarElemento(document.getElementById('etapa-nome'));
            revelarElemento(document.getElementById('resumo-nome'));
            
            // Revelar etapa de quantidade
            revelarElemento(document.getElementById('etapa-quantidade'));
        } else {
            exibirPopup(dados.erro || 'Erro ao identificar convidado.', "Aviso");
        }
    } catch (err) {
        exibirPopup('Não foi possível conectar ao servidor. Tente novamente.', "Erro de Conexão", "🌐");
    } finally {
        btn.disabled = false;
        btn.textContent = 'Continuar';
    }
}

/* ===== Etapa 2: Quantidade de Pessoas ===== */
function atualizarTotalPresenca() {
    // Cálculo provisório para visualização (considerando tudo pagante inicialmente)
    const totalProvisorio = VALOR_POR_PESSOA * quantidadePessoas;
    document.getElementById('quantidade-display').textContent = quantidadePessoas;
    document.getElementById('total-presenca').textContent =
        'Total estimado: ' + formatarMoeda(totalProvisorio) + ' para ' +
        quantidadePessoas + ' ' + pluralPessoa(quantidadePessoas);
}

function diminuirQuantidade() {
    if (quantidadePessoas > 1) {
        quantidadePessoas--;
        atualizarTotalPresenca();
        
        // Garantir coerência com menores de 16 se diminuir o total
        if (menoresDe16 > quantidadePessoas) {
            menoresDe16 = quantidadePessoas;
            atualizarTotalMenores();
        }
    }
}

function aumentarQuantidade() {
    quantidadePessoas++;
    atualizarTotalPresenca();
}

function avancarEtapaQuantidade() {
    document.getElementById('resumo-quantidade-valor').textContent = 
        quantidadePessoas + ' ' + pluralPessoa(quantidadePessoas);
    
    ocultarElemento(document.getElementById('etapa-quantidade'));
    revelarElemento(document.getElementById('resumo-quantidade'));
    
    // Revelar etapa de menores de 16
    atualizarTotalMenores();
    revelarElemento(document.getElementById('etapa-menores'));
}

/* ===== Etapa 3: Menores de 16 Anos ===== */
function atualizarTotalMenores() {
    document.getElementById('quantidade-menores-display').textContent = menoresDe16;
    
    const feedbackDiv = document.getElementById('feedback-menores');
    const feedbackTexto = document.getElementById('feedback-menores-texto');
    const erroDiv = document.getElementById('erro-menores');
    
    // Reset de mensagens
    feedbackDiv.classList.add('hidden');
    erroDiv.classList.add('hidden');
    
    const adultos = quantidadePessoas - menoresDe16;
    
    if (adultos < 1) {
        erroDiv.textContent = "Só pra confirmar: é necessário pelo menos 1 pessoa a partir de 16 anos acompanhando o grupo. 😊 Pode ajustar pra gente?";
        erroDiv.classList.remove('hidden');
    } else if (menoresDe16 > 0) {
        feedbackTexto.textContent = "Que fofo! Já anotamos aqui — " + menoresDe16 + " criança(s) não pagam nada. 🎉";
        feedbackDiv.classList.remove('hidden');
    }
}

function diminuirMenores() {
    if (menoresDe16 > 0) {
        menoresDe16--;
        atualizarTotalMenores();
    }
}

function aumentarMenores() {
    if (menoresDe16 < quantidadePessoas) {
        menoresDe16++;
        atualizarTotalMenores();
    }
}

async function avancarEtapaMenores() {
    const adultos = quantidadePessoas - menoresDe16;
    const btn = document.getElementById('btn-avancar-menores');
    
    if (adultos < 1) {
        document.getElementById('erro-menores').textContent = "Só pra confirmar: é necessário pelo menos 1 pessoa a partir de 16 anos acompanhando o grupo. 😊 Pode ajustar pra gente?";
        document.getElementById('erro-menores').classList.remove('hidden');
        return;
    }
    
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
                confirmacao_id: confirmacaoId,
                quantidade_pessoas: quantidadePessoas,
                menores_de_16: menoresDe16,
            }),
        });

        const dados = await resposta.json();

        if (dados.sucesso) {
            valorConvite = parseFloat(dados.valor_convite);
            
            // Texto do resumo
            let textoCriancas = menoresDe16 > 0 ? " (" + menoresDe16 + " isenta(s))" : "";
            document.getElementById('resumo-menores-valor').textContent = menoresDe16 + textoCriancas;
            
            ocultarElemento(document.getElementById('etapa-menores'));
            revelarElemento(document.getElementById('resumo-menores'));
            
            // Preparar e revelar etapa final
            prepararTelaCarrinho();
            revelarElemento(document.getElementById('etapa-mimos-carrinho'));
        } else {
            exibirPopup(dados.erro || 'Erro ao salvar presença.', "Aviso");
        }
    } catch (err) {
        exibirPopup('Não foi possível salvar os dados. Tente novamente.', "Erro de Conexão", "🌐");
    } finally {
        btn.disabled = false;
        btn.textContent = 'Avançar →';
    }
}

/* ===== Etapa 4: Carrinho e Mimos ===== */
function prepararTelaCarrinho() {
    const adultos = quantidadePessoas - menoresDe16;
    if (menoresDe16 > 0) {
        document.getElementById('resumo-mensagem').textContent =
            'Seu convite para ' + quantidadePessoas + ' ' + pluralPessoa(quantidadePessoas) +
            ' (' + adultos + ' pagante(s) + ' + menoresDe16 + ' isenta(s)) está garantido 🌸';
    } else {
        document.getElementById('resumo-mensagem').textContent =
            'Seu convite para ' + quantidadePessoas + ' ' +
            pluralPessoa(quantidadePessoas) + ' está garantido 🌸';
    }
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
        exibirPopup('Confirme sua presença antes de gerar o Pix.', "Aviso");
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
            exibirPopup(dados.erro || 'Erro ao gerar Pix.', "Aviso");
        }
    } catch (err) {
        exibirPopup('Não foi possível gerar o Pix. Tente novamente.', "Erro de Conexão", "🌐");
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
        exibirPopup('Não foi possível copiar automaticamente. Selecione e copie a chave manualmente!', "Pix Copia e Cola", "📋");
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

    // Eventos da Etapa 1 (Nome)
    document.getElementById('btn-avancar-nome').addEventListener('click', avancarEtapaNome);

    // Eventos da Etapa 2 (Quantidade)
    document.getElementById('btn-menos').addEventListener('click', diminuirQuantidade);
    document.getElementById('btn-mais').addEventListener('click', aumentarQuantidade);
    document.getElementById('btn-avancar-quantidade').addEventListener('click', avancarEtapaQuantidade);

    // Eventos da Etapa 3 (Menores)
    document.getElementById('btn-menores-menos').addEventListener('click', diminuirMenores);
    document.getElementById('btn-menores-mais').addEventListener('click', aumentarMenores);
    document.getElementById('btn-avancar-menores').addEventListener('click', avancarEtapaMenores);

    // Eventos da Etapa 4 (Mimos e Pix)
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
