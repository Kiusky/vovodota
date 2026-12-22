let liberacaoFeita = false;
let animacaoFundo = null;
let fundoPausadoPorMovimentoReduzido = false;

document.addEventListener('visibilitychange', function() {
    if (!animacaoFundo) return;
    if (document.hidden) {
        animacaoFundo.pause();
    } else if (!fundoPausadoPorMovimentoReduzido) {
        animacaoFundo.play();
    }
});

function aguardarLiberacao(acao) {
    if (liberacaoFeita) {
        acao();
    } else {
        setTimeout(function() {
            liberacaoFeita = true;
            acao();
        }, 100);
    }
}

function ehCelular() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

function iniciarFundoAnimado(quandoPronto) {
    const caixaFundo = document.getElementById('fundo-animado');
    let avisou = false;

    function avisarPronto() {
        if (!avisou) {
            avisou = true;
            quandoPronto();
        }
    }

    function montarAnimacao(dadosAnimacao) {
        const animacao = animacaoFundo = lottie.loadAnimation({
            container: caixaFundo,
            renderer: 'svg',
            loop: true,
            autoplay: true,
            animationData: dadosAnimacao,
            rendererSettings: { preserveAspectRatio: 'xMidYMid slice' }
        });
        animacao.addEventListener('DOMLoaded', avisarPronto);
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            fundoPausadoPorMovimentoReduzido = true;
            animacao.goToAndStop(360, true);
        }
        setTimeout(avisarPronto, 3000);
    }

    if (typeof lottie === 'undefined') {
        avisarPronto();
        return;
    }

    fetch('json/fundo.json')
        .then(function(resposta) {
            if (!resposta.ok) throw new Error('fundo nao encontrado');
            return resposta.json();
        })
        .then(montarAnimacao)
        .catch(function() {
            if (typeof dadosFundo !== 'undefined') {
                montarAnimacao(dadosFundo);
            } else {
                avisarPronto();
            }
        });
}

function carregarPagina() {
    const telaCarregamento = document.getElementById('tela-carregamento');
    const areaPrincipal = document.querySelector('.area-principal');
    const corpoPagina = document.body;

    const imagens = [
        'imagem/logo.webp',
        'imagem/banner.webp',
        'imagem/vovo.webp',
        'imagem/mouse.webp',
        'imagem/livepix.webp',
        'imagem/sangue.webp'
    ];

    const audios = [
        'audio/intro.mp3',
        'audio/musica1.mp3',
        'audio/musica2.mp3',
        'audio/musica3.mp3',
        'audio/tic.mp3',
        'audio/clic.mp3',
        'audio/machado.mp3',
        'audio/voz.mp3',
        'audio/pedra.mp3'
    ];

    let totalArquivos = imagens.length + audios.length + 1;
    let arquivosCarregados = 0;

    function arquivoCarregado() {
        arquivosCarregados++;
        if (arquivosCarregados >= totalArquivos) {
            telaCarregamento.classList.add('oculta');
            setTimeout(function() {
                telaCarregamento.style.display = 'none';
                areaPrincipal.classList.add('carregada');
                corpoPagina.classList.remove('carregando');
                corpoPagina.classList.add('carregado');
            }, 500);
        }
    }

    iniciarFundoAnimado(arquivoCarregado);

    imagens.forEach(function(caminho) {
        const imagem = new Image();
        imagem.onload = arquivoCarregado;
        imagem.onerror = arquivoCarregado;
        imagem.src = caminho;
    });

    audios.forEach(function(caminho) {
        const audio = new Audio();
        audio.preload = 'auto';
        audio.oncanplaythrough = arquivoCarregado;
        audio.onerror = arquivoCarregado;
        audio.src = caminho;
        audio.load();
    });


    setTimeout(function() {
        if (arquivosCarregados < totalArquivos) {
            arquivosCarregados = totalArquivos;
            arquivoCarregado();
        }
    }, 8000);
}

let siteAtivo = false;

function centralizarImagens() {
    const conteudoCentral = document.querySelector('.conteudo-central');
    const controlesAudio = document.querySelector('#controles-audio');

    if (conteudoCentral) {
        conteudoCentral.classList.add('conteudo-centralizado');
    }

    if (controlesAudio) {
        controlesAudio.style.opacity = '0';
        controlesAudio.style.pointerEvents = 'none';
    }

    if (!document.getElementById('mensagem-continuar') && conteudoCentral) {
        const mensagemContinuar = document.createElement('div');
        mensagemContinuar.id = 'mensagem-continuar';
        mensagemContinuar.innerHTML =
            '<div class="mensagem-continuar-caixa">' +
                '<span class="texto-computador">PRESSIONE QUALQUER TECLA PARA CONTINUAR</span>' +
                '<span class="texto-celular" style="display: none;">TOQUE PARA CONTINUAR</span>' +
            '</div>';
        conteudoCentral.appendChild(mensagemContinuar);
    }
}

function restaurarLayout() {
    const conteudoCentral = document.querySelector('.conteudo-central');
    const controlesAudio = document.querySelector('#controles-audio');

    if (conteudoCentral) {
        conteudoCentral.classList.remove('conteudo-centralizado');
    }

    if (controlesAudio) {
        controlesAudio.style.opacity = '1';
        controlesAudio.style.pointerEvents = 'auto';
    }

    const mensagemContinuar = document.getElementById('mensagem-continuar');
    if (mensagemContinuar) mensagemContinuar.remove();

    const botoesRodape = document.querySelectorAll('.botao-rodape.botao-oculto');
    botoesRodape.forEach(function(botao) {
        botao.classList.remove('botao-oculto');
        botao.style.opacity = '1';
        setTimeout(function() {
            botao.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
            botao.style.opacity = '0.65';
        }, 4000);
    });
}

function tremerImagemVariasVezes(elemento, vezes) {
    let contador = 0;

    function tremerUmaVez() {
        elemento.classList.add('tremendo');

        setTimeout(function() {
            elemento.classList.remove('tremendo');
            contador++;

            if (contador < vezes) {
                setTimeout(tremerUmaVez, 100);
            }
        }, 300);
    }

    tremerUmaVez();
}

function ativarSite(evento) {
    if (siteAtivo) return;

    if (evento.type !== 'contextmenu') {
        evento.preventDefault();
    }
    evento.stopPropagation();

    document.body.classList.remove('antes-de-entrar');

    const efeitoJaExecutado = sessionStorage.getItem('efeitoTremorExecutado') === 'true';

    if (!efeitoJaExecutado) {
        const imagemVovo = document.querySelector('.imagem-clicavel');
        if (imagemVovo) {
            tremerImagemVariasVezes(imagemVovo, 10);
        }
        sessionStorage.setItem('efeitoTremorExecutado', 'true');

        siteAtivo = true;

        setTimeout(restaurarLayout, 4600);
    } else {
        siteAtivo = true;

        setTimeout(restaurarLayout, 200);
    }

    document.dispatchEvent(new CustomEvent('siteIniciado'));

    document.removeEventListener('click', ativarSite);
    document.removeEventListener('contextmenu', ativarSite);
    document.removeEventListener('mousedown', ativarSite);
    document.removeEventListener('touchstart', ativarSite);
    document.removeEventListener('keydown', ativarSite);
}

let cursorPersonalizadoAtivo = true;
let elementoCursor = null;
let estiloEsconderCursor = null;

function ativarCursorPersonalizado() {
    if (cursorPersonalizadoAtivo) return;
    cursorPersonalizadoAtivo = true;

    if (estiloEsconderCursor) {
        estiloEsconderCursor.textContent = 'body, body * { cursor: none !important; }';
    }
    if (elementoCursor) {
        elementoCursor.style.display = 'block';
        elementoCursor.style.opacity = '1';
    }
}

function desativarCursorPersonalizado() {
    if (!cursorPersonalizadoAtivo) return;
    cursorPersonalizadoAtivo = false;

    if (estiloEsconderCursor) {
        estiloEsconderCursor.textContent = '';
    }
    if (elementoCursor) {
        elementoCursor.style.display = 'none';
    }
}

function iniciarCursorPersonalizado() {
    if (ehCelular()) return;

    estiloEsconderCursor = document.createElement('style');
    estiloEsconderCursor.textContent = 'body, body * { cursor: none !important; }';
    document.head.appendChild(estiloEsconderCursor);

    elementoCursor = document.createElement('div');
    elementoCursor.id = 'cursor-personalizado';
    elementoCursor.innerHTML = '<img src="imagem/mouse.webp" alt="">';
    document.body.appendChild(elementoCursor);


    document.addEventListener('mousemove', function(evento) {
        if (!cursorPersonalizadoAtivo) return;
        elementoCursor.style.left = (evento.clientX + 15) + 'px';
        elementoCursor.style.top = (evento.clientY + 12) + 'px';
    });

    document.addEventListener('mouseleave', function() {
        if (elementoCursor) elementoCursor.style.opacity = '0';
    });

    document.addEventListener('mouseenter', function() {
        if (elementoCursor && cursorPersonalizadoAtivo) elementoCursor.style.opacity = '1';
    });

    document.addEventListener('mousedown', function() {
        if (!cursorPersonalizadoAtivo) return;

        elementoCursor.classList.remove('machadada');
        void elementoCursor.offsetWidth;
        elementoCursor.classList.add('machadada');
    });
}

function criarJanelaEscolhaAplicativo(nomeAplicativo, enderecoNavegador) {
    const janelaExistente = document.getElementById('janela-escolha-aplicativo');
    if (janelaExistente) {
        janelaExistente.remove();
    }

    const janela = document.createElement('div');
    janela.id = 'janela-escolha-aplicativo';
    janela.className = 'janela-fundo';
    janela.innerHTML =
        '<div class="janela-conteudo">' +
            '<div></div>' +
            '<div class="janela-interna">' +
                '<div class="janela-cabecalho">' +
                    '<div class="janela-icone-caixa">' +
                        '<i class="fab fa-' + nomeAplicativo.toLowerCase() + ' janela-icone"></i>' +
                    '</div>' +
                    '<h3 class="janela-titulo">' + nomeAplicativo + '</h3>' +
                    '<p class="janela-texto">Como deseja acessar o link ?</p>' +
                '</div>' +
                '<div class="janela-botoes">' +
                    '<div class="caixa-botao-aplicativo">' +
                        '<button id="botao-abrir-aplicativo">' +
                            '<div class="brilho-botao"></div>' +
                            '<i class="fas fa-desktop icone-botao-janela"></i>' +
                            '<span class="texto-botao-janela">Acessar pelo Aplicativo</span>' +
                        '</button>' +
                        '<div class="caixa-icone-informacao">' +
                            '<i class="fas fa-info-circle icone-informacao"></i>' +
                            '<div class="caixa-explicacao">' +
                                '<p>Ao clicar, o navegador vai perguntar se pode abrir o ' + nomeAplicativo + '. Clique em <strong>Abrir</strong>. Se marcar "Sempre permitir", ele não pergunta mais.</p>' +
                            '</div>' +
                        '</div>' +
                    '</div>' +
                    '<button id="botao-abrir-navegador">' +
                        '<div class="brilho-botao"></div>' +
                        '<i class="fas fa-globe icone-botao-janela"></i>' +
                        '<span class="texto-botao-janela">Acessar pelo Navegador</span>' +
                    '</button>' +
                '</div>' +
                '<button id="botao-cancelar"><div class="brilho-botao brilho-botao-fraco"></div>Cancelar</button>' +
            '</div>' +
        '</div>';
    document.body.appendChild(janela);

    const iconeInformacao = janela.querySelector('.icone-informacao');
    const caixaExplicacao = janela.querySelector('.caixa-explicacao');
    if (iconeInformacao && caixaExplicacao) {
        iconeInformacao.addEventListener('click', function(evento) {
            evento.preventDefault();
            evento.stopPropagation();
            if (ehCelular()) {
                caixaExplicacao.classList.toggle('mostrar-celular');
            }
        });
    }

    function fecharJanela() {
        janela.remove();
    }

    document.getElementById('botao-abrir-aplicativo').addEventListener('click', function(evento) {
        evento.preventDefault();
        evento.stopPropagation();

        this.style.transform = 'scale(0.98)';

        if (!ehCelular()) {
            desativarCursorPersonalizado();
        }

        setTimeout(function() {
            if (nomeAplicativo === 'Discord') {
                window.location.href = 'discord:///invite/' + enderecoNavegador.split('/').pop();
            } else if (nomeAplicativo === 'Steam') {
                window.location.href = 'steam://openurl/' + enderecoNavegador;
            }

            fecharJanela();

            if (!ehCelular()) {
                setTimeout(ativarCursorPersonalizado, 500);
            }
        }, 150);
    });

    document.getElementById('botao-abrir-navegador').addEventListener('click', function(evento) {
        evento.preventDefault();
        evento.stopPropagation();

        this.style.transform = 'scale(0.98)';

        setTimeout(function() {
            window.open(enderecoNavegador, '_blank');
            fecharJanela();
        }, 150);
    });

    document.getElementById('botao-cancelar').addEventListener('click', function(evento) {
        evento.preventDefault();
        evento.stopPropagation();

        this.style.transform = 'scale(0.98)';

        setTimeout(fecharJanela, 150);
    });
}

function prepararLinksAplicativos() {
    const linkSteam = document.getElementById('link-steam');
    if (linkSteam) {
        const enderecoSteam = 'https://steamcommunity.com/profiles/76561198268358383/';
        linkSteam.addEventListener('click', function(evento) {
            evento.preventDefault();

            if (ehCelular() || window.innerWidth <= 768) {
                window.open(enderecoSteam, '_blank');
            } else {
                criarJanelaEscolhaAplicativo('Steam', enderecoSteam);
            }
        });
    }

    const linkDiscord = document.getElementById('link-discord');
    if (linkDiscord) {
        const enderecoDiscord = 'https://discord.gg/puXGnwvEF5';
        linkDiscord.addEventListener('click', function(evento) {
            evento.preventDefault();

            if (ehCelular() || window.innerWidth <= 768) {
                window.open(enderecoDiscord, '_blank');
            } else {
                criarJanelaEscolhaAplicativo('Discord', enderecoDiscord);
            }
        });
    }
}

function prepararSonsBotoes() {
    const somPassarMouse = new Audio('audio/tic.mp3');
    somPassarMouse.volume = 0.3;

    const somClique = new Audio('audio/clic.mp3');
    somClique.volume = 0.5;

    const somMachado = new Audio('audio/machado.mp3');
    somMachado.volume = 0.5;

    let sonsLiberados = false;
    let primeiroClique = true;

    document.addEventListener('keydown', function() { primeiroClique = false; }, { once: true });
    document.addEventListener('touchstart', function() { primeiroClique = false; }, { once: true });

    function liberarSons() {
        if (sonsLiberados) return;
        sonsLiberados = true;

        [somMachado, somClique, somPassarMouse].forEach(function(som) {
            som.muted = true;
            som.play().then(function() {
                som.pause();
                som.currentTime = 0;
                som.muted = false;
            }).catch(function() {
                som.muted = false;
            });
        });
    }

    document.addEventListener('pointerdown', liberarSons, { once: true });
    document.addEventListener('click', liberarSons, { once: true });
    document.addEventListener('touchstart', liberarSons, { once: true });
    document.addEventListener('keydown', liberarSons, { once: true });

    function ehBotaoJanela(alvo) {
        return alvo.closest && (
            alvo.closest('#botao-abrir-aplicativo') ||
            alvo.closest('#botao-abrir-navegador') ||
            alvo.closest('#botao-cancelar') ||
            alvo.closest('.icone-informacao') ||
            alvo.closest('#caixa-contagem')
        );
    }

    function ehControleAudio(alvo) {
        return alvo.id === 'botao-mudo' || alvo.id === 'botao-proxima-musica' ||
            (alvo.closest && (alvo.closest('#botao-mudo') || alvo.closest('#botao-proxima-musica')));
    }

    function tocarSomPassarMouse(evento) {
        if (!sonsLiberados) return;

        const ehBotao = evento.target.closest &&
            (evento.target.closest('.botao') || ehBotaoJanela(evento.target));

        if (ehBotao && !ehControleAudio(evento.target)) {
            somPassarMouse.currentTime = 0;
            somPassarMouse.play().catch(function() {});
        }
    }

    function tocarSomClique(evento) {
        if (!sonsLiberados) return;

        if (primeiroClique) {
            primeiroClique = false;
            return;
        }

        if (ehControleAudio(evento.target)) {
            evento.stopPropagation();
            somClique.currentTime = 0;
            somClique.play().catch(function() {});
            return;
        }

        if (ehBotaoJanela(evento.target)) {
            evento.stopPropagation();
            evento.stopImmediatePropagation();

            setTimeout(function() {
                somClique.currentTime = 0;
                somClique.play().catch(function() {});
            }, 5);
            return;
        }

        if (evento.target.closest && evento.target.closest('.imagem-clicavel')) return;
        if (evento.target.closest && evento.target.closest('.imagem-nome')) return;

        if (evento.target.closest && evento.target.closest('.botao')) {
            somClique.currentTime = 0;
            somClique.play().catch(function() {});
            return;
        }

        somMachado.currentTime = 0;
        somMachado.play().catch(function() {});
    }

    function ligarSonsNosBotoes() {
        document.querySelectorAll('.botao').forEach(function(botao) {
            if (!botao.hasAttribute('data-som-ligado')) {
                botao.setAttribute('data-som-ligado', 'true');
                botao.addEventListener('mouseenter', tocarSomPassarMouse);
                botao.addEventListener('click', tocarSomClique);
            }
        });

        const caixaContagem = document.getElementById('caixa-contagem');
        if (caixaContagem && !caixaContagem.hasAttribute('data-som-ligado')) {
            caixaContagem.setAttribute('data-som-ligado', 'true');
            caixaContagem.addEventListener('click', tocarSomClique);
        }

        document.querySelectorAll('#botao-mudo, #botao-proxima-musica').forEach(function(botao) {
            if (!botao.hasAttribute('data-som-ligado')) {
                botao.setAttribute('data-som-ligado', 'true');
                botao.addEventListener('click', tocarSomClique);
            }
        });
    }

    const observadorJanela = new MutationObserver(function(mudancas) {
        mudancas.forEach(function(mudanca) {
            if (mudanca.addedNodes.length) {
                const janela = document.getElementById('janela-escolha-aplicativo');
                if (janela) {
                    janela.querySelectorAll('button, .icone-informacao').forEach(function(botao) {
                        if (!botao.hasAttribute('data-som-janela')) {
                            botao.setAttribute('data-som-janela', 'true');
                            botao.addEventListener('click', tocarSomClique);
                            if (botao.tagName === 'BUTTON') {
                                botao.addEventListener('mouseenter', tocarSomPassarMouse);
                            }
                        }
                    });
                }
            }
        });
    });

    observadorJanela.observe(document.body, { childList: true, subtree: true });
    ligarSonsNosBotoes();

    document.body.addEventListener('click', function(evento) {
        if (!sonsLiberados) return;
        if (primeiroClique) {
            primeiroClique = false;
            return;
        }

        const ehBotao = evento.target.closest && evento.target.closest('.botao');
        const ehImagemVovo = evento.target.closest && evento.target.closest('.imagem-clicavel');
        const ehImagemNome = evento.target.closest && evento.target.closest('.imagem-nome');

        if (!ehBotaoJanela(evento.target) && !ehBotao && !ehImagemVovo && !ehImagemNome) {
            somMachado.currentTime = 0;
            somMachado.play().catch(function() {});
        }
    });
}

function prepararMusicas() {
    const arquivosMusicas = [
        'audio/intro.mp3',
        'audio/musica1.mp3',
        'audio/musica2.mp3',
        'audio/musica3.mp3'
    ];

    const musicas = arquivosMusicas.map(function(caminho) {
        const audio = new Audio(caminho);
        audio.preload = 'auto';
        audio.volume = 0.5;
        audio.muted = true;
        return audio;
    });

    let indiceMusica = 0;
    let sequenciaIniciada = false;
    let estaMudo = true;
    let musicaAtual = null;
    let aberturaTocadaNaSessao = false;
    const aberturaJaTocadaAntes = sessionStorage.getItem('introTocado') === 'true';
    let aberturaTerminou = aberturaJaTocadaAntes;
    let ultimaMusicaTocada = -1;

    const botaoMudo = document.getElementById('botao-mudo');
    const botaoProximaMusica = document.getElementById('botao-proxima-musica');

    let somSkoll = null;
    let somSkollCarregado = false;
    let skollTocando = false;

    function prepararSomSkoll() {
        somSkoll = new Audio('audio/voz.mp3');
        somSkoll.preload = 'auto';
        somSkoll.volume = 0.5;

        somSkoll.addEventListener('canplaythrough', function() {
            somSkollCarregado = true;
        });

        somSkoll.addEventListener('error', function() {
            somSkollCarregado = false;
        });

        somSkoll.load();
    }

    prepararSomSkoll();

    function atualizarBotaoProximaMusica() {
        if (botaoProximaMusica) {
            if (estaMudo || !sequenciaIniciada) {
                botaoProximaMusica.classList.add('oculto');
            } else {
                botaoProximaMusica.classList.remove('oculto');
            }
        }
    }

    function tirarMudoAutomaticamente() {
        estaMudo = false;
        musicas.forEach(function(musica) { musica.muted = false; });
        if (botaoMudo) {
            botaoMudo.innerHTML = '<i class="fas fa-volume-up"></i>';
        }
        atualizarBotaoProximaMusica();
    }

    function sortearMusicaDiferente(indiceAtual) {
        if (musicas.length <= 2) {
            return 1;
        }

        const indicesDisponiveis = [];
        for (let i = 1; i < musicas.length; i++) {
            if (i !== indiceAtual) {
                indicesDisponiveis.push(i);
            }
        }

        if (indicesDisponiveis.length === 0) {
            return 1;
        }

        return indicesDisponiveis[Math.floor(Math.random() * indicesDisponiveis.length)];
    }

    function descobrirProximaMusica(indiceAtual) {
        if (!aberturaTocadaNaSessao && !aberturaJaTocadaAntes) {
            return 0;
        }

        if (indiceAtual === 0) {
            return sortearMusicaDiferente(ultimaMusicaTocada);
        }

        return sortearMusicaDiferente(indiceAtual);
    }

    function tocarMusicaAtual() {
        musicaAtual = musicas[indiceMusica];
        musicaAtual.currentTime = 0;

        if (indiceMusica !== 0) {
            ultimaMusicaTocada = indiceMusica;
        }

        musicaAtual.play().then(function() {
            if (estaMudo) tirarMudoAutomaticamente();
            atualizarBotaoProximaMusica();

            if (indiceMusica === 0 && !aberturaTocadaNaSessao) {
                aberturaTocadaNaSessao = true;
                sessionStorage.setItem('introTocado', 'true');
            }
        }).catch(function() {
            setTimeout(function() {
                indiceMusica = descobrirProximaMusica(indiceMusica);
                tocarMusicaAtual();
            }, 500);
        });

        musicaAtual.onended = function() {
            if (indiceMusica === 0) {
                aberturaTerminou = true;
                const imagemVovo = document.querySelector('.imagem-clicavel');
                if (imagemVovo) {
                    imagemVovo.title = '';
                }
            }

            indiceMusica = descobrirProximaMusica(indiceMusica);
            tocarMusicaAtual();
        };

        musicaAtual.onerror = function() {
            indiceMusica = descobrirProximaMusica(indiceMusica);
            tocarMusicaAtual();
        };
    }

    function pularParaProximaMusica() {
        if (!sequenciaIniciada || !musicaAtual) return;

        musicaAtual.pause();
        musicaAtual.currentTime = 0;
        musicaAtual.onended = null;
        musicaAtual.onerror = null;

        indiceMusica = sortearMusicaDiferente(indiceMusica);
        tocarMusicaAtual();
    }

    function desbloquearMusicas() {
        musicas.forEach(function(musica) {
            if (musica === musicaAtual) return;
            musica.muted = true;
            musica.play().then(function() {
                musica.pause();
                musica.currentTime = 0;
                musica.muted = estaMudo;
            }).catch(function() {
                musica.muted = estaMudo;
            });
        });
    }

    function iniciarSequenciaMusicas() {
        if (sequenciaIniciada) return;
        sequenciaIniciada = true;

        tirarMudoAutomaticamente();

        if (!aberturaJaTocadaAntes) {
            indiceMusica = 0;
        } else {
            aberturaTocadaNaSessao = true;
            aberturaTerminou = true;
            indiceMusica = sortearMusicaDiferente(-1);
        }

        tocarMusicaAtual();
        desbloquearMusicas();
    }

    aguardarLiberacao(function() {
        ['pointerdown', 'click', 'mousedown', 'touchstart', 'touchend', 'keydown'].forEach(function(nomeEvento) {
            window.addEventListener(nomeEvento, iniciarSequenciaMusicas, { once: true });
        });
    });

    if (botaoMudo) {
        botaoMudo.addEventListener('click', function() {
            estaMudo = !estaMudo;
            musicas.forEach(function(musica) { musica.muted = estaMudo; });

            botaoMudo.innerHTML = estaMudo
                ? '<i class="fas fa-volume-mute icone-mudo"></i>'
                : '<i class="fas fa-volume-up"></i>';

            atualizarBotaoProximaMusica();
        });
    }

    if (botaoProximaMusica) {
        botaoProximaMusica.addEventListener('click', pularParaProximaMusica);
    }

    atualizarBotaoProximaMusica();

    const imagemVovo = document.querySelector('.imagem-clicavel');

    if (imagemVovo) {
        function criarEfeitoSkoll(elemento, posicaoX, posicaoY) {
            elemento.classList.add('tremendo');

            const textoSkoll = document.createElement('div');
            textoSkoll.className = 'texto-skoll';
            textoSkoll.textContent = 'SKOLL';
            textoSkoll.style.left = posicaoX + 'px';
            textoSkoll.style.top = posicaoY + 'px';
            textoSkoll.style.transform = 'translate(-50%, -50%)';
            document.body.appendChild(textoSkoll);

            setTimeout(function() {
                elemento.classList.remove('tremendo');
            }, 1500);

            setTimeout(function() {
                textoSkoll.remove();
            }, 1500);
        }

        function tocarSomSkoll() {
            if (!somSkoll) return;

            skollTocando = true;

            try {
                somSkoll.currentTime = 0;
                somSkoll.play().catch(function() {
                    skollTocando = false;
                });
            } catch (erro) {
                skollTocando = false;
            }

            somSkoll.onended = function() {
                skollTocando = false;
            };

            somSkoll.onerror = function() {
                skollTocando = false;
            };
        }

        imagemVovo.addEventListener('click', function(evento) {
            if (!aberturaTerminou) {
                return;
            }

            criarEfeitoSkoll(this, evento.clientX, evento.clientY);

            if (skollTocando) {
                return;
            }

            if (!somSkollCarregado || !somSkoll) {
                setTimeout(function() {
                    if (somSkoll) {
                        tocarSomSkoll();
                    } else {
                        prepararSomSkoll();
                        setTimeout(tocarSomSkoll, 100);
                    }
                }, 100);
                return;
            }

            tocarSomSkoll();
        });
    }
}

function prepararSomPedra() {
    const somPedra = new Audio('audio/pedra.mp3');
    somPedra.preload = 'auto';
    somPedra.volume = 0.5;
    somPedra.load();

    document.addEventListener('DOMContentLoaded', function() {
        const imagemNome = document.querySelector('img.imagem-nome');

        if (imagemNome) {
            imagemNome.addEventListener('mousedown', function() {
                try {
                    const som = somPedra.cloneNode();
                    som.volume = 0.5;
                    som.play().catch(function() {});
                } catch (erro) {}
            });
        }
    });
}

const MES_ANIVERSARIO = 6;
const DIA_ANIVERSARIO = 16;


let caixaEfeito = null;
let animacaoEfeito = null;
let efeitoAtual = '';

function iniciarEfeito(nome, arquivo, dadosEmbutidos) {
    if (efeitoAtual === nome) return;
    pararEfeito();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (typeof lottie === 'undefined') return;

    efeitoAtual = nome;
    caixaEfeito = document.createElement('div');
    caixaEfeito.id = 'efeito-sazonal';
    document.body.appendChild(caixaEfeito);

    function montarEfeito(dadosAnimacao) {
        if (!caixaEfeito || efeitoAtual !== nome) return;
        animacaoEfeito = lottie.loadAnimation({
            container: caixaEfeito,
            renderer: 'canvas',
            loop: true,
            autoplay: true,
            animationData: dadosAnimacao,
            rendererSettings: { preserveAspectRatio: 'xMidYMid slice' }
        });
        if (document.hidden) {
            animacaoEfeito.pause();
        }
    }

    fetch(arquivo)
        .then(function(resposta) {
            if (!resposta.ok) throw new Error('efeito nao encontrado');
            return resposta.json();
        })
        .then(montarEfeito)
        .catch(function() {
            if (dadosEmbutidos) montarEfeito(dadosEmbutidos);
        });
}

function pararEfeito() {
    if (animacaoEfeito) animacaoEfeito.destroy();
    animacaoEfeito = null;
    if (caixaEfeito) caixaEfeito.remove();
    caixaEfeito = null;
    efeitoAtual = '';
}

function domingoDePascoa(ano) {
    const a = ano % 19;
    const b = Math.floor(ano / 100);
    const c = ano % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mes = Math.floor((h + l - 7 * m + 114) / 31);
    const dia = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(ano, mes - 1, dia);
}

function atualizarContagemAniversario() {
    const caixaContagem = document.getElementById('caixa-contagem');
    if (!caixaContagem) return;

    const imagemVovo = document.querySelector('.imagem-vovo');
    const hoje = new Date();
    const anoAtual = hoje.getFullYear();

    let dataAniversario = new Date(anoAtual, MES_ANIVERSARIO - 1, DIA_ANIVERSARIO);

    if (hoje > dataAniversario) {
        dataAniversario = new Date(anoAtual + 1, MES_ANIVERSARIO - 1, DIA_ANIVERSARIO);
    }

    const diferenca = dataAniversario - hoje;
    const diasFaltando = Math.ceil(diferenca / (1000 * 60 * 60 * 24));
    const diaAtual = hoje.getDate();
    const mesAtual = hoje.getMonth() + 1;

    let deveMostrar = false;
    let fotoAniversario = false;
    let efeitoAniversario = false;
    let mensagem = '';
    let prefixo = 'Faltam ';

    if (mesAtual === MES_ANIVERSARIO && diaAtual === DIA_ANIVERSARIO + 1) {
        deveMostrar = true;
        fotoAniversario = true;
        efeitoAniversario = true;
        prefixo = '';
        mensagem = 'VOVO fez aniversário ontem';
    } else if (mesAtual === MES_ANIVERSARIO && diaAtual === DIA_ANIVERSARIO) {
        deveMostrar = true;
        fotoAniversario = true;
        efeitoAniversario = true;
        prefixo = '';
        mensagem = 'Hoje é o dia do VOVO';
    } else if (diasFaltando <= 30 && diasFaltando > 0) {
        deveMostrar = true;
        const horas = Math.floor((diferenca % 86400000) / 3600000);
        const minutos = Math.floor((diferenca % 3600000) / 60000);
        const segundos = Math.floor((diferenca % 60000) / 1000);

        if (diasFaltando === 0) {
            mensagem = horas + 'h ' + minutos + 'm ' + segundos + 's';
        } else if (diasFaltando === 1) {
            prefixo = 'Falta ';
            mensagem = '1 dia, ' + horas + 'h ' + minutos + 'm ' + segundos + 's';
        } else {
            mensagem = diasFaltando + ' dias, ' + horas + 'h ' + minutos + 'm ' + segundos + 's';
        }
    }

    if (efeitoAniversario) {
        iniciarEfeito('aniversario', 'json/aniversario.json',
            typeof dadosAniversario !== 'undefined' ? dadosAniversario : null);
    } else {
        if ((mesAtual === 12 && diaAtual === 31) || (mesAtual === 1 && diaAtual <= 12)) {
            iniciarEfeito('fogos', 'json/ano-novo.json',
                typeof dadosAnoNovo !== 'undefined' ? dadosAnoNovo : null);
            deveMostrar = true;
            prefixo = '';
            mensagem = 'Feliz ' + (mesAtual === 12 ? anoAtual + 1 : anoAtual);
        } else if (Math.floor((new Date(anoAtual, mesAtual - 1, diaAtual) - domingoDePascoa(anoAtual)) / 86400000) >= -6 &&
                   Math.floor((new Date(anoAtual, mesAtual - 1, diaAtual) - domingoDePascoa(anoAtual)) / 86400000) <= 0) {
            iniciarEfeito('pascoa', 'json/pascoa.json',
                typeof dadosPascoa !== 'undefined' ? dadosPascoa : null);
            deveMostrar = true;
            prefixo = '';
            mensagem = 'Feliz Páscoa';
        } else if (mesAtual === 12 && diaAtual <= 25) {
            iniciarEfeito('neve', 'json/natal.json',
                typeof dadosNatal !== 'undefined' ? dadosNatal : null);
            deveMostrar = true;
            prefixo = '';
            mensagem = 'Feliz Natal';
        } else {
            pararEfeito();
        }
    }

    if (fotoAniversario) {
        if (imagemVovo && imagemVovo.src.indexOf('aniversario.webp') === -1) {
            imagemVovo.src = 'imagem/aniversario.webp';
        }
    } else if (imagemVovo && imagemVovo.src.indexOf('aniversario.webp') !== -1) {
        imagemVovo.src = 'imagem/vovo.webp';
    }

    if (deveMostrar) {
        caixaContagem.classList.remove('oculta');
    } else {
        if (imagemVovo && imagemVovo.src.indexOf('vovo.webp') === -1) {
            imagemVovo.src = 'imagem/vovo.webp';
        }
        caixaContagem.classList.add('oculta');
        return;
    }

    const elementoContagem = document.getElementById('contagem');
    const elementoPrefixo = document.getElementById('prefixo-contagem');
    const elementoTexto = document.getElementById('texto-contagem');

    if (elementoPrefixo) {
        elementoPrefixo.innerHTML = prefixo;
        elementoPrefixo.style.display = prefixo ? '' : 'none';
    }
    if (elementoContagem) elementoContagem.innerHTML = mensagem;
    if (elementoTexto && prefixo.indexOf('Falta') !== 0) {
        elementoTexto.style.animation = 'pulsar-alarme 0.3s infinite';
    } else if (elementoTexto) {
        elementoTexto.style.animation = 'pulsar-alarme 1s infinite';
    }
}

carregarPagina();
centralizarImagens();

aguardarLiberacao(function() {
    document.addEventListener('click', ativarSite);
    document.addEventListener('contextmenu', ativarSite);
    document.addEventListener('mousedown', ativarSite);
    document.addEventListener('touchstart', ativarSite);
    document.addEventListener('keydown', ativarSite);
});

iniciarCursorPersonalizado();
prepararSonsBotoes();
prepararSomPedra();

document.addEventListener('contextmenu', function(evento) { evento.preventDefault(); });
document.addEventListener('dragstart', function(evento) { evento.preventDefault(); });

document.addEventListener('DOMContentLoaded', function() {
    aguardarLiberacao(prepararLinksAplicativos);
    prepararMusicas();
    atualizarContagemAniversario();
    setInterval(atualizarContagemAniversario, 1000);
});
