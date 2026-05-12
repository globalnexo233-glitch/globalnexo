// ==UserScript==
// @name         TW Cancel Sniper (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.0
// @description  Snip de comandos via cancelamento para defender ataques no segundo exato.
// @author       Quesalhas & Antigravity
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

    // 3. DETECÇÃO DE ATAQUES (Exemplo simples via tabela de comandos)
    function detectarAtaques() {
        let rows = document.querySelectorAll('#commands_out tr.command-row, #commands_in tr.command-row');
        estado.ataques = [];
        rows.forEach(row => {
            let label = row.querySelector('span[data-command-type="attack"]');
            if (label) {
                let tempo = row.querySelector('td:nth-child(2)')?.innerText;
                let origem = row.querySelector('td:nth-child(1)')?.innerText.trim();
                estado.ataques.push({ tempoChegada: tempo, origem: origem });
            }
        });
    }

    // 4. LÓGICA DE SNIP
    // Para snip por cancelamento:
    // 1. O usuário envia um comando manualmente (ou via script).
    // 2. O script detecta o novo comando enviado.
    // 3. Calcula o tempo de cancelamento: (TempoChegadaAtaque + TempoEnvio) / 2.
    // 4. Quando chegar o tempo, clica em cancelar.

    function loopTimer() {
        if (estado.snipAtivo) {
            // Lógica de contagem regressiva para o cancelamento
            // (Requer parsing de datas do TW para milissegundos)
            let timerEl = document.getElementById('cancelTimer');
            if (timerEl) {
                timerEl.innerText = "Calculando..."; // Simulação
            }
        }
        setTimeout(loopTimer, 100);
    }

    // 5. START
    detectarAtaques();
    criarPainel();
    loopTimer();

})();
