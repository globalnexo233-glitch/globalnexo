// ==UserScript==
// @name         TW Premium Exchange (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.1
// @description  Compra e venda automática de recursos no mercado premium com dashboard Elite.
// @author       quesalhas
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
            buyThreshold: 60,
            sellThreshold: 600,
            minPP: 0,
            maxSpendPP: 100
        }))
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
                const el = document.getElementById(id);
                if (el) el.onchange = (e) => {
                    const key = id === 'buyThr' ? 'buyThreshold' : (id === 'sellThr' ? 'sellThreshold' : 'minPP');
                    estado.config[key] = parseInt(e.target.value);
                    localStorage.setItem('tw_exchange_config', JSON.stringify(estado.config));
                };
            });
        };
        atualizarUI();
    }

    async function executarTroca() {
        if (estado.pausado) {
            estado.status = "Pausado";
            setTimeout(executarTroca, 5000);
            return;
        }

        estado.status = "Analisando taxas...";
        const recursos = ['wood', 'stone', 'iron'];
        let acaoTomada = false;

        for (let res of recursos) {
            const rateEl = document.getElementById(`premium_exchange_rate_${res}`);
            if (!rateEl) continue;

            const rate = parseInt(rateEl.innerText.replace(/[.\s]/g, ''));
            
            if (rate <= estado.config.buyThreshold) {
                const buyInput = document.getElementsByName(`buy_${res}`)[0];
                if (buyInput) {
                    const stock = parseInt(document.getElementById(`premium_exchange_stock_${res}`)?.innerText.replace(/[.\s]/g, '') || "0");
                    const aComprar = Math.min(stock, 1000);
                    if (aComprar > 0) {
                        estado.status = `Comprando ${aComprar} ${res}...`;
                        buyInput.value = aComprar;
                        acaoTomada = true;
                    }
                }
            }
            
            if (rate >= estado.config.sellThreshold) {
                const sellInput = document.getElementsByName(`sell_${res}`)[0];
                if (sellInput) {
                    const capacity = parseInt(document.getElementById(`premium_exchange_capacity_${res}`)?.innerText.replace(/[.\s]/g, '') || "0");
                    const aVender = Math.min(capacity, 1000);
                    if (aVender > 0) {
                        estado.status = `Vendendo ${aVender} ${res}...`;
                        sellInput.value = aVender;
                        acaoTomada = true;
                    }
                }
            }
        }

        if (acaoTomada) {
            await new Promise(r => setTimeout(r, 800 + Math.random() * 500));
            const btn = document.querySelector('.btn-premium-exchange-buy') || document.querySelector('.btn-premium-exchange-sell');
            if (btn) {
                clicarHumano(btn, () => {
                    estado.status = "Confirmando...";
                    let tent = 0;
                    const timer = setInterval(() => {
                        const confirm = document.querySelector('.btn-confirm-yes') || document.querySelector('.confirmation-box .btn-confirm-yes');
                        if (confirm) {
                            clicarHumano(confirm);
                            clearInterval(timer);
                        }
                        if (++tent > 20) clearInterval(timer);
                    }, 400);
                });
            }
        }

        setTimeout(executarTroca, 15000 + Math.random() * 10000);
    }

    if (game_data.screen === 'market' && game_data.mode === 'exchange') {
        criarPainel();
        setTimeout(executarTroca, 3000);
    }

})();
