// ==UserScript==
// @name         TW Mega AutoBuilder (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.1
// @description  Mega Construtor Automático com fila persistente e dashboard Elite.
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/game.php?*screen=main*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // 1. CONFIGURAÇÕES E ESTADO
    let estado = {
        status: "Iniciando...",
        get pausado() { return localStorage.getItem('tw_builder_pausado') === 'true'; },
        set pausado(val) { localStorage.setItem('tw_builder_pausado', val ? 'true' : 'false'); },
        fila: JSON.parse(localStorage.getItem('tw_builder_fila') || '[]'),
        edificiosDisponiveis: [
            "main", "barracks", "stable", "garage", "church", "snob", "smith", "place", "statue", "market", 
            "wood", "stone", "iron", "farm", "storage", "wall", "watchtower"
        ]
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

    function salvarFila() {
        localStorage.setItem('tw_builder_fila', JSON.stringify(estado.fila));
    }

    // 2. UI - PAINEL ELITE
    function criarPainel() {
        if (document.getElementById('twEliteBuilderPanel')) return;
        let p = document.createElement('div');
        p.id = 'twEliteBuilderPanel';
        p.style.cssText = "position:fixed; bottom:20px; right:20px; background:rgba(15,15,15,0.95); color:white; padding:15px; border:1px solid #ffaa00; border-radius:10px; z-index:10000; min-width:250px; font-family:sans-serif; box-shadow:0 0 20px rgba(255,170,0,0.2);";
        document.body.appendChild(p);

        const atualizarUI = () => {
            let filaHtml = estado.fila.length > 0 
                ? estado.fila.map((ed, i) => `
                    <div style="font-size:11px; padding:3px 0; border-bottom:1 solid #333; display:flex; justify-content:space-between;">
                        <span>${i+1}. ${ed}</span>
                        <button onclick="window.removerDaFila(${i})" style="background:none; color:#ff5555; border:none; cursor:pointer; font-weight:bold;">[X]</button>
                    </div>
                `).join('')
                : "<div style='font-size:11px; color:#888;'>Fila vazia.</div>";

            let selectEdificios = estado.edificiosDisponiveis.map(ed => `<option value="${ed}">${ed}</option>`).join('');

            p.innerHTML = `
                <div style="font-weight:bold; color:#ffaa00; border-bottom:1px solid #444; margin-bottom:10px; padding-bottom:5px; display:flex; justify-content:space-between;">
                    <span>🏗️ Mega Builder</span>
                    <button id="togglePauseBuilder" style="background:${estado.pausado ? '#28a745' : '#dc3545'}; color:white; border:none; padding:2px 6px; border-radius:3px; cursor:pointer; font-size:10px;">${estado.pausado ? 'RESUMIR' : 'PAUSAR'}</button>
                </div>
                <div style="margin-bottom:10px;">
                    <select id="addEdSelect" style="width:70%; background:#333; color:white; border:1px solid #555; font-size:11px;">
                        ${selectEdificios}
                    </select>
                    <button id="addEdBtn" style="width:25%; background:#ffaa00; color:black; border:none; border-radius:3px; font-size:11px; cursor:pointer; font-weight:bold;">ADD</button>
                </div>
                <div style="max-height:120px; overflow-y:auto; margin-bottom:10px; background:rgba(0,0,0,0.3); padding:5px; border-radius:5px;">
                    ${filaHtml}
                </div>
                <div style="font-size:12px; border-top:1px solid #444; padding-top:5px; margin-top:5px;">Status: <span id="builderStatus" style="color:#aaddff">${estado.status}</span></div>
            `;

            document.getElementById('togglePauseBuilder').onclick = () => { estado.pausado = !estado.pausado; atualizarUI(); };
            document.getElementById('addEdBtn').onclick = () => {
                let ed = document.getElementById('addEdSelect').value;
                estado.fila.push(ed);
                salvarFila();
                atualizarUI();
            };
        };

        window.removerDaFila = (i) => {
            estado.fila.splice(i, 1);
            salvarFila();
            atualizarUI();
        };

        atualizarUI();
    }

    // 3. LÓGICA DE CONSTRUÇÃO
    async function executarBuild() {
        if (estado.pausado) {
            estado.status = "Pausado";
            const el = document.getElementById('builderStatus');
            if(el) el.innerText = estado.status;
            setTimeout(executarBuild, 5000);
            return;
        }

        if (estado.fila.length === 0) {
            estado.status = "Fila vazia";
            const el = document.getElementById('builderStatus');
            if(el) el.innerText = estado.status;
            setTimeout(executarBuild, 10000);
            return;
        }

        // Verifica quantos estão em construção
        const emConstrucao = document.querySelectorAll('#build_queue tr').length - 1; 
        if (emConstrucao >= 5) {
            estado.status = "Fila cheia (TW)";
            const el = document.getElementById('builderStatus');
            if(el) el.innerText = estado.status;
            setTimeout(executarBuild, 30000);
            return;
        }

        let proximo = estado.fila[0];
        estado.status = `Analisando ${proximo}...`;
        const el = document.getElementById('builderStatus');
        if(el) el.innerText = estado.status;

        const btnBuild = document.querySelector(`.btn-build[data-building="${proximo}"]`);
        if (btnBuild) {
            if (!btnBuild.classList.contains('btn-disabled')) {
                estado.status = `Construindo ${proximo}...`;
                if(el) el.innerText = estado.status;
                
                await new Promise(r => setTimeout(r, 1500 + Math.random() * 2000));
                clicarHumano(btnBuild, () => {
                    estado.fila.shift();
                    salvarFila();
                    setTimeout(() => location.reload(), 2000);
                });
                return;
            } else {
                estado.status = `Aguardando recursos...`;
                if(el) el.innerText = estado.status;
            }
        } else {
            estado.status = `${proximo} indisponível`;
            if(el) el.innerText = estado.status;
        }

        setTimeout(executarBuild, 20000 + Math.random() * 20000);
    }

    // 4. ARRANQUE
    if (game_data.screen === 'main') {
        criarPainel();
        setTimeout(executarBuild, 3000);
    }

})();
