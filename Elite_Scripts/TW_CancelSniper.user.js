// ==UserScript==
// @name         TW Cancel Sniper (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.1
// @description  Snip de comandos via cancelamento para defender ataques no segundo exato.
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/game.php?*screen=place*
// @match        *://*.tribalwars.com.pt/game.php?*screen=info_village*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // 1. ESTADO
    let estado = {
        ataques: [],
        snipAtivo: null,
        status: "Aguardando seleção..."
    };

    // 2. UI - PAINEL ELITE
    function criarPainel() {
        if (document.getElementById('twEliteSniperPanel')) return;
        let p = document.createElement('div');
        p.id = 'twEliteSniperPanel';
        p.style.cssText = "position:fixed; top:100px; right:20px; background:rgba(25,25,25,0.95); color:white; padding:15px; border:1px solid #ffcc00; border-radius:8px; z-index:10000; width:300px; font-family:sans-serif; box-shadow:0 0 20px rgba(255,200,0,0.2);";
        document.body.appendChild(p);

        const atualizarUI = () => {
            let htmlAtaques = estado.ataques.length > 0 
                ? estado.ataques.map((at, i) => `
                    <div style="border-bottom:1px solid #444; padding:5px 0; font-size:11px; display:flex; justify-content:space-between; align-items:center;">
                        <span>${at.tempoChegada} - ${at.origem}</span>
                        <button onclick="window.setSnipTarget(${i})" style="background:#ffcc00; color:black; border:none; padding:2px 5px; cursor:pointer; border-radius:2px; font-weight:bold;">SNIP</button>
                    </div>
                `).join('')
                : "<div style='font-size:11px; color:#888;'>Nenhum ataque detectado nesta página.</div>";

            p.innerHTML = `
                <div style="font-weight:bold; color:#ffcc00; border-bottom:1px solid #444; margin-bottom:10px; padding-bottom:5px;">
                    🎯 Elite Cancel Sniper
                </div>
                <div style="max-height:150px; overflow-y:auto; margin-bottom:10px;">
                    ${htmlAtaques}
                </div>
                <div id="snipControl" style="${estado.snipAtivo ? 'display:block' : 'display:none'}">
                    <div style="font-size:12px; color:#aaffaa; margin-bottom:5px;">Alvo: ${estado.snipAtivo ? estado.snipAtivo.tempoChegada : '-'}</div>
                    <div style="font-size:11px; margin-bottom:10px;">
                        Tempo para Cancelar: <span id="cancelTimer" style="font-weight:bold; color:#ff5555">--:--:--</span>
                    </div>
                    <button id="cancelSnipBtn" style="width:100%; background:#dc3545; color:white; border:none; padding:5px; cursor:pointer; border-radius:4px;">ABORTAR SNIP</button>
                </div>
                <div style="font-size:11px; border-top:1px solid #444; padding-top:5px; margin-top:10px;">
                    Status: <span style="color:#ffcc00">${estado.status}</span>
                </div>
            `;

            if(estado.snipAtivo) {
                document.getElementById('cancelSnipBtn').onclick = () => {
                    estado.snipAtivo = null;
                    estado.status = "Snip abortado.";
                    atualizarUI();
                };
            }
        };

        window.setSnipTarget = (i) => {
            estado.snipAtivo = estado.ataques[i];
            estado.status = "Aguardando envio...";
            atualizarUI();
        };

        atualizarUI();
    }

    // 3. DETECÇÃO DE ATAQUES
    function detectarAtaques() {
        let rows = document.querySelectorAll('#commands_in tr.command-row, .nowrap');
        estado.ataques = [];
        rows.forEach(row => {
            let icon = row.querySelector('img[src*="attack.png"], img[src*="unit_warrior.png"]');
            if (icon || row.innerText.includes('Ataque') || row.innerText.includes('Attack')) {
                let cells = row.querySelectorAll('td');
                if (cells.length >= 2) {
                    let label = cells[0].innerText.trim();
                    let tempo = cells[1].innerText.trim();
                    if (tempo.match(/\d+:\d+:\d+/)) {
                        estado.ataques.push({ tempoChegada: tempo, origem: label });
                    }
                }
            }
        });
    }

    // 4. LÓGICA DE SNIP
    function parseTime(str) {
        if (!str) return null;
        let match = str.match(/(\d{1,2}):(\d{2}):(\d{2})(?::(\d{3}))?/);
        if (!match) return null;
        let now = new Date(Timing.getCurrentServerTime());
        let d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 
                         parseInt(match[1]), parseInt(match[2]), parseInt(match[3]), 
                         parseInt(match[4] || 0));
        if (d.getTime() < now.getTime() - 3600000) d.setDate(d.getDate() + 1);
        return d.getTime();
    }

    function loopTimer() {
        if (estado.snipAtivo && window.location.href.includes('screen=place')) {
            const timerEl = document.getElementById('cancelTimer');
            const targetTime = parseTime(estado.snipAtivo.tempoChegada);
            
            const rows = document.querySelectorAll('#commands_out tr.command-row');
            let cmdRow = null;
            rows.forEach(row => {
                if (row.querySelector('a[href*="action=cancel"]')) cmdRow = row;
            });

            if (cmdRow && targetTime) {
                const cancelLink = cmdRow.querySelector('a[href*="action=cancel"]');
                
                if (!estado.timeSent) {
                    estado.timeSent = Timing.getCurrentServerTime();
                    estado.status = "Comando detectado! Calculando...";
                }

                const timeSent = estado.timeSent;
                const timeElapsedNeeded = (targetTime - timeSent) / 2;
                const cancelTimeMS = timeSent + timeElapsedNeeded;
                const now = Timing.getCurrentServerTime();
                const diff = cancelTimeMS - now;

                if (timerEl) {
                    if (diff > 0) {
                        timerEl.innerText = (diff / 1000).toFixed(3) + "s";
                        estado.status = "Monitorando tempo...";
                    } else if (diff > -500) {
                        timerEl.innerText = "AGORA!";
                        cancelLink.click();
                        estado.snipAtivo = null;
                        estado.timeSent = null;
                        estado.status = "🚀 SNIP EXECUTADO!";
                    } else {
                        timerEl.innerText = "PASSOU!";
                        estado.status = "Falhou: Tempo expirou.";
                    }
                }
            } else {
                if (timerEl) timerEl.innerText = "Aguardando comando...";
                estado.timeSent = null;
            }
        }
        setTimeout(loopTimer, 20);
    }

    // 5. START
    detectarAtaques();
    criarPainel();
    loopTimer();

})();
