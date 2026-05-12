// ==UserScript==
// @name         TW Auto-Builder
// @namespace    Violentmonkey Scripts
// @version      4.1 (Insomnia Edition)
// @description  Gestor
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/*
// @include      *://*.tribalwars.com.pt/*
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

    // ========================================================================
    // MÓDULO DE HUMANIZAÇÃO (v3.1)
    // ========================================================================
    function humanizar() {
        if (Math.random() > 0.7) {
            // Scroll aleatório
            let scrollAmount = Math.floor(Math.random() * 300) - 150;
            window.scrollBy({ top: scrollAmount, behavior: 'smooth' });
        }
        
        if (Math.random() > 0.9) {
            // Clique em área vazia (coordenadas seguras)
            let x = Math.floor(Math.random() * 100) + 10;
            let y = Math.floor(Math.random() * 100) + 100;
            let el = document.elementFromPoint(x, y);
            if (el && el.tagName === 'BODY' || el.tagName === 'DIV') {
                el.click();
                console.log("[Auto-Builder] Clique humano simulado.");
            }
        }
    }
    // Executa humanização a cada 5-10 segundos
    setInterval(humanizar, 7000 + Math.random() * 5000);

    // ========================================================================
    // LÓGICA DO SCRIPT (Não precisas de alterar daqui para baixo)
    // ========================================================================

    // ========================================================================
    // VERIFICAÇÃO DE PROTOCOLO BIOLÓGICO (Modo Dormir + Insónia)
    // ========================================================================
    const agora = new Date();
    const hora = agora.getHours();
    const min  = agora.getMinutes();
    
    // Definir janela de "Insónia" (Acordar a meio da noite)
    // Usamos o dia do mês para que o horário seja o mesmo se recarregar na mesma hora, 
    // mas mude de dia para dia.
    const seed = agora.getDate(); 
    const minAcordar = 30 + (seed % 60); // Acorda algures entre as XX:30 e XX:59
    const duracaoAcordado = 20 + (seed % 15); // Fica acordado 20-35 minutos

    let estaDormindo = false;
    if (hora >= HORA_DORMIR && hora < HORA_ACORDAR) {
        estaDormindo = true;
        
        // EXCEÇÃO: Insónia entre as 02:30 e as 04:30
        if (hora >= 2 && hora <= 4) {
            if (min >= minAcordar && min <= (minAcordar + duracaoAcordado)) {
                estaDormindo = false; // Acordou!
                setStatus("🌙 Insónia...", "Acordei a meio da noite para trabalhar.");
            }
        }
    }

    if (estaDormindo) {
        setStatus("💤 A dormir...", "Protocolo Biológico: Noite.");
        agendarRefresh(1800); // Verifica a cada 30 min
        return;
    }

    // Se não estivermos no Edifício Principal...

    let estadoAtual = {
        status: "A ler a aldeia...",
        timer: "--",
        proximo: "A calcular..."
    };

    function atualizarPainel() {
        let painelVisual = document.getElementById('twBuilderPanel');
        if (!painelVisual) {
            painelVisual = document.createElement('div');
            painelVisual.id = 'twBuilderPanel';
            painelVisual.style.position = 'fixed';
            painelVisual.style.bottom = '70px';
            painelVisual.style.right = '20px';
            painelVisual.style.padding = '12px 18px';
            painelVisual.style.backgroundColor = 'rgba(15, 20, 30, 0.9)';
            painelVisual.style.color = '#fff';
            painelVisual.style.fontSize = '14px';
            painelVisual.style.fontFamily = 'Arial, sans-serif';
            painelVisual.style.border = '2px solid #3a4a5a';
            painelVisual.style.borderRadius = '8px';
            painelVisual.style.zIndex = '99999';
            painelVisual.style.pointerEvents = 'none';
            painelVisual.style.boxShadow = '0 4px 15px rgba(0,0,0,0.6)';
            painelVisual.style.minWidth = '250px';
            document.body.appendChild(painelVisual);
        }
        
        painelVisual.innerHTML = `
            <div style="font-weight: bold; font-size: 16px; margin-bottom: 8px; color: #ffcc00; border-bottom: 1px solid #555; padding-bottom: 5px;">🤖 Auto-Builder</div>
            <div style="margin-bottom: 5px;"><strong>Status:</strong> <span style="color: #aaddff;">${estadoAtual.status}</span></div>
            <div style="margin-bottom: 5px;"><strong>Ação em:</strong> <span style="color: #ff7777; font-weight: bold;">${estadoAtual.timer}</span></div>
            <div><strong>Próximo:</strong> <span style="color: #aaffaa;">${estadoAtual.proximo}</span></div>
        `;
    }

    function setStatus(status) {
        estadoAtual.status = status;
        atualizarPainel();
    }

    function setTimerText(texto) {
        estadoAtual.timer = texto;
        atualizarPainel();
    }

    function setProximo(proximo) {
        estadoAtual.proximo = proximo;
        atualizarPainel();
    }

    // Mostrar imediatamente que o script está vivo
    atualizarPainel();

    // Atraso inicial ao carregar a página (entre 2 e 5 segundos) simulando leitura humana
    setTimeout(iniciarGestor, 2000 + Math.random() * 3000);

    function iniciarGestor() {
        // ==========================================
        // Proteção de Sono (Sleep Mode)
        // ==========================================
        let horaAtual = new Date().getHours();
        if (horaAtual >= 2 && horaAtual < 6) {
            console.log("[Auto-Builder] Zzz... Em modo de sono (02:00 às 06:00). A descansar para evitar deteções...");
            setStatus("Zzz... Em modo de sono");
            setProximo("Nenhum (A dormir)");

            let horasFaltam = 6 - horaAtual;
            let segundosParaAcordar = (horasFaltam * 3600) + (Math.random() * 30 * 60); // Acorda entre as 06:00 e 06:30
            agendarRefresh(segundosParaAcordar);
            return;
        }

        // ==========================================
        // Conclusão Grátis (< 3 minutos)
        // ==========================================
        let botaoGratis = document.querySelector('.btn-instant-free');
        if (botaoGratis && botaoGratis.offsetParent !== null) {
            // Se o botão estiver visível mas ainda bloqueado (faltam 1-2 segundos)
            if (botaoGratis.classList.contains('btn-disabled') || botaoGratis.disabled) {
                setStatus("Botão grátis a preparar...", "A aguardar ativação.");
                agendarRefresh(3);
                return;
            }

            console.log("[Auto-Builder] Botão de conclusão grátis encontrado! A clicar...");
            setStatus("A concluir edifício grátis...");
            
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
            setStatus("Erro: Dados do jogo não encontrados.");
            return;
        }

        const nomesPt = {
            'main': 'Edifício Principal', 'wood': 'Bosque', 'stone': 'Poço de Argila', 'iron': 'Mina de Ferro',
            'farm': 'Fazenda', 'storage': 'Armazém', 'barracks': 'Quartel', 'smith': 'Ferreiro',
            'stable': 'Estábulo', 'wall': 'Muralha', 'market': 'Mercado', 'academy': 'Academia',
            'statue': 'Estátua', 'hide': 'Esconderijo', 'garage': 'Oficina'
        };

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

        // Se não encontrou nenhum container, assume fila vazia (0 itens)
        console.log(`[Auto-Builder v1.9] Fila: ${itensNaFila} itens. Por edifício:`, JSON.stringify(niveisNaFila));
        console.log(`[Auto-Builder v1.9] Niveis atuais:`, JSON.stringify(edificiosAtuais));

        let edificioAConstruir = null;
        let alvoNivel = null;

        // ===================================================================
        // GESTÃO DE ARMAZÉM (Storage Protection)
        // Se os recursos estiverem a 90%, prioriza Armazém
        // ===================================================================
        const maxStorage = parseInt(game_data.village.storage_max);
        const currentWood = (parseInt(game_data.village.wood) / maxStorage) * 100;
        const currentStone = (parseInt(game_data.village.stone) / maxStorage) * 100;
        const currentIron = (parseInt(game_data.village.iron) / maxStorage) * 100;

        if (currentWood > STORAGE_THRESHOLD || currentStone > STORAGE_THRESHOLD || currentIron > STORAGE_THRESHOLD) {
            let nivelArmazem = parseInt(edificiosAtuais['storage'] || 0);
            let naFilaArmazem = parseInt(niveisNaFila['storage'] || 0);
            if (naFilaArmazem === 0 && nivelArmazem < 30) {
                console.log(`[Auto-Builder v3.0] ALERTA: Armazém cheio (${STORAGE_THRESHOLD}%). Priorizando Armazém!`);
                edificioAConstruir = 'storage';
                alvoNivel = nivelArmazem + 1;
            }
        }

        // Se ainda não decidiu o que construir (se não for prioridade de armazém)...
        if (!edificioAConstruir) {
            for (let item of buildOrder) {
                let [nome, alvo] = item;
                let nivelAtual = parseInt(edificiosAtuais[nome] || 0);
                let naFila = niveisNaFila[nome] || 0;

                if ((nivelAtual + naFila) < alvo) {
                    edificioAConstruir = nome;
                    alvoNivel = alvo;
                    break;
                }
            }
        }

        // ===================================================================
        // MICRO-BREAK (Humanização)
        // 15% de chance de o script "ver" que pode construir e decidir não o fazer agora
        // ===================================================================
        if (Math.random() < CHANCE_MICRO_BREAK) {
            setStatus("☕ Pausa rápida...", "A simular distração humana.");
            agendarRefresh(300 + Math.random() * 600);
            return;
        }

        // Se ainda não decidiu o que construir...

        if (!edificioAConstruir) {
            setStatus("Todas as construções terminadas!");
            setProximo("Nenhum");
            return; // Termina a execução
        }

        let nomeVisual = nomesPt[edificioAConstruir] || edificioAConstruir;
        let nivelA = parseInt(edificiosAtuais[edificioAConstruir] || 0);
        let nivelF = niveisNaFila[edificioAConstruir] || 0;
        setProximo(`${nomeVisual} (Alvo: ${alvoNivel} | Atual: ${nivelA}+${nivelF})`);

        // Deteção inteligente de Conta Premium
        let temPremium = (game_data.features && game_data.features.Premium && game_data.features.Premium.active);
        let limiteFila = temPremium ? 5 : 2;

        if (itensNaFila >= limiteFila) {
            setStatus(`Fila cheia (${limiteFila}/${limiteFila}). A aguardar...`);
            
            let segundosParaTerminar = 60; // 1 minuto por defeito se não encontrar o timer
            try {
                // Procurar a classe .timer globalmente, pois o edifício ativo pode estar fora da tabela da fila
                let timerElements = document.querySelectorAll(".timer");
                let timerEncontrado = null;
                
                // Procurar um timer que esteja no conteúdo principal da página
                for (let i = 0; i < timerElements.length; i++) {
                    let el = timerElements[i];
                    if (el.closest('#content_value') || el.closest('.main_layout') || el.closest('.vis')) {
                        timerEncontrado = el;
                        break;
                    }
                }
                
                if (!timerEncontrado && timerElements.length > 0) {
                    timerEncontrado = timerElements[0]; // Fallback para o primeiro timer
                }

                if (timerEncontrado) {
                    let textoTempo = timerEncontrado.textContent || timerEncontrado.innerText;
                    let match = (textoTempo || "").match(/(?:(\d{1,2}):)?(\d{1,2}):(\d{2})/);
                    if (match) {
                        let horas = match[1] ? parseInt(match[1]) : 0;
                        let minutos = match[2] ? parseInt(match[2]) : 0;
                        let segundos = match[3] ? parseInt(match[3]) : 0;
                        segundosParaTerminar = horas * 3600 + minutos * 60 + segundos;
                        console.log(`[Auto-Builder] Fila cheia. Edifício termina em ${segundosParaTerminar} segundos.`);
                    }
                }
            } catch (e) {
                console.log("[Auto-Builder] Erro ao tentar ler o tempo de conclusão:", e);
            }
            
            // Adiciona um pequeno atraso humano (15 a 45 segundos) após a obra terminar
            let atrasoExtra = 15 + Math.random() * 30;
            agendarRefresh(segundosParaTerminar + atrasoExtra);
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
                    // Fila cheia.
                    setStatus(`Fila cheia (${itensNaFila} itens). A aguardar...`);

                    let segundosParaTerminar = 5 * 60; // Padrão de 5 minutos se não encontrar timer
                    try {
                        // Procurar timers APENAS no conteúdo principal de construção
                        // Ignorar timers do mercado, ataques, etc.
                        let areasConstrucao = [
                            document.getElementById('buildqueue'),
                            document.getElementById('build_queue'),
                            document.getElementById('content_value'),
                            document.querySelector('.main-content')
                        ].filter(el => el !== null);

                        let menorTempo = Infinity;

                        areasConstrucao.forEach(area => {
                            area.querySelectorAll('.timer').forEach(t => {
                                let texto = t.textContent.trim();
                                let match = texto.match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})$/);
                                if (match) {
                                    let h = match[1] ? parseInt(match[1]) : 0;
                                    let m = parseInt(match[2]);
                                    let s = parseInt(match[3]);
                                    let total = h * 3600 + m * 60 + s;
                                    // Só aceitar timers com pelo menos 10 segundos (evitar lixo)
                                    if (total >= 10 && total < menorTempo) menorTempo = total;
                                }
                            });
                        });

                        if (menorTempo !== Infinity) {
                            segundosParaTerminar = menorTempo;
                            console.log(`[Auto-Builder] Timer de construção encontrado: ${segundosParaTerminar}s`);
                        } else {
                            console.log(`[Auto-Builder] Nenhum timer de construção lido. A usar padrão de 5 min.`);
                        }
                    } catch(e) {
                        console.log('[Auto-Builder] Erro ao ler timer:', e);
                    }
                    
                    // TEMPO MÍNIMO: garantir pelo menos 2 minutos de espera
                    // para não entrar em loop de recarregamentos rápidos
                    let ESPERA_MINIMA = 2 * 60;
                    if (segundosParaTerminar < ESPERA_MINIMA) segundosParaTerminar = ESPERA_MINIMA;

                    let atrasoExtra = 15 + Math.random() * 30;
                    agendarRefresh(segundosParaTerminar + atrasoExtra);
                } else {
                    // Falta de recursos ou requisitos
                    setStatus(`Falta de recursos para ${nomeVisual}.`);
                    
                    if (AUTO_NEXT_VILLAGE && game_data.player.villages > 1) {
                        setStatus(`Sem recursos. A saltar para a próxima aldeia...`);
                        setTimeout(() => document.querySelector('.arrowRight')?.click(), 3000);
                    } else {
                        agendarRefresh(20 * 60);
                    }
                }
            } else {
                setStatus(`A construir ${nomeVisual}...`);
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

    // Função para fazer refresh à página com um tempo aleatório
    function agendarRefresh(segundosBase) {
        let variacao = segundosBase * 0.3;
        let segundosFinais = segundosBase + (Math.random() * variacao * 2 - variacao);
        let tempoRestante = Math.floor(segundosFinais);

        setInterval(() => {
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
