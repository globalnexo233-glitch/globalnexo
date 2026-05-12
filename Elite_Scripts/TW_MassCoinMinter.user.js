// ==UserScript==
// @name         TW Mass Coin Minter (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.1
// @description  Cunha moedas em massa automaticamente com simulação humana.
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/game.php?*screen=snob*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // 1. CONFIGURAÇÕES
    const CONFIG = {
        RECARGA_MINUTOS: 10,      // Verifica novas moedas a cada 10 min
        MIN_RECURSOS: 10000,      // Só cunha se sobrar pelo menos isto de cada recurso (opcional)
        HUMANIZACAO: {
            CLIQUE_MIN: 1000,
            CLIQUE_MAX: 3000
        }
    };

    let estado = {
        status: "Iniciando...",
        info: "Verificando Academia...",
        timer: 0,
        moedasCunhadas: 0,
        get pausado() { return localStorage.getItem('tw_minter_pausado') === 'true'; },
        set pausado(val) { localStorage.setItem('tw_minter_pausado', val ? 'true' : 'false'); }
    };

    // 2. UTILIDADES
    function setStatus(s, i, t) {
        estado.status = s; if (i) estado.info = i;
        if (t !== undefined) estado.timer = t;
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

    // 3. UI - PAINEL ELITE
    function criarPainel() {
        if (document.getElementById('twEliteMinterPanel')) return;
        let p = document.createElement('div');
        p.id = 'twEliteMinterPanel';
        p.style.cssText = "position:fixed; bottom:20px; right:20px; background:rgba(20,20,20,0.9); color:white; padding:15px; border:1px solid #ffd700; border-radius:10px; z-index:10000; min-width:250px; font-family:sans-serif; box-shadow:0 0 15px rgba(0,0,0,0.5);";
        document.body.appendChild(p);

        setInterval(() => {
            p.innerHTML = `
                <div style="font-weight:bold; color:#ffd700; border-bottom:1px solid #444; margin-bottom:8px; padding-bottom:5px; display:flex; justify-content:space-between;">
                    <span>🪙 Mass Coin Minter</span>
                    <button id="togglePauseMinter" style="background:${estado.pausado ? '#28a745' : '#dc3545'}; color:white; border:none; padding:2px 6px; border-radius:3px; cursor:pointer; font-size:10px;">${estado.pausado ? 'RESUMIR' : 'PAUSAR'}</button>
                </div>
                <div style="font-size:12px;">Status: <span style="color:#aaddff">${estado.status}</span></div>
                <div style="font-size:12px;">Info: <span style="color:#ccc">${estado.info}</span></div>
                <div style="margin-top:8px; font-size:13px; background:rgba(0,0,0,0.3); padding:5px; border-radius:4px;">
                    💰 Moedas hoje: <strong>${estado.moedasCunhadas}</strong>
                </div>
            `;
            document.getElementById('togglePauseMinter').onclick = () => { estado.pausado = !estado.pausado; };
        }, 1000);
    }

    // 4. LÓGICA PRINCIPAL
    async function processarCunhagem() {
        if (estado.pausado) return;

        if (window.location.href.includes('mode=coin')) {
            const btnCunharTudo = document.querySelector('input[name="mint_mass"]');
            const totalCoins = document.getElementById('coin_mint_fill_max')?.innerText || "0";

            if (btnCunharTudo && !btnCunharTudo.disabled) {
                setStatus("Cunhando", `Cunhando ${totalCoins} moedas...`);
                clicarHumano(btnCunharTudo, () => {
                    estado.moedasCunhadas += parseInt(totalCoins);
                    setTimeout(() => location.reload(), 5000);
                });
            } else {
                setStatus("Aguardando", "Sem moedas para cunhar.");
                setTimeout(() => location.reload(), CONFIG.RECARGA_MINUTOS * 60 * 1000);
            }
        } else {
            setStatus("Navegando", "Indo para Cunhagem em Massa...");
            window.location.href = window.location.href.replace(/screen=\w+/, 'screen=snob&mode=coin');
        }
    }

    criarPainel();
    setTimeout(processarCunhagem, 3000);

})();
