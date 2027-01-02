import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PERFIL_ID = 308092655;//293879595 Teste Daniel GAY
const TOTAL_PARTIDAS = 500;
const CONTA_ANONIMA = 4294967295;
const BASE_STEAM64 = 76561197960265728n;
const DESLOCAMENTO_FUSO = -5 * 60 * 60;
const NOMES_DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const ORDEM_DIAS = [1, 2, 3, 4, 5, 6, 0];

async function consultar(caminho, parametros) {
    const endereco = new URL('https://api.steampowered.com/' + caminho);
    Object.entries(parametros).forEach(function(par) {
        endereco.searchParams.set(par[0], String(par[1]));
    });
    const resposta = await fetch(endereco);
    if (!resposta.ok) throw new Error('Erro da Steam (' + resposta.status + ') em ' + caminho);
    return resposta.json();
}

async function buscarPartidas(chave) {
    const partidas = [];
    const vistos = new Set();
    let antes = null;
    while (partidas.length < TOTAL_PARTIDAS) {
        const parametros = {key: chave, account_id: PERFIL_ID, matches_requested: 100};
        if (antes) parametros.start_at_match_id = antes;
        const dados = await consultar('IDOTA2Match_570/GetMatchHistory/v1/', parametros);
        const lote = dados.result && Array.isArray(dados.result.matches) ? dados.result.matches : [];
        if (!lote.length) break;
        let novas = 0;
        lote.forEach(function(partida) {
            if (!vistos.has(partida.match_id)) {
                vistos.add(partida.match_id);
                partidas.push(partida);
                novas += 1;
            }
        });
        antes = lote[lote.length - 1].match_id;
        if (!novas || lote.length < 100) break;
    }
    return partidas.slice(0, TOTAL_PARTIDAS);
}

async function buscarHerois(chave) {
    const dados = await consultar('IEconDOTA2_570/GetHeroes/v1/', {key: chave, language: 'pt'});
    const herois = new Map();
    const lista = dados.result && Array.isArray(dados.result.heroes) ? dados.result.heroes : [];
    lista.forEach(function(heroi) {
        const curto = String(heroi.name || '').replace('npc_dota_hero_', '');
        herois.set(heroi.id, {
            nome: heroi.localized_name || curto,
            icone: 'https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/heroes/' + curto + '.png'
        });
    });
    return herois;
}

async function buscarPerfis(chave, contas) {
    const perfis = new Map();
    const unicas = Array.from(new Set(contas));
    for (let inicio = 0; inicio < unicas.length; inicio += 100) {
        const ids = unicas.slice(inicio, inicio + 100).map(function(conta) {
            return (BASE_STEAM64 + BigInt(conta)).toString();
        }).join(',');
        const dados = await consultar('ISteamUser/GetPlayerSummaries/v2/', {key: chave, steamids: ids});
        const lista = dados.response && Array.isArray(dados.response.players) ? dados.response.players : [];
        lista.forEach(function(jogador) {
            const conta = Number(BigInt(jogador.steamid) - BASE_STEAM64);
            perfis.set(conta, jogador);
        });
    }
    return perfis;
}

function jogadorDoPerfil(partida) {
    return partida.players.find(function(jogador) {
        return Number(jogador.account_id) === PERFIL_ID;
    });
}

function ladoDoJogador(jogador) {
    if (jogador.team_number === 0 || jogador.team_number === 1) {
        return jogador.team_number === 0 ? 'iluminados' : 'temidos';
    }
    return jogador.player_slot < 128 ? 'iluminados' : 'temidos';
}

function statusDoPerfil(perfil) {
    if (perfil.gameid) return {estado: 'jogando', jogo: perfil.gameextrainfo || null, jogoId: Number(perfil.gameid) || null};
    if (Number(perfil.personastate) > 0) return {estado: 'online', jogo: null, jogoId: null};
    return {estado: 'offline', jogo: null, jogoId: null};
}

function dataLocal(segundos) {
    return new Date((segundos + DESLOCAMENTO_FUSO) * 1000);
}

function contar(mapa, chave) {
    mapa.set(chave, (mapa.get(chave) || 0) + 1);
}

function maiores(mapa, limite) {
    return Array.from(mapa.entries()).sort(function(a, b) { return b[1] - a[1]; }).slice(0, limite);
}

async function buscarDetalhes(chave, partidas) {
    const detalhes = new Map();
    for (const partida of partidas) {
        try {
            const resposta = await fetch('https://api.opendota.com/api/matches/' + partida.match_id);
            if (!resposta.ok) continue;
            const dados = await resposta.json();
            if (dados && typeof dados.radiant_win === 'boolean') detalhes.set(partida.match_id, dados);
        } catch (erro) {}
    }
    return detalhes;
}

function seloDaPartida(vitoria, diferenca, duracao) {
    const massacre = diferenca >= 18 || (diferenca >= 12 && duracao < 1800);
    if (massacre) return vitoria ? 'folga' : 'massacre';
    if (diferenca <= 6) return 'apertada';
    return null;
}

function resultadoDaPartida(detalhe, lado) {
    if (!detalhe || typeof detalhe.radiant_win !== 'boolean') return null;
    const iluminadosVenceram = detalhe.radiant_win;
    const vitoria = lado === 'iluminados' ? iluminadosVenceram : !iluminadosVenceram;
    const placarIluminados = Number(detalhe.radiant_score) || 0;
    const placarTemidos = Number(detalhe.dire_score) || 0;
    const jogador = (detalhe.players || []).find(function(item) {
        return Number(item.account_id) === PERFIL_ID;
    }) || {};
    return {
        vitoria: vitoria,
        selo: seloDaPartida(vitoria, Math.abs(placarIluminados - placarTemidos), Number(detalhe.duration) || 0),
        placar: lado === 'iluminados' ? [placarIluminados, placarTemidos] : [placarTemidos, placarIluminados],
        duracao: Number(detalhe.duration) || 0,
        abates: Number(jogador.kills) || 0,
        mortes: Number(jogador.deaths) || 0,
        assistencias: Number(jogador.assists) || 0,
        ouroPorMinuto: Number(jogador.gold_per_min) || 0
    };
}

async function buscarNivel(chave, conta) {
    try {
        const dados = await consultar('IPlayerService/GetSteamLevel/v1/', {key: chave, steamid: (BASE_STEAM64 + BigInt(conta)).toString()});
        return dados.response && dados.response.player_level ? dados.response.player_level : null;
    } catch (erro) {
        return null;
    }
}

async function principal() {
    const chave = process.env.STEAM_API_KEY;
    if (!chave) throw new Error('Falta o secret STEAM_API_KEY');
    const partidas = await buscarPartidas(chave);
    if (!partidas.length) throw new Error('Nenhuma partida encontrada para o perfil ' + PERFIL_ID);
    const herois = await buscarHerois(chave);
    const detalhes = await buscarDetalhes(chave, partidas.slice(0, 20));
    const contagemHerois = new Map();
    const contagemCompanheiros = new Map();
    const contagemAdversarios = new Map();
    const heroisDosCompanheiros = new Map();
    const heroisDosAdversarios = new Map();
    const ultimaVezJuntos = new Map();
    const horasJuntos = new Map();
    const detalhesHerois = new Map();
    const partidasPorDiaSemana = [0, 0, 0, 0, 0, 0, 0];
    const partidasPorHora = new Array(24).fill(0);
    const diasJogados = new Set();
    let classificadas = 0;
    let iluminados = 0;
    let temidos = 0;
    partidas.forEach(function(partida) {
        if (partida.lobby_type === 7) classificadas += 1;
        const local = dataLocal(partida.start_time);
        partidasPorDiaSemana[local.getUTCDay()] += 1;
        partidasPorHora[local.getUTCHours()] += 1;
        diasJogados.add(local.getUTCFullYear() + '-' + local.getUTCMonth() + '-' + local.getUTCDate());
        const jogador = jogadorDoPerfil(partida);
        if (!jogador) return;
        contar(contagemHerois, jogador.hero_id);
        if (!detalhesHerois.has(jogador.hero_id)) detalhesHerois.set(jogador.hero_id, {ultimaVez: 0, horas: new Array(24).fill(0), dias: [0, 0, 0, 0, 0, 0, 0], iluminados: 0, temidos: 0, companheiros: new Map()});
        const detalheHeroi = detalhesHerois.get(jogador.hero_id);
        if (partida.start_time > detalheHeroi.ultimaVez) detalheHeroi.ultimaVez = partida.start_time;
        detalheHeroi.horas[local.getUTCHours()] += 1;
        detalheHeroi.dias[local.getUTCDay()] += 1;
        if (ladoDoJogador(jogador) === 'iluminados') { iluminados += 1; detalheHeroi.iluminados += 1; }
        else { temidos += 1; detalheHeroi.temidos += 1; }
        partida.players.forEach(function(outro) {
            const conta = Number(outro.account_id);
            if (!conta || conta === CONTA_ANONIMA || conta === PERFIL_ID) return;
            if (!ultimaVezJuntos.has(conta) || partida.start_time > ultimaVezJuntos.get(conta)) ultimaVezJuntos.set(conta, partida.start_time);
            if (!horasJuntos.has(conta)) horasJuntos.set(conta, new Array(24).fill(0));
            horasJuntos.get(conta)[local.getUTCHours()] += 1;
            if (outro.team_number === jogador.team_number) {
                contar(detalheHeroi.companheiros, conta);
                contar(contagemCompanheiros, conta);
                if (!heroisDosCompanheiros.has(conta)) heroisDosCompanheiros.set(conta, new Map());
                contar(heroisDosCompanheiros.get(conta), outro.hero_id);
            } else {
                contar(contagemAdversarios, conta);
                if (!heroisDosAdversarios.has(conta)) heroisDosAdversarios.set(conta, new Map());
                contar(heroisDosAdversarios.get(conta), outro.hero_id);
            }
        });
    });
    const total = partidas.length;
    const topHerois = maiores(contagemHerois, 6);
    const topCompanheiros = maiores(contagemCompanheiros, 6);
    const topAdversarios = maiores(contagemAdversarios, 6);
    const perfis = await buscarPerfis(chave, [PERFIL_ID].concat(topCompanheiros.map(function(item) { return item[0]; }), topAdversarios.map(function(item) { return item[0]; })));
    const perfil = perfis.get(PERFIL_ID) || {};
    const niveis = new Map();
    for (const item of topCompanheiros.concat(topAdversarios)) {
        niveis.set(item[0], await buscarNivel(chave, item[0]));
    }
    const datas = partidas.map(function(partida) { return partida.start_time; });
    const diasSemana = ORDEM_DIAS.map(function(dia) {
        return {dia: NOMES_DIAS[dia], partidas: partidasPorDiaSemana[dia]};
    });
    const diaMaisJogado = diasSemana.reduce(function(maior, dia) {
        return dia.partidas > maior.partidas ? dia : maior;
    }, diasSemana[0]);
    let horaPico = 0;
    partidasPorHora.forEach(function(quantidade, hora) {
        if (quantidade > partidasPorHora[horaPico]) horaPico = hora;
    });
    let sequenciaAtual = 0;
    let heroiSequenciaAtual = null;
    let maiorSequencia = {id: 0, partidas: 0};
    const maiorSequenciaPorHeroi = new Map();
    partidas.forEach(function(partida) {
        const jogador = jogadorDoPerfil(partida);
        const heroiId = jogador ? jogador.hero_id : null;
        if (heroiId !== null && heroiId === heroiSequenciaAtual) sequenciaAtual += 1;
        else {
            heroiSequenciaAtual = heroiId;
            sequenciaAtual = heroiId === null ? 0 : 1;
        }
        if (sequenciaAtual > maiorSequencia.partidas) maiorSequencia = {id: heroiId, partidas: sequenciaAtual};
        if (heroiId !== null && sequenciaAtual > (maiorSequenciaPorHeroi.get(heroiId) || 0)) maiorSequenciaPorHeroi.set(heroiId, sequenciaAtual);
    });
    const contagemMomento = new Map();
    partidas.slice(0, 20).forEach(function(partida) {
        const jogador = jogadorDoPerfil(partida);
        if (jogador) contar(contagemMomento, jogador.hero_id);
    });
    const topoMomento = maiores(contagemMomento, 1)[0] || [0, 0];
    function infoHeroi(id) {
        const heroi = herois.get(id) || {nome: 'Herói ' + id, icone: ''};
        return {id: id, nome: heroi.nome, icone: heroi.icone};
    }
    function infoPessoa(conta, partidasJuntas, heroisDaPessoa) {
        const pessoa = perfis.get(conta) || {};
        const horas = horasJuntos.get(conta) || [];
        let horaPicoPessoa = 0;
        horas.forEach(function(quantidade, hora) {
            if (quantidade > (horas[horaPicoPessoa] || 0)) horaPicoPessoa = hora;
        });
        return {
            nome: pessoa.personaname || String(conta),
            foto: pessoa.avatarmedium || pessoa.avatar || '',
            partidas: partidasJuntas,
            urlPerfil: pessoa.profileurl || '',
            pais: pessoa.loccountrycode || '',
            status: statusDoPerfil(pessoa),
            ultimaOnline: pessoa.lastlogoff || 0,
            criadaEm: pessoa.timecreated ? new Intl.DateTimeFormat('pt-BR', {timeZone: 'America/Rio_Branco', day: '2-digit', month: '2-digit', year: 'numeric'}).format(new Date(pessoa.timecreated * 1000)) : null,
            nivel: niveis.get(conta) || null,
            percentual: Math.round(partidasJuntas / total * 1000) / 10,
            ultimaVez: ultimaVezJuntos.get(conta) || 0,
            horarioPico: horaPicoPessoa,
            herois: maiores(heroisDaPessoa || new Map(), 3).map(function(item) {
                const heroi = infoHeroi(item[0]);
                return {id: heroi.id, nome: heroi.nome, icone: heroi.icone, partidas: item[1]};
            })
        };
    }
    const dados = {
        perfil: PERFIL_ID,
        nome: perfil.personaname || 'Kiusky',
        foto: perfil.avatarfull || perfil.avatarmedium || perfil.avatar || '',
        urlPerfil: perfil.profileurl || '',
        pais: perfil.loccountrycode || '',
        contaCriada: perfil.timecreated || 0,
        criadaEm: perfil.timecreated ? new Intl.DateTimeFormat('pt-BR', {timeZone: 'America/Rio_Branco', day: '2-digit', month: '2-digit', year: 'numeric'}).format(new Date(perfil.timecreated * 1000)) : null,
        status: statusDoPerfil(perfil),
        totalAnalisadas: total,
        primeiraData: Math.min.apply(null, datas),
        ultimaData: Math.max.apply(null, datas),
        heroisDiferentes: contagemHerois.size,
        companheirosDiferentes: contagemCompanheiros.size,
        adversariosDiferentes: contagemAdversarios.size,
        classificadas: classificadas,
        naoClassificadas: total - classificadas,
        iluminados: iluminados,
        temidos: temidos,
        partidasPorDia: Math.round(total / Math.max(1, diasJogados.size) * 10) / 10,
        diaMaisJogado: {dia: diaMaisJogado.dia, partidas: diaMaisJogado.partidas},
        diasSemana: diasSemana,
        horarioPico: {hora: horaPico, partidas: partidasPorHora[horaPico]},
        maiorSequencia: Object.assign(infoHeroi(maiorSequencia.id), {partidas: maiorSequencia.partidas}),
        heroiMomento: Object.assign(infoHeroi(topoMomento[0]), {partidas: topoMomento[1]}),
        ultimas: partidas.slice(0, 20).map(function(partida) {
            const jogador = jogadorDoPerfil(partida);
            const heroi = infoHeroi(jogador ? jogador.hero_id : 0);
            const lado = jogador ? ladoDoJogador(jogador) : 'iluminados';
            return {id: heroi.id, nome: heroi.nome, icone: heroi.icone, data: partida.start_time, lobby: partida.lobby_type, lado: lado, resultado: resultadoDaPartida(detalhes.get(partida.match_id), lado)};
        }),
        herois: topHerois.map(function(item) {
            const heroi = infoHeroi(item[0]);
            const detalhe = detalhesHerois.get(item[0]) || {ultimaVez: 0, horas: [], dias: [], iluminados: 0, temidos: 0, companheiros: new Map()};
            let horaPicoHeroi = 0;
            detalhe.horas.forEach(function(quantidade, hora) {
                if (quantidade > (detalhe.horas[horaPicoHeroi] || 0)) horaPicoHeroi = hora;
            });
            let diaPicoHeroi = 0;
            detalhe.dias.forEach(function(quantidade, dia) {
                if (quantidade > (detalhe.dias[diaPicoHeroi] || 0)) diaPicoHeroi = dia;
            });
            const junto = maiores(detalhe.companheiros, 1)[0];
            const pessoaJunta = junto ? perfis.get(junto[0]) : null;
            return {
                id: heroi.id,
                nome: heroi.nome,
                icone: heroi.icone,
                partidas: item[1],
                percentual: Math.round(item[1] / total * 1000) / 10,
                ultimaVez: detalhe.ultimaVez,
                horarioPico: horaPicoHeroi,
                diaPico: NOMES_DIAS[diaPicoHeroi],
                maiorSequencia: maiorSequenciaPorHeroi.get(item[0]) || 1,
                lado: detalhe.iluminados >= detalhe.temidos ? 'Iluminados · ' + detalhe.iluminados : 'Temidos · ' + detalhe.temidos,
                maisJogaJunto: junto ? {nome: pessoaJunta && pessoaJunta.personaname ? pessoaJunta.personaname : String(junto[0]), partidas: junto[1]} : null,
                doMomento: topoMomento[0] === item[0]
            };
        }),
        companheiros: topCompanheiros.map(function(item) {
            const pessoa = infoPessoa(item[0], item[1], heroisDosCompanheiros.get(item[0]));
            const favorito = maiores(heroisDosCompanheiros.get(item[0]) || new Map(), 1)[0];
            if (favorito) {
                const heroi = infoHeroi(favorito[0]);
                pessoa.heroiFavorito = {id: heroi.id, nome: heroi.nome, icone: heroi.icone, partidas: favorito[1]};
            }
            return pessoa;
        }),
        adversarios: topAdversarios.map(function(item) {
            return infoPessoa(item[0], item[1], heroisDosAdversarios.get(item[0]));
        })
    };
    const destinoPadrao = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'json', 'estatisticas.json');
    const destino = process.argv[2] ? resolve(process.argv[2]) : destinoPadrao;
    await mkdir(dirname(destino), {recursive: true});
    await writeFile(destino, JSON.stringify(dados, null, 2) + '\n', 'utf8');
    console.log('Dados gravados em ' + destino + ' com ' + total + ' partidas, ' + dados.companheiros.length + ' companheiros e ' + dados.adversarios.length + ' adversários.');
}

principal().catch(function(erro) {
    console.error(erro.message);
    process.exitCode = 1;
});
