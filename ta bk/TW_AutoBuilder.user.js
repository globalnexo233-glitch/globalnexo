// ==UserScript==
// @name         TW Auto-Builder
// @namespace    http://tampermonkey.net/
// @version      7.1
// @description  Gestor automático de construção
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/*
// @include      *://*.tribalwars.com.pt/*
// @updateURL    https://www.dropbox.com/scl/fi/2ra98c3bv7h14v6x9qazt/TW_AutoBuilder.user.js?rlkey=r85fq3956af018inneff0hazg&st=46m9z5cx&raw=1
// @downloadURL  https://www.dropbox.com/scl/fi/2ra98c3bv7h14v6x9qazt/TW_AutoBuilder.user.js?rlkey=r85fq3956af018inneff0hazg&st=46m9z5cx&raw=1
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // ========================================================================
    // LISTA DE PRIORIDADES DE CONSTRUÇÃO (Build Order: "LC Rush" + Recursos)
    // ========================================================================
    // O script vai ler de cima para baixo. Se um edifício já estiver no nível
    // desejado, ele passa para o próximo da lista.
    // Podes editar à vontade! Nomes: main, wood, stone, iron, farm, storage, 
    // barracks, smith, stable, wall, garage, market, hide, academy, snob.
    // CONFIGURAÇÕES GLOBAIS v4.0
    const AUTO_NEXT_VILLAGE = true; 
    const STORAGE_THRESHOLD = 95; // Só foca armazém se estiver quase a transbordar
    const POPULATION_THRESHOLD = 90; // Prioriza Fazenda se a população atingir esta % do limite

    // CONFIGURAÇÕES DE HUMANIZAÇÃO (Protocolo Biológico)
    const HORA_DORMIR = 1;  // Começa a dormir às 01:xx
    const HORA_ACORDAR = 7; // Acorda às 07:xx
    const CHANCE_MICRO_BREAK = 0.15; // 15% de chance de "ignorar" uma construção para parecer humano

    const buildOrder = [
        ['main',1],['wood',1],['stone',1],['iron',1],
        ['wood',2],['stone',2],['iron',2],
        ['main',2],['main',3],
        ['barracks',1],
        ['wood',3],['stone',3],['iron',3],
        ['storage',2],['farm',2],
        ['wood',4],['stone',4],['iron',4],
        ['wood',5],['stone',5],['iron',5],
        ['main',4],['main',5],
        ['barracks',2],['barracks',3],
        ['storage',3],['farm',3],
        ['wood',6],['stone',6],['iron',6],
        ['wall',1],
        ['hide',1],['hide',2],['hide',3],['hide',4],['hide',5],
        ['main',6],['main',7],
        ['barracks',4],['barracks',5],
        ['smith',1],
        ['wood',7],['stone',7],['iron',7],
        ['wood',8],['stone',8],['iron',8],
        ['wood',9],['stone',9],['iron',9],
        ['wood',10],['stone',10],['iron',10],
        ['storage',4],['storage',5],
        ['farm',4],['farm',5],
        ['main',8],['main',9],['main',10],
        ['smith',2],['smith',3],['smith',4],['smith',5],
        ['stable',1],
        ['market',1],
        ['statue',1],
        ['wood',11],['stone',11],['iron',11],
        ['wood',12],['stone',12],['iron',12],
        ['wood',13],['stone',13],['iron',13],
        ['wood',14],['stone',14],['iron',14],
        ['wood',15],['stone',15],['iron',15],
        ['farm',6],['farm',7],['farm',8],['farm',9],['farm',10],
        ['storage',6],['storage',7],['storage',8],['storage',9],['storage',10],
        ['stable',2],['stable',3],['stable',4],['stable',5],
        ['main',11],['main',12],['main',13],['main',14],['main',15],
        ['barracks',6],['barracks',7],['barracks',8],['barracks',9],['barracks',10],
        ['wall',2],['wall',3],['wall',4],['wall',5],['wall',6],['wall',7],['wall',8],['wall',9],['wall',10],
        ['wood',16],['stone',16],['iron',16],
        ['wood',17],['stone',17],['iron',17],
        ['wood',18],['stone',18],['iron',18],
        ['wood',19],['stone',19],['iron',19],
        ['wood',20],['stone',20],['iron',20],
        ['farm',11],['farm',12],['farm',13],['farm',14],['farm',15],
        ['storage',11],['storage',12],['storage',13],['storage',14],['storage',15],
        ['main',16],['main',17],['main',18],['main',19],['main',20],
        ['smith',6],['smith',7],['smith',8],['smith',9],['smith',10],
        ['smith',11],['smith',12],['smith',13],['smith',14],['smith',15],
        ['market',2],['market',3],['market',4],['market',5],
        ['stable',6],['stable',7],['stable',8],['stable',9],['stable',10],
        ['garage',1],
        ['smith',16],['smith',17],['smith',18],['smith',19],['smith',20],
        ['academy',1],
        ['wood',21],['stone',21],['iron',21],
        ['wood',22],['stone',22],['iron',22],
        ['wood',23],['stone',23],['iron',23],
        ['wood',24],['stone',24],['iron',24],
        ['wood',25],['stone',25],['iron',25],
        ['farm',16],['farm',17],['farm',18],['farm',19],['farm',20],
        ['storage',16],['storage',17],['storage',18],['storage',19],['storage',20],
        ['barracks',11],['barracks',12],['barracks',13],['barracks',14],['barracks',15],
        ['barracks',16],['barracks',17],['barracks',18],['barracks',19],['barracks',20],
        ['stable',11],['stable',12],['stable',13],['stable',14],['stable',15],
        ['wall',11],['wall',12],['wall',13],['wall',14],['wall',15],
        ['market',6],['market',7],['market',8],['market',9],['market',10],
        ['market',11],['market',12],['market',13],['market',14],['market',15],
        ['garage',2],['garage',3],['garage',4],['garage',5],
        ['wood',26],['stone',26],['iron',26],
        ['wood',27],['stone',27],['iron',27],
        ['wood',28],['stone',28],['iron',28],
        ['wood',29],['stone',29],['iron',29],
        ['wood',30],['stone',30],['iron',30],
        ['storage',21],['storage',22],['storage',23],['storage',24],['storage',25],
        ['storage',26],['storage',27],['storage',28],['storage',29],['storage',30],
        ['farm',21],['farm',22],['farm',23],['farm',24],['farm',25],
        ['farm',26],['farm',27],['farm',28],['farm',29],['farm',30],
        ['barracks',21],['barracks',22],['barracks',23],['barracks',24],['barracks',25],
        ['stable',16],['stable',17],['stable',18],['stable',19],['stable',20],
        ['garage',6],['garage',7],['garage',8],['garage',9],['garage',10],
        ['market',16],['market',17],['market',18],['market',19],['market',20],
        ['wall',16],['wall',17],['wall',18],['wall',19],['wall',20]
    ];

    const LOG_PREFIX = '[Auto-Builder v7.1]';

    const nomesPt = {
        'main':'Edifício Principal','wood':'Bosque','stone':'Poço de Argila','iron':'Mina de Ferro',
        'farm':'Fazenda','storage':'Armazém','barracks':'Quartel','smith':'Ferreiro',
        'stable':'Estábulo','wall':'Muralha','market':'Mercado','academy':'Academia',
        'statue':'Estátua','hide':'Esconderijo','garage':'Oficina'
    };

    const REQUISITOS_TW = {
        'barracks': { 'main': 3 },
        'smith': { 'main': 5, 'barracks': 1 },
        'market': { 'main': 3, 'storage': 2 },
        'stable': { 'main': 10, 'barracks': 5, 'smith': 5 },
        'garage': { 'main': 10, 'smith': 10 },
        'academy': { 'main': 20, 'smith': 20, 'market': 10 },
        'wall': { 'barracks': 1 },
        'snob': { 'academy': 1 }
    };

    // (humanizar movido para depois da verificação de sono)

    // ========================================================================
    // ========================================================================
    // ESTADO E PAINEL VISUAL
    // (definidos ANTES da verificação de sono para que o painel apareça sempre)
    // ========================================================================
    let _intervalId = null;
    let estadoAtual = {
        status: 'A inicializar...', timer: '--', proximo: 'A calcular...',
        populacao: null, armazem: null, aldeia: null, minimizado: false
    };

    function atualizarPainel() {
        let p = document.getElementById('twBuilderPanel');
        if (!p) {
            p = document.createElement('div');
            p.id = 'twBuilderPanel';
            Object.assign(p.style, {
                position:'fixed', bottom:'70px', right:'20px',
                backgroundColor:'rgba(15,20,30,0.93)', color:'#fff',
                fontSize:'14px', fontFamily:'Arial,sans-serif',
                border:'2px solid #3a4a5a', borderRadius:'8px',
                zIndex:'99999', boxShadow:'0 4px 15px rgba(0,0,0,0.6)',
                minWidth:'260px'
            });
            document.body && document.body.appendChild(p);
        }
        let popHtml = '', popCritica = false;
        if (estadoAtual.populacao) {
            const { atual, max } = estadoAtual.populacao;
            const pct = Math.min(100, Math.round((atual / max) * 100));
            popCritica = pct >= POPULATION_THRESHOLD;
            const cor = pct >= POPULATION_THRESHOLD ? '#ff6644' : pct >= 70 ? '#ffbb44' : '#88ee88';
            popHtml = `<div style="margin-top:6px;border-top:1px solid #444;padding-top:6px;"><strong>👥 Pop:</strong> <span style="color:${cor};">${atual}/${max} (${pct}%)</span><div style="background:#333;border-radius:4px;height:6px;margin-top:3px;"><div style="background:${cor};width:${pct}%;height:6px;border-radius:4px;"></div></div></div>`;
        }
        let armHtml = '';
        if (estadoAtual.armazem) {
            const pctA = Math.round(estadoAtual.armazem.pct);
            const cor = pctA >= STORAGE_THRESHOLD ? '#ff6644' : pctA >= 70 ? '#ffbb44' : '#88ee88';
            armHtml = `<div style="margin-top:4px;"><strong>📦 Arm:</strong> <span style="color:${cor};">${pctA}%</span><div style="background:#333;border-radius:4px;height:6px;margin-top:3px;"><div style="background:${cor};width:${pctA}%;height:6px;border-radius:4px;"></div></div></div>`;
        }
        p.style.borderColor = popCritica ? '#ff6644' : '#3a4a5a';
        const aldeiaHtml = estadoAtual.aldeia ? `<div style="font-size:11px;color:#999;margin-bottom:4px;">🏠 ${estadoAtual.aldeia}</div>` : '';
        if (estadoAtual.minimizado) {
            p.style.padding = '8px 14px';
            p.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;"><span style="color:#ffcc00;font-weight:bold;">🤖 Auto-Builder v7.1</span><button id="twBtnToggle" style="background:none;border:none;color:#aaa;cursor:pointer;padding:0 0 0 12px;font-size:13px;">▲</button></div>`;
        } else {
            p.style.padding = '12px 18px';
            p.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;border-bottom:1px solid #555;padding-bottom:5px;"><span style="font-weight:bold;font-size:16px;color:#ffcc00;">🤖 Auto-Builder v7.1</span><button id="twBtnToggle" style="background:none;border:none;color:#aaa;cursor:pointer;font-size:16px;">▼</button></div>${aldeiaHtml}<div style="margin-bottom:5px;"><strong>Status:</strong> <span style="color:#aaddff;">${estadoAtual.status}</span></div><div style="margin-bottom:5px;"><strong>Ação em:</strong> <span style="color:#ff7777;font-weight:bold;">${estadoAtual.timer}</span></div><div style="margin-bottom:5px;"><strong>Próximo:</strong> <span style="color:#aaffaa;">${estadoAtual.proximo}</span></div>${popHtml}${armHtml}`;
        }
        const btn = document.getElementById('twBtnToggle');
        if (btn) btn.onclick = () => { estadoAtual.minimizado = !estadoAtual.minimizado; atualizarPainel(); };
    }

    function setStatus(s)       { estadoAtual.status    = s;               atualizarPainel(); }
    function setTimerText(t)    { estadoAtual.timer     = t;               atualizarPainel(); }
    function setProximo(pr)     { estadoAtual.proximo   = pr;              atualizarPainel(); }
    function setPopulacao(a, m) { estadoAtual.populacao = {atual:a,max:m}; atualizarPainel(); }
    function setArmazem(pct)    { estadoAtual.armazem   = {pct};           atualizarPainel(); }
    function setAldeia(nome)    { estadoAtual.aldeia    = nome;            atualizarPainel(); }

    function registarHistorico(msg) {
        try {
            const key = 'twAutoBuilder_hist';
            let h = JSON.parse(localStorage.getItem(key) || '[]');
            const d = new Date();
            const ts = `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
            h.unshift(`[${ts}] ${msg}`);
            if (h.length > 20) h = h.slice(0, 20);
            localStorage.setItem(key, JSON.stringify(h));
        } catch(e) {}
    }

    // Painel visível imediatamente (mesmo em modo sono)
    atualizarPainel();

    // ========================================================================
    // VERIFICAÇÃO DE PROTOCOLO BIOLÓGICO (Modo Dormir + Insónia)
    // ========================================================================
    const agora = new Date();
    const hora = agora.getHours();
    const min  = agora.getMinutes();
    const seed = agora.getDate();
    const minAcordar      = 30 + (seed % 60);
    const duracaoAcordado = 20 + (seed % 15);

    let estaDormindo = (hora >= HORA_DORMIR && hora < HORA_ACORDAR);
    if (estaDormindo && hora >= 2 && hora <= 4) {
        if (min >= minAcordar && min <= (minAcordar + duracaoAcordado)) {
            estaDormindo = false;
            console.log(`${LOG_PREFIX} 🌙 Insónia: acordei a meio da noite.`);
        }
    }

    if (estaDormindo) {
        setStatus('💤 A dormir... (Protocolo Biológico)');
        setProximo('Nenhum (A dormir)');
        console.log(`${LOG_PREFIX} 💤 A dormir. Próximo reload em ~30 min.`);
        agendarRefresh(1800);
        return;
    }

    // ========================================================================
    // HUMANIZAÇÃO — só inicia quando acordado
    // ========================================================================
    function humanizar() {
        if (Math.random() > 0.7) {
            window.scrollBy({ top: Math.floor(Math.random() * 300) - 150, behavior: 'smooth' });
        }
        if (Math.random() > 0.9) {
            const x = Math.floor(Math.random() * 100) + 10;
            const y = Math.floor(Math.random() * 100) + 100;
            const el = document.elementFromPoint(x, y);
            if (el && (el.tagName === 'BODY' || el.tagName === 'DIV')) el.click();
        }
    }
    setInterval(humanizar, 7000 + Math.random() * 5000);

    // Atraso inicial (2-5 s) simulando leitura humana
    setTimeout(iniciarGestor, 2000 + Math.random() * 3000);


    function iniciarGestor() {
        // ==========================================
        // Conclusão Grátis (< 3 minutos)
        // ==========================================
        let botaoGratis = document.querySelector('.btn-instant-free');
        if (botaoGratis && botaoGratis.offsetParent !== null) {
            if (botaoGratis.classList.contains('btn-disabled') || botaoGratis.disabled) {
                setStatus('Botão grátis a preparar...');
                agendarRefresh(3);
                return;
            }
            console.log(`${LOG_PREFIX} Botão grátis encontrado! A clicar...`);
            setStatus('A concluir edifício grátis...');

            
            // Evitar que um alerta nativo do browser prenda o script
            window.confirm = function() { return true; };

            setTimeout(() => {
                botaoGratis.click();
                
                // O TW muitas vezes abre um popup do jogo a pedir confirmação ("Tens a certeza?")
                // Procuramos e clicamos nesse botão de confirmação 1 segundo depois
                setTimeout(() => {
                    let btnConfirmarPopup = document.querySelector('.btn-confirm-yes') || document.querySelector('.confirmation-buttons .btn');
                    if (btnConfirmarPopup) {
                        console.log("[Auto-Builder] Popup de confirmação detetado! A confirmar...");
                        btnConfirmarPopup.click();
                    }
                }, 1000);

                // Reload global depois de tudo processar
                setTimeout(() => {
                    setStatus("A recarregar página...");
                    window.location.reload();
                }, 3500 + Math.random() * 3500);
            }, 500 + Math.random() * 1000); 
            
            return; 
        }

        if (typeof game_data === 'undefined') {
            setStatus('Erro: Dados do jogo não encontrados.');
            return;
        }
        // Mostrar nome da aldeia no painel
        setAldeia(game_data.village.name || '');

        // ===================================================================
        // LEITURA DA FILA DE CONSTRUÇÃO
        // Estratégia: Procurar APENAS dentro do container da fila (build_queue).
        // Nunca procurar na tabela principal para evitar contar botões de build.
        // ===================================================================
        const edificiosAtuais = game_data.village.buildings;
        let niveisNaFila = {};
        let itensNaFila = 0;

        // O TW coloca a fila de construção num elemento com id especifico.
        // Dentro desse container, cada item tem um botão de cancelar com data-building.
        let containerFila = document.getElementById('buildqueue') || 
                            document.getElementById('build_queue') ||
                            document.querySelector('#buildings_queue') ||
                            document.querySelector('.build-queue-wrapper') ||
                            document.querySelector('[id*="queue"]') ||
                            document.querySelector('[class*="queue"]');

        if (containerFila) {
            // Método A: Ler via atributo data-building nos botões de cancelar
            let botoesCancel = containerFila.querySelectorAll('[data-building]');
            botoesCancel.forEach(el => {
                let nome = el.getAttribute('data-building');
                if (nome && nome in nomesPt) {
                    niveisNaFila[nome] = (niveisNaFila[nome] || 0) + 1;
                    itensNaFila++;
                }
            });

            // Método B: Fallback via imagens dentro do container da fila
            if (itensNaFila === 0) {
                containerFila.querySelectorAll('img').forEach(img => {
                    // Regex mais estrita: só letras no nome (sem números) para evitar falsos positivos
                    let match = img.src.match(/\/buildings\/([a-z_]+)\.png/i);
                    if (match && match[1] && match[1] in nomesPt) {
                        niveisNaFila[match[1]] = (niveisNaFila[match[1]] || 0) + 1;
                        itensNaFila++;
                    }
                });
            }

            // Método C: Fallback via texto
            if (itensNaFila === 0) {
                // Contar linhas de dados (tr sem th) como aproximação
                let linhasDados = containerFila.querySelectorAll('tr:not(:has(th))');
                linhasDados.forEach(linha => {
                    if (linha.textContent.trim().length > 10) {
                        itensNaFila++;
                    }
                });
            }
        }

        console.log(`${LOG_PREFIX} Fila: ${itensNaFila} itens.`, JSON.stringify(niveisNaFila));

        let edificioAConstruir = null;
        let alvoNivel = null;

        // ===================================================================
        // GESTÃO DE ARMAZÉM (Storage Protection)
        // ===================================================================
        const maxStorage   = parseInt(game_data.village.storage_max, 10);
        const currentWood  = (parseInt(game_data.village.wood,  10) / maxStorage) * 100;
        const currentStone = (parseInt(game_data.village.stone, 10) / maxStorage) * 100;
        const currentIron  = (parseInt(game_data.village.iron,  10) / maxStorage) * 100;
        const maxPctStorage = Math.max(currentWood, currentStone, currentIron);
        const popAtualGlobal  = parseInt(game_data.village.pop,     10) || 0;
        const popMaximaGlobal = parseInt(game_data.village.pop_max, 10) || 1;

        setArmazem(maxPctStorage);
        setPopulacao(popAtualGlobal, popMaximaGlobal);

        // ===================================================================
        // NOVA LÓGICA V6.0: Injeção de Requisitos e Previsão de Custos
        // ===================================================================
        
        function getAlvoComRequisitos(alvo) {
            let reqs = REQUISITOS_TW[alvo];
            if (reqs) {
                for (let [reqNome, reqNivel] of Object.entries(reqs)) {
                    let nAtual = parseInt(edificiosAtuais[reqNome] || 0, 10);
                    let nFila = niveisNaFila[reqNome] || 0;
                    if ((nAtual + nFila) < reqNivel) {
                        return getAlvoComRequisitos(reqNome); // Resolve recursivamente
                    }
                }
            }
            return alvo;
        }

        // 1. Detetar se estamos na janela de Obras Noturnas (1.5 horas antes de dormir)
        let janelaNoturna = false;
        let horaAtualDecimal = new Date().getHours() + (new Date().getMinutes() / 60);
        let horaDormirDecimal = HORA_DORMIR;
        if (horaDormirDecimal <= horaAtualDecimal) horaDormirDecimal += 24; // Lida com a meia-noite
        let horasAteDormir = horaDormirDecimal - horaAtualDecimal;
        
        if (horasAteDormir > 0 && horasAteDormir <= 1.5) {
            janelaNoturna = true;
        }

        // 2. Encontrar Candidatos Válidos
        let candidatos = [];
        for (let [nome, alvo] of buildOrder) {
            let nivelAtual = parseInt(edificiosAtuais[nome] || 0, 10);
            let naFila = niveisNaFila[nome] || 0;
            if ((nivelAtual + naFila) < alvo) {
                let alvoReal = getAlvoComRequisitos(nome);
                
                // === NOVIDADE V7.0: OTIMIZAÇÃO DO EDIFÍCIO PRINCIPAL ===
                if (alvoReal !== 'main') {
                    let nMain = parseInt(edificiosAtuais['main'] || 0, 10) + (niveisNaFila['main'] || 0);
                    if (alvo >= 15 && nMain < 15) {
                        alvoReal = 'main';
                        console.log(`${LOG_PREFIX} Otimização de Tempo: Obra pesada (Nível ${alvo}). Forçar Ed. Principal para 15.`);
                    } else if (alvo >= 20 && nMain < 20) {
                        alvoReal = 'main';
                        console.log(`${LOG_PREFIX} Otimização de Tempo: Obra pesada (Nível ${alvo}). Forçar Ed. Principal para 20.`);
                    }
                }

                let nRealAtual = parseInt(edificiosAtuais[alvoReal] || 0, 10);
                let nRealFila = niveisNaFila[alvoReal] || 0;
                let nRealAlvo = nRealAtual + nRealFila + 1;

                candidatos.push({ nome: alvoReal, alvo: nRealAlvo, original: nome });
                
                // Juntar até 3 candidatos para Otimização Noturna ou Equilíbrio de Silo
                if (candidatos.length >= 3) break;
            }
        }

        // NOVIDADE V7.0: CÁLCULO DE ASSIMETRIA DO ARMAZÉM
        let minPctStorage = Math.min(currentWood, currentStone, currentIron);
        let assimetria = maxPctStorage - minPctStorage;
        let modoEquilibrio = (assimetria > 40 && maxPctStorage > 50);

        if (candidatos.length > 0) {
            let extrairCusto = (row, seletor) => {
                let el = row.querySelector(seletor);
                if (!el && seletor === '.cost_pop') {
                    // Fallback para apanhar pop nalguns temas antigos
                    let iconPop = row.querySelector('[src*="pop.png"]');
                    if (iconPop && iconPop.nextElementSibling) return parseInt(iconPop.nextElementSibling.textContent.replace(/\D/g, ''), 10) || 0;
                }
                return el ? parseInt(el.textContent.replace(/\D/g, ''), 10) : 0;
            };

            // 3. Otimização da Fila Noturna ou Equilíbrio de Silo
            if (janelaNoturna && candidatos.length > 1) {
                let melhorCandidato = candidatos[0];
                let maiorTempo = -1;
                candidatos.forEach(c => {
                    let row = document.getElementById('main_buildrow_' + c.nome);
                    if (row) {
                        let tEl = row.querySelector('.build_time');
                        if (tEl) {
                            let m = tEl.textContent.trim().match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})$/);
                            if (m) {
                                let t = (m[1]?parseInt(m[1],10):0)*3600 + parseInt(m[2],10)*60 + parseInt(m[3],10);
                                if (t > maiorTempo) {
                                    maiorTempo = t;
                                    melhorCandidato = c;
                                }
                            }
                        }
                    }
                });
                edificioAConstruir = melhorCandidato.nome;
                alvoNivel = melhorCandidato.alvo;
                if (melhorCandidato.nome !== candidatos[0].nome) {
                    console.log(`${LOG_PREFIX} Obras Noturnas: Escolhido ${edificioAConstruir} pelo maior tempo de construção.`);
                }
            } else if (modoEquilibrio && candidatos.length > 1) {
                // NOVIDADE V7.0: EQUILÍBRIO DE SILO
                let melhorCandidato = candidatos[0];
                let maiorScore = -Infinity;
                candidatos.forEach(c => {
                    let row = document.getElementById('main_buildrow_' + c.nome);
                    if (row) {
                        let cW = extrairCusto(row, '.cost_wood');
                        let cS = extrairCusto(row, '.cost_stone');
                        let cI = extrairCusto(row, '.cost_iron');
                        let score = (cW * currentWood) + (cS * currentStone) + (cI * currentIron);
                        if (score > maiorScore) {
                            maiorScore = score;
                            melhorCandidato = c;
                        }
                    }
                });
                edificioAConstruir = melhorCandidato.nome;
                alvoNivel = melhorCandidato.alvo;
                if (melhorCandidato.nome !== candidatos[0].nome) {
                    console.log(`${LOG_PREFIX} Silo Protection: Escolhido ${edificioAConstruir} para equilibrar recursos (Diferença ${assimetria.toFixed(0)}%).`);
                }
            } else {
                edificioAConstruir = candidatos[0].nome;
                alvoNivel = candidatos[0].alvo;
            }

            // 4. Previsão de Custo e População Futura
            let row = document.getElementById('main_buildrow_' + edificioAConstruir);
            if (row) {
                let costWood = extrairCusto(row, '.cost_wood');
                let costStone = extrairCusto(row, '.cost_stone');
                let costIron = extrairCusto(row, '.cost_iron');
                let costPop = extrairCusto(row, '.cost_pop');
                let maxCustoRes = Math.max(costWood, costStone, costIron);
                
                let popEstimadaFila = itensNaFila * 5; 
                let popNecessaria = popAtualGlobal + popEstimadaFila + costPop;
                
                if (maxCustoRes > maxStorage && maxStorage > 0) {
                    let nArmazem = parseInt(edificiosAtuais['storage'] || 0, 10);
                    let nFilaArmazem = niveisNaFila['storage'] || 0;
                    if (nArmazem < 30) {
                        console.log(`${LOG_PREFIX} Previsão: Custo (${maxCustoRes}) excede Armazém. Injetando Armazém!`);
                        edificioAConstruir = 'storage';
                        alvoNivel = nArmazem + nFilaArmazem + 1;
                    }
                } else if (popNecessaria > popMaximaGlobal && popMaximaGlobal > 1) {
                    let nFazenda = parseInt(edificiosAtuais['farm'] || 0, 10);
                    let nFilaFazenda = niveisNaFila['farm'] || 0;
                    if (nFazenda < 30) {
                        console.log(`${LOG_PREFIX} Previsão PopFutura: ${popNecessaria}/${popMaximaGlobal}. Injetando Fazenda!`);
                        edificioAConstruir = 'farm';
                        alvoNivel = nFazenda + nFilaFazenda + 1;
                    }
                }
            }
        }

        // ===================================================================
        // Barreiras de Segurança Originais (Thresholds)
        // ===================================================================
        // Prioridade Absoluta ao Armazém se estiver quase a transbordar (> THRESHOLD)
        if (maxPctStorage > STORAGE_THRESHOLD) {
            let nivelArmazem  = parseInt(edificiosAtuais['storage'] || 0, 10);
            let naFilaArmazem = parseInt(niveisNaFila['storage']    || 0, 10);
            if (naFilaArmazem === 0 && nivelArmazem < 30) {
                console.log(`${LOG_PREFIX} Armazém em ${maxPctStorage.toFixed(0)}%. Priorizando Armazém!`);
                edificioAConstruir = 'storage';
                alvoNivel = nivelArmazem + 1;
            }
        }

        // Prioridade à Fazenda se estiver muito cheia (> THRESHOLD)
        const percentPop = (popAtualGlobal / popMaximaGlobal) * 100;
        if (percentPop >= POPULATION_THRESHOLD) {
            let nivelFazenda  = parseInt(edificiosAtuais['farm'] || 0, 10);
            let naFilaFazenda = parseInt(niveisNaFila['farm']    || 0, 10);
            if (naFilaFazenda === 0 && nivelFazenda < 30) {
                console.log(`${LOG_PREFIX} ⚠️ Pop. ${popAtualGlobal}/${popMaximaGlobal} (${percentPop.toFixed(1)}%). Priorizando Fazenda!`);
                setStatus(`⚠️ Pop. alta (${percentPop.toFixed(0)}%) – Priorizando Fazenda!`);
                edificioAConstruir = 'farm';
                alvoNivel = nivelFazenda + 1;
            }
        }

        // Micro-break (15% de chance)
        if (edificioAConstruir && Math.random() < CHANCE_MICRO_BREAK) {
            setStatus('☕ Pausa rápida... (humanização)');
            agendarRefresh(300 + Math.random() * 600);
            return;
        }

        if (!edificioAConstruir) {
            setStatus('Todas as construções terminadas!');
            setProximo('Nenhum');
            return;
        }

        let nomeVisual = nomesPt[edificioAConstruir] || edificioAConstruir;
        let nivelA = parseInt(edificiosAtuais[edificioAConstruir] || 0, 10);
        let nivelF = niveisNaFila[edificioAConstruir] || 0;
        setProximo(`${nomeVisual} (Alvo: ${alvoNivel} | Atual: ${nivelA}+${nivelF})`);

        // Deteção inteligente de Conta Premium
        let temPremium = (game_data.features && game_data.features.Premium && game_data.features.Premium.active);
        let limiteFila = temPremium ? 5 : 2;

        if (itensNaFila >= limiteFila) {
            setStatus(`Fila cheia (${itensNaFila}/${limiteFila}). A aguardar...`);
            let s = lerMenorTimer();
            if (s < 60) s = 60;
            agendarRefresh(s + 15 + Math.random() * 30);
            return;
        }

        // ===================================================================
        // ENCONTRAR O BOTÃO DE BUILD NA TABELA PRINCIPAL
        // Procuramos especificamente o botão de upgrade ATIVO, não elementos da fila.
        // A tabela principal tem a class 'main-table' ou os botões têm href com 'action=build'
        // ===================================================================
        
        // Procurar botão de build: deve ter href com 'action=build' e data-building correto
        let botaoBuild = null;
        let todosBotoes = document.querySelectorAll(`a[data-building="${edificioAConstruir}"]`);
        todosBotoes.forEach(btn => {
            // O botão de build real tem href com 'action=build' ou está fora do container da fila
            let dentroFila = containerFila && containerFila.contains(btn);
            let temHrefBuild = btn.href && btn.href.includes('action=build');
            let eBotaoBuild = btn.classList.contains('btn-build') || btn.classList.contains('btn-build-inactive');
            
            if (!dentroFila && (temHrefBuild || eBotaoBuild)) {
                botaoBuild = btn; // Pega o primeiro que satisfaz as condições
            }
        });

        if (botaoBuild) {
            // Verificar se está inativo por falta de recursos
            let estaInativo = botaoBuild.classList.contains('inactive') || 
                              botaoBuild.classList.contains('btn-build-inactive') ||
                              botaoBuild.classList.contains('disabled') ||
                              botaoBuild.getAttribute('aria-disabled') === 'true' ||
                              botaoBuild.style.display === 'none';

            if (estaInativo) {
                // PASSO CRÍTICO: distinguir "fila cheia" de "falta de recursos".
                // Se houver 2 ou mais itens na fila, a fila está cheia (limite padrão sem CP).
                // Se houver 1 item e o botão estiver inativo, pode ser falta de recursos.
                
                let timersNaPagina = document.querySelectorAll('.timer, .countdown, [id*="timer"]');
                let temTimer = Array.from(timersNaPagina).some(t => /\d:\d{2}/.test(t.textContent.trim()));
                
                // Procurar por textos de erro comuns no botão ou perto dele
                let textoErro = (botaoBuild.title || botaoBuild.innerText || "").toLowerCase();
                let msgFilaCheia = textoErro.includes("cheia") || textoErro.includes("full");
                let msgRecursos = textoErro.includes("recursos") || textoErro.includes("resources") || textoErro.includes("disponíveis");

                // Decisão inteligente:
                let filaRealmenteCheia = (itensNaFila >= 2) || (temTimer && msgFilaCheia);
                let faltaRecursosReal = msgRecursos || (!filaRealmenteCheia && !temTimer);

                if (filaRealmenteCheia) {
                    setStatus(`Fila cheia (${itensNaFila} itens). A aguardar...`);
                    let s = lerMenorTimer();
                    const ESPERA_MINIMA = 2 * 60;
                    if (s < ESPERA_MINIMA) s = ESPERA_MINIMA;
                    agendarRefresh(s + 15 + Math.random() * 30);
                } else if (faltaRecursosReal) {
                    setStatus(`Sem recursos para ${nomeVisual}.`);
                    if (AUTO_NEXT_VILLAGE && game_data.player.villages > 1) {
                        setStatus(`Sem recursos. A saltar para a próxima aldeia...`);
                        setTimeout(() => document.querySelector('.arrowRight')?.click(), 3000);
                    } else {
                        agendarRefresh(20 * 60);
                    }
                } else {
                    // Requisitos não cumpridos (edifício dependente em falta)
                    setStatus(`Requisitos em falta para ${nomeVisual}.`);
                    agendarRefresh(10 * 60);
                }
            } else {
                setStatus(`A construir ${nomeVisual}...`);
                registarHistorico(`${nomeVisual} → nível ${alvoNivel}`);
                console.log(`${LOG_PREFIX} Construir ${nomeVisual} → nível ${alvoNivel}`);
                let tempoAteClicar = 1000 + Math.random() * 4000;

                setTimeout(() => {
                    if (botaoBuild.href && botaoBuild.href.includes('action=build')) {
                        window.location.href = botaoBuild.href; 
                    } else {
                        botaoBuild.click();
                        // Humanização: após clicar, não recarregar logo, esperar um pouco
                        setTimeout(() => {
                            if (AUTO_NEXT_VILLAGE && game_data.player.villages > 1 && itensNaFila >= 1) {
                                document.querySelector('.arrowRight')?.click();
                            } else {
                                location.reload();
                            }
                        }, 2000 + Math.random() * 3000); 
                    }
                }, tempoAteClicar);
            }
        } else {
            setStatus(`Tudo construído ou requisitos em falta.`);
            if (AUTO_NEXT_VILLAGE && game_data.player.villages > 1) {
                setTimeout(() => document.querySelector('.arrowRight')?.click(), 5000);
            }
        }
    }

    function lerMenorTimer() {
        let menor = Infinity;
        try {
            // Apenas os containers estritos da fila de construção (nunca o ecrã todo)
            const queueContainers = [
                document.getElementById('buildqueue'), document.getElementById('build_queue'),
                document.querySelector('#buildings_queue'), document.querySelector('.build-queue-wrapper')
            ].filter(Boolean);
            
            queueContainers.forEach(container => {
                // Apanha qualquer texto no formato HH:MM:SS ou MM:SS dentro do elemento da fila
                let matches = container.innerText.match(/\b(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\b/g);
                if (matches) {
                    matches.forEach(tempoTxt => {
                        let partes = tempoTxt.match(/(?:(\d{1,2}):)?(\d{1,2}):(\d{2})/);
                        if (partes) {
                            let total = (partes[1] ? parseInt(partes[1],10) : 0)*3600 + parseInt(partes[2],10)*60 + parseInt(partes[3],10);
                            // Se o total for maior que 10 segundos, é um candidato válido
                            if (total >= 10 && total < menor) menor = total;
                        }
                    });
                }
            });
            
        } catch(e) { console.log(`${LOG_PREFIX} Erro ao ler timer:`, e); }
        
        return menor === Infinity ? 5 * 60 : menor;
    }

    // Agenda refresh com variação aleatória e sem memory leak (clearInterval)
    function agendarRefresh(segundosBase) {
        if (_intervalId) { clearInterval(_intervalId); _intervalId = null; }
        let variacao = segundosBase * 0.3;
        let tempoRestante = Math.floor(segundosBase + (Math.random() * variacao * 2 - variacao));

        _intervalId = setInterval(() => {
            tempoRestante--;
            if (tempoRestante < 0) tempoRestante = 0;
            
            let min = Math.floor(tempoRestante / 60);
            let seg = tempoRestante % 60;
            setTimerText(`${min}m ${seg < 10 ? '0' : ''}${seg}s`);

            if (tempoRestante <= 0) {
                // HUMANIZAÇÃO: 10% de chance de ir ver o Mapa ou Relatórios antes do Principal
                let sorteio = Math.random();
                if (sorteio < 0.05) {
                    setStatus("A ir ver o Mapa (Humanização)...");
                    window.location.href = TribalWars.buildURL('map');
                } else if (sorteio < 0.08) {
                    setStatus("A ler relatórios (Humanização)...");
                    window.location.href = TribalWars.buildURL('report');
                } else if (sorteio < 0.11) {
                    setStatus("A ver a Estátua (Humanização)...");
                    window.location.href = TribalWars.buildURL('statue');
                } else if (sorteio < 0.14) {
                    setStatus("A ver Muralha (Humanização)...");
                    window.location.href = TribalWars.buildURL('wall');
                } else {
                    // SE ESTIVERMOS NO MAPA/OUTROS: Volta para o Edifício Principal
                    if (!window.location.href.includes("screen=main")) {
                        setStatus("A voltar ao trabalho...");
                        window.location.href = TribalWars.buildURL('main');
                    } else {
                        location.reload();
                    }
                }
            }
        }, 1000);
    }
})();
