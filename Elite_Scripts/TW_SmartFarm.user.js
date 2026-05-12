// ==UserScript==
// @name         TW Smart Farm (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.1
// @description  Auto Farming Inteligente para o Assistente de Saque com dashboard Elite.
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/game.php?*screen=am_farm*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // 1. CONFIGURAÇÕES
    const CONFIG = {
        DELAY_CLIQUE_MIN: 200,    // Velocidade de farm (humano rápido)
        DELAY_CLIQUE_MAX: 500,
        DELAY_PAGINA_MIN: 2000,   // Delay ao mudar de página
        DELAY_PAGINA_MAX: 5000,
        MAX_DISTANCIA: 50,         // Limite de distância para farmar
        PRIORIDADE: 'C',           // C > B > A
    };

    let estado = {
        farmsEnviados: parseInt(localStorage.getItem('tw_smartfarm_total') || 0),
        status: "Iniciando...",
        get pausado() { return localStorage.getItem('tw_smartfarm_pausado') === 'true'; },
        set pausado(val) { localStorage.setItem('tw_smartfarm_pausado', val ? 'true' : 'false'); }
    };

    function clicarHumano(elemento, callback) {
        if (!elemento) return;
        const rect = elemento.getBoundingClientRect();
        const x = rect.left + (rect.width * 0.2) + Math.random() * (rect.width * 0.6);
        const y = rect.top + (rect.height * 0.2) + Math.random() * (rect.height * 0.6);
        const evtOptions = { bubbles: true, clientX: x, clientY: y, view: window };
        elemento.dispatchEvent(new MouseEvent('mouseover', evtOptions));
        elemento.dispatchEvent(new MouseEvent('mouseenter', evtOptions));
        setTimeout(() => {
            elemento.dispatchEvent(new MouseEvent('mousedown', evtOptions));
            setTimeout(() => {
                elemento.focus();
                elemento.dispatchEvent(new MouseEvent('mouseup', evtOptions));
                elemento.click();
                if (callback) callback();
            }, 30 + Math.random() * 70);
        }, 400 + Math.random() * 800);
    }

    // 2. UI - PAINEL ELITE
    function criarPainel() {
        if (document.getElementById('twEliteFarmPanel')) return;
        let p = document.createElement('div');
        p.id = 'twEliteFarmPanel';
        p.style.cssText = "position:fixed; bottom:20px; right:20px; background:rgba(20,20,20,0.9); color:white; padding:15px; border:1px solid #ffaa00; border-radius:10px; z-index:10000; min-width:220px; font-family:sans-serif; box-shadow:0 0 15px rgba(0,0,0,0.5);";
        document.body.appendChild(p);

        setInterval(() => {
            p.innerHTML = `
                <div style="font-weight:bold; color:#ffaa00; border-bottom:1px solid #444; margin-bottom:8px; padding-bottom:5px; display:flex; justify-content:space-between;">
                    <span>🚜 Smart Farm</span>
                    <button id="togglePauseFarm" style="background:${estado.pausado ? '#28a745' : '#dc3545'}; color:white; border:none; padding:2px 6px; border-radius:3px; cursor:pointer; font-size:10px;">${estado.pausado ? 'RESUMIR' : 'PAUSAR'}</button>
                </div>
                <div style="font-size:12px; margin-bottom:5px;">Farms Enviados: <span style="color:#ffaa00; font-weight:bold;">${estado.farmsEnviados}</span></div>
                <div style="font-size:12px;">Status: <span style="color:#aaddff">${estado.status}</span></div>
            `;
            document.getElementById('togglePauseFarm').onclick = () => { estado.pausado = !estado.pausado; };
        }, 1000);
    }

    async function executarFarm() {
        if (estado.pausado) {
            estado.status = "Pausado";
            setTimeout(executarFarm, 1000);
            return;
        }

        const rows = Array.from(document.querySelectorAll('#plunder_list tr')).slice(1);
        if (rows.length === 0) {
            estado.status = "Lista vazia ou carregando...";
            setTimeout(executarFarm, 2000);
            return;
        }

        for (let row of rows) {
            if (estado.pausado) break;

            if (row.style.display === 'none' || row.classList.contains('farmed')) continue;

            const distCol = row.cells[7];
            if (distCol) {
                const dist = parseFloat(distCol.innerText);
                if (dist > CONFIG.MAX_DISTANCIA) {
                    row.classList.add('farmed');
                    continue;
                }
            }

            const btnC = row.querySelector('.farm_icon_c');
            const btnB = row.querySelector('.farm_icon_b');
            const btnA = row.querySelector('.farm_icon_a');

            let targetBtn = null;
            if (btnC && !btnC.classList.contains('disabled')) targetBtn = btnC;
            else if (btnB && !btnB.classList.contains('disabled')) targetBtn = btnB;
            else if (btnA && !btnA.classList.contains('disabled')) targetBtn = btnA;

            if (targetBtn) {
                estado.status = "Atacando...";
                clicarHumano(targetBtn, () => {
                    estado.farmsEnviados++;
                    localStorage.setItem('tw_smartfarm_total', estado.farmsEnviados);
                    row.classList.add('farmed');
                });

                const delay = CONFIG.DELAY_CLIQUE_MIN + Math.random() * (CONFIG.DELAY_CLIQUE_MAX - CONFIG.DELAY_CLIQUE_MIN);
                await new Promise(r => setTimeout(r, delay + 1000)); // Adicionado 1s extra para o clicarHumano terminar
            }
        }

        const nextPage = document.querySelector('.paged-nav-item[aria-label="Next"]');
        if (nextPage) {
            estado.status = "Mudando de página...";
            clicarHumano(nextPage);
        } else {
            estado.status = "Fim da lista. Recarregando...";
            setTimeout(() => location.reload(), 60000);
        }
    }

    criarPainel();
    setTimeout(executarFarm, 2000);

})();
