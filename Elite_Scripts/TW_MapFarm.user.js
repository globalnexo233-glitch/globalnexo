// ==UserScript==
// @name         TW Map Farm (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.1
// @description  Auto Farming diretamente pelo Mapa usando modelos do Assistente de Saque.
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/game.php?*screen=map*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    const CONFIG = {
        MAX_DISTANCIA: 30,
        TEMPLATE: 'A', // 'A' ou 'B'
        INTERVALO_SCAN: 5000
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

    let estado = {
        farmsEnviados: parseInt(localStorage.getItem('tw_mapfarm_total') || 0),
        status: "Iniciando...",
        get pausado() { return localStorage.getItem('tw_mapfarm_pausado') === 'true'; },
        set pausado(val) { localStorage.setItem('tw_mapfarm_pausado', val ? 'true' : 'false'); },
        get maxDist() { return parseInt(localStorage.getItem('tw_mapfarm_dist') || CONFIG.MAX_DISTANCIA); },
        set maxDist(val) { localStorage.setItem('tw_mapfarm_dist', val); }
    };

    // 2. UI - PAINEL ELITE
    function criarPainel() {
        if (document.getElementById('twEliteMapFarmPanel')) return;
        let p = document.createElement('div');
        p.id = 'twEliteMapFarmPanel';
        p.style.cssText = "position:fixed; bottom:20px; left:20px; background:rgba(20,20,20,0.9); color:white; padding:15px; border:1px solid #00ffaa; border-radius:10px; z-index:10000; min-width:220px; font-family:sans-serif; box-shadow:0 0 15px rgba(0,0,0,0.5);";
        document.body.appendChild(p);

        setInterval(() => {
            p.innerHTML = `
                <div style="font-weight:bold; color:#00ffaa; border-bottom:1px solid #444; margin-bottom:8px; padding-bottom:5px; display:flex; justify-content:space-between;">
                    <span>🗺️ Map Farm</span>
                    <button id="togglePauseMapFarm" style="background:${estado.pausado ? '#28a745' : '#dc3545'}; color:white; border:none; padding:2px 6px; border-radius:3px; cursor:pointer; font-size:10px;">${estado.pausado ? 'RESUMIR' : 'PAUSAR'}</button>
                </div>
                <div style="margin-bottom:10px;">
                    <label style="font-size:11px;">Distância Máx:</label>
                    <input type="number" id="mapFarmDistInput" value="${estado.maxDist}" style="width:40px; background:#333; color:white; border:1px solid #555; margin-left:5px;">
                </div>
                <div style="font-size:12px; margin-bottom:5px;">Farms Enviados: <span style="color:#00ffaa; font-weight:bold;">${estado.farmsEnviados}</span></div>
                <div style="font-size:12px;">Status: <span style="color:#aaddff">${estado.status}</span></div>
            `;
            document.getElementById('togglePauseMapFarm').onclick = () => { estado.pausado = !estado.pausado; };
            document.getElementById('mapFarmDistInput').onchange = (e) => { estado.maxDist = e.target.value; };
        }, 1000);
    }

    function calcularDistancia(x1, y1, x2, y2) {
        return Math.sqrt(Math.pow(x1 - x2, 2) + Math.pow(y1 - y2, 2));
    }

    async function escanearEMatacar() {
        if (estado.pausado) {
            estado.status = "Pausado";
            setTimeout(escanearEMatacar, 2000);
            return;
        }

        if (typeof TWMap === 'undefined' || !TWMap.villages) {
            estado.status = "Aguardando mapa...";
            setTimeout(escanearEMatacar, 1000);
            return;
        }

        estado.status = "Escaneando...";
        const minhaAldeia = game_data.village;
        const x_coord = minhaAldeia.x;
        const y_coord = minhaAldeia.y;

        for (let id in TWMap.villages) {
            if (estado.pausado) break;
            const v = TWMap.villages[id];

            if (v.owner == "0") {
                const dist = calcularDistancia(x_coord, y_coord, v.x, v.y);
                
                if (dist <= estado.maxDist) {
                    const el = document.getElementById(`map_village_${id}`);
                    if (el && !el.classList.contains('farmed_map')) {
                        const btnFarm = el.parentElement.querySelector(`.action-container a.farm_icon_${CONFIG.TEMPLATE.toLowerCase()}`);
                        
                        if (btnFarm) {
                            estado.status = `Atacando bárbara (${v.x}|${v.y})...`;
                            clicarHumano(btnFarm, () => {
                                el.classList.add('farmed_map');
                                el.style.filter = "grayscale(100%)"; 
                                estado.farmsEnviados++;
                                localStorage.setItem('tw_mapfarm_total', estado.farmsEnviados);
                            });
                            await new Promise(r => setTimeout(r, 800 + Math.random() * 600));
                        } else if (typeof TWMap.context !== 'undefined') {
                            // Fallback se o ícone não estiver direto no mapa (context menu)
                            TWMap.context.spawn(id);
                            await new Promise(r => setTimeout(r, 500));
                            const contextBtn = document.querySelector(`.context_menu a.farm_icon_${CONFIG.TEMPLATE.toLowerCase()}`);
                            if (contextBtn) {
                                clicarHumano(contextBtn, () => {
                                    el.classList.add('farmed_map');
                                    estado.farmsEnviados++;
                                });
                            }
                        }
                    }
                }
            }
        }

        estado.status = "Escaneamento concluído.";
        setTimeout(escanearEMatacar, CONFIG.INTERVALO_SCAN);
    }

    criarPainel();
    setTimeout(escanearEMatacar, 3000);

})();
