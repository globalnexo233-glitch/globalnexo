// ==UserScript==
// @name         TW Premium Exchange (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.0
// @description  Compra e venda automática de recursos no mercado premium com dashboard Elite.
// @author       Quesalhas & Antigravity
// @match        *://*.tribalwars.com.pt/game.php?*screen=market*mode=exchange*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // 1. CONFIGURAÇÕES E ESTADO
    let estado = {
        status: "Iniciando...",
        get pausado() { return localStorage.getItem('tw_exchange_pausado') === 'true'; },
        set pausado(val) { localStorage.setItem('tw_exchange_pausado', val ? 'true' : 'false'); },
        config: JSON.parse(localStorage.getItem('tw_exchange_config') || JSON.stringify({
            buyThreshold: 60,  // Comprar se preço for menor que 60 recursos por 1 PP (exemplo)
            sellThreshold: 600, // Vender se preço for maior que 600 recursos por 1 PP
            minPP: 0,
            maxSpendPP: 100
        }))
    };

    // 2. UI - PAINEL ELITE
    function criarPainel() {
        if (document.getElementById('twEliteExchangePanel')) return;
        let p = document.createElement('div');
        p.id = 'twEliteExchangePanel';
        p.style.cssText = "position:fixed; bottom:20px; right:20px; background:rgba(20,20,20,0.9); color:white; padding:15px; border:1px solid #00ccff; border-radius:10px; z-index:10000; min-width:220px; font-family:sans-serif; box-shadow:0 0 15px rgba(0,210,255,0.3);";
        document.body.appendChild(p);

        const atualizarUI = () => {
            p.innerHTML = `
                <div style="font-weight:bold; color:#00ccff; border-bottom:1px solid #444; margin-bottom:10px; padding-bottom:5px; display:flex; justify-content:space-between;">
                    <span>💎 Premium Exchange</span>
                    <button id="togglePauseEx" style="background:${estado.pausado ? '#28a745' : '#dc3545'}; color:white; border:none; padding:2px 6px; border-radius:3px; cursor:pointer; font-size:10px;">${estado.pausado ? 'RESUMIR' : 'PAUSAR'}</button>
                </div>
                <div style="font-size:11px; margin-bottom:8px;">
                    <label>Buy if price < </label>
                    <input type="number" id="buyThr" value="${estado.config.buyThreshold}" style="width:45px; background:#333; color:white; border:1px solid #555; float:right;">
                </div>
                <div style="font-size:11px; margin-bottom:8px;">
                    <label>Sell if price > </label>
                    <input type="number" id="sellThr" value="${estado.config.sellThreshold}" style="width:45px; background:#333; color:white; border:1px solid #555; float:right;">
                </div>
                <div style="font-size:11px; margin-bottom:8px;">
                    <label>Min PP safety: </label>
                    <input type="number" id="minPP" value="${estado.config.minPP}" style="width:45px; background:#333; color:white; border:1px solid #555; float:right;">
                </div>
                <div style="font-size:12px; border-top:1px solid #444; padding-top:5px; margin-top:5px;">Status: <span style="color:#aaddff">${estado.status}</span></div>
            `;

            document.getElementById('togglePauseEx').onclick = () => { estado.pausado = !estado.pausado; atualizarUI(); };
            ['buyThr', 'sellThr', 'minPP'].forEach(id => {
                document.getElementById(id).onchange = (e) => {
                    const key = id === 'buyThr' ? 'buyThreshold' : (id === 'sellThr' ? 'sellThreshold' : 'minPP');
                    estado.config[key] = parseInt(e.target.value);
                    localStorage.setItem('tw_exchange_config', JSON.stringify(estado.config));
                };
            });
        };
        atualizarUI();
    }

    // 3. LÓGICA DE TROCA
    async function executarTroca() {
        if (estado.pausado) {
            estado.status = "Pausado";
            setTimeout(executarTroca, 5000);
            return;
        }

        estado.status = "Analisando taxas...";
        
        // No TW, a tabela de exchange tem IDs como #premium_exchange_rate_wood
        const recursos = ['wood', 'stone', 'iron'];
        let acaoTomada = false;

        for (let res of recursos) {
            const rateEl = document.getElementById(`premium_exchange_rate_${res}`);
            if (!rateEl) continue;

            const rate = parseInt(rateEl.innerText.replace('.', ''));
            
            // Lógica de COMPRA (Gastar PP para ganhar recursos)
            if (rate <= estado.config.buyThreshold) {
                estado.status = `Comprando ${res} (${rate})...`;
                const buyInput = document.getElementsByName(`buy_${res}`)[0];
                if (buyInput) {
                    buyInput.value = 1000; // Tenta comprar 1k (ou o que couber)
                    acaoTomada = true;
                }
            }
            
            // Lógica de VENDA (Dar recursos para ganhar PP)
            if (rate >= estado.config.sellThreshold) {
                estado.status = `Vendendo ${res} (${rate})...`;
                const sellInput = document.getElementsByName(`sell_${res}`)[0];
                if (sellInput) {
                    sellInput.value = 1000; // Tenta vender 1k
                    acaoTomada = true;
                }
            }
        }

        if (acaoTomada) {
            await new Promise(r => setTimeout(r, 800 + Math.random() * 500));
            const btn = document.querySelector('.btn-premium-exchange-buy'); // Botão genérico de calcular/confirmar
            if (btn) {
                btn.click();
                estado.status = "Confirmando troca...";
                // Após o clique, geralmente abre um modal ou recarrega.
                // Precisamos clicar no "Confirmar" se for modal.
                setTimeout(() => {
                    const confirmBtn = document.querySelector('#premium_exchange_form_wrapper .btn-confirm-yes');
                    if (confirmBtn) confirmBtn.click();
                }, 1000);
            }
        }

        setTimeout(executarTroca, 15000 + Math.random() * 10000);
    }

    // 4. ARRANQUE
    if (game_data.screen === 'market' && game_data.mode === 'exchange') {
        criarPainel();
        setTimeout(executarTroca, 3000);
    }

})();
