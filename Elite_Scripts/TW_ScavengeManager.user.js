// ==UserScript==
// @name         TW Scavenge Manager (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.1
// @description  Gere a coleta de recursos (scavenging) de forma inteligente e em massa.
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/game.php?*screen=place*mode=scavenge*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // 1. CONFIGURAÇÕES
    const CONFIG = {
        RECARGA_MINUTOS: 5,        // Verifica a cada 5 min
        TARGET_HOURS: 2,           // Tempo alvo padrão para coleta
        HUMANIZACAO: {
            CLIQUE_MIN: 1000,
            CLIQUE_MAX: 3000
        }
    };

    let estado = {
        status: "Iniciando...",
        info: "Lendo tropas...",
        get pausado() { return localStorage.getItem('tw_scavenge_pausado') === 'true'; },
        set pausado(val) { localStorage.setItem('tw_scavenge_pausado', val ? 'true' : 'false'); },
        get targetTime() { return parseFloat(localStorage.getItem('tw_scavenge_target') || CONFIG.TARGET_HOURS); },
        set targetTime(val) { localStorage.setItem('tw_scavenge_target', val); }
    };

    function setStatus(s, i) {
        estado.status = s; if (i) estado.info = i;
    }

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

    function criarPainel() {
        if (document.getElementById('twEliteScavengePanel')) return;
        let p = document.createElement('div');
        p.id = 'twEliteScavengePanel';
        p.style.cssText = "position:fixed; bottom:20px; right:20px; background:rgba(20,20,20,0.9); color:white; padding:15px; border:1px solid #00aaff; border-radius:10px; z-index:10000; min-width:250px; font-family:sans-serif; box-shadow:0 0 15px rgba(0,0,0,0.5);";
        document.body.appendChild(p);

        setInterval(() => {
            p.innerHTML = `
                <div style="font-weight:bold; color:#00aaff; border-bottom:1px solid #444; margin-bottom:8px; padding-bottom:5px; display:flex; justify-content:space-between;">
                    <span>💎 Scavenge Manager</span>
                    <button id="togglePauseScavenge" style="background:${estado.pausado ? '#28a745' : '#dc3545'}; color:white; border:none; padding:2px 6px; border-radius:3px; cursor:pointer; font-size:10px;">${estado.pausado ? 'RESUMIR' : 'PAUSAR'}</button>
                </div>
                <div style="margin-bottom:10px;">
                    <label style="font-size:11px;">Tempo Alvo (Horas):</label>
                    <input type="number" id="scavengeTargetInput" value="${estado.targetTime}" step="0.5" style="width:50px; background:#333; color:white; border:1px solid #555; margin-left:5px;">
                </div>
                <div style="font-size:12px;">Status: <span style="color:#aaddff">${estado.status}</span></div>
                <div style="font-size:12px;">Info: <span style="color:#ccc">${estado.info}</span></div>
            `;
            document.getElementById('togglePauseScavenge').onclick = () => { estado.pausado = !estado.pausado; };
            document.getElementById('scavengeTargetInput').onchange = (e) => { estado.targetTime = e.target.value; };
        }, 1000);
    }

    async function processarColeta() {
        if (estado.pausado) return;

        if (window.location.href.includes('mode=scavenge_mass')) {
            processarColetaEmMassa();
        } else {
            processarColetaIndividual();
        }
    }

    function processarColetaIndividual() {
        const unlockBtn = document.querySelector('.unlock-button');
        if (unlockBtn) {
            setStatus("Desbloqueando", "Abrindo nova opção de coleta...");
            clicarHumano(unlockBtn, () => setTimeout(() => location.reload(), 3000));
            return;
        }

        const availableTroops = {};
        let hasTroops = false;
        document.querySelectorAll('.units-entry-all').forEach(entry => {
            const unit = entry.getAttribute('data-unit');
            const count = parseInt(entry.innerText.replace('(', '').replace(')', ''));
            if (count > 0 && unit !== 'militia') {
                availableTroops[unit] = count;
                hasTroops = true;
            }
        });

        if (!hasTroops) {
            setStatus("Ocioso", "Sem tropas para coletar.");
            setTimeout(() => location.reload(), CONFIG.RECARGA_MINUTOS * 60 * 1000);
            return;
        }

        const options = Array.from(document.querySelectorAll('.scavenge-option')).reverse();
        for (let opt of options) {
            if (!opt.querySelector('.lock-container') && !opt.querySelector('.scavenge-option-active')) {
                const btnSend = opt.querySelector('.free_send_button');
                if (btnSend) {
                    setStatus("Coletando", "Enviando tropas...");
                    document.querySelectorAll('.units-entry-all').forEach(el => clicarHumano(el));
                    clicarHumano(btnSend, () => setTimeout(() => location.reload(), 3000));
                    return;
                }
            }
        }
    }

    function processarColetaEmMassa() {
        setStatus("Modo Massa", "Funcionalidade em desenvolvimento...");
    }

    function arrancar() {
        criarPainel();
        setTimeout(processarColeta, 3000);
    }

    arrancar();

})();
