// ==UserScript==
// @name         TW Mass Scavenge (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.1.0
// @description  Coleta em massa inteligente com divisão de tropas e limite de tempo.
// @author       Elite Scripts
// @match        *://*.tribalwars.com.pt/game.php?*mode=scavenge_mass*
// @match        *://*.tribalwars.com.pt/game.php?*screen=place*mode=scavenge*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // 1. CONFIGURAÇÕES E ESTADO
    const SCRIPT_NAME = "Mass Scavenge";
    const STORAGE_KEY = "tw_mass_scavenge_settings";

    let settings = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
        pausado: false,
        limiteTempo: "02:00:00",
        intervaloAldeia: 40000,
        unidades: {
            spear: true,
            sword: true,
            axe: true,
            archer: true,
            light: false,
            marcher: false,
            heavy: true
        }
    };

    function saveSettings() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    }

    let estado = {
        status: "Iniciando...",
        info: "Aguardando página...",
        totalEnviado: 0
    };

    // 2. UTILIDADES DE HUMANIZAÇÃO
    function delay(ms) { return new Promise(res => setTimeout(res, ms)); }
    
    function aleatorio(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

    async function clicarHumano(seletor) {
        const el = typeof seletor === 'string' ? document.querySelector(seletor) : seletor;
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            await delay(aleatorio(500, 1500));
            el.click();
            return true;
        }
        return false;
    }

    // 3. UI - PAINEL ELITE
    function criarPainel() {
        if (document.getElementById('twEliteMassScavengePanel')) return;
        
        const p = document.createElement('div');
        p.id = 'twEliteMassScavengePanel';
        p.style.cssText = "position:fixed; bottom:20px; right:20px; background:rgba(15,15,15,0.95); color:white; padding:18px; border:1px solid #00ffcc; border-radius:12px; z-index:10000; min-width:280px; font-family:'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; box-shadow:0 0 20px rgba(0,255,204,0.3); backdrop-filter:blur(5px); transition: all 0.3s ease;";
        document.body.appendChild(p);

        const updateUI = () => {
            p.innerHTML = `
                <div style="font-weight:bold; color:#00ffcc; border-bottom:1px solid #333; margin-bottom:12px; padding-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-size:16px;">💎 ELITE MASS SCAVENGE</span>
                    <button id="togglePause" style="background:${settings.pausado ? '#ff4444' : '#00cc88'}; color:white; border:none; padding:4px 10px; border-radius:5px; cursor:pointer; font-weight:bold; font-size:11px;">${settings.pausado ? 'RESUMIR' : 'PAUSAR'}</button>
                </div>
                
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:15px;">
                    <div>
                        <label style="font-size:11px; color:#aaa; display:block;">Limite Tempo:</label>
                        <input type="text" id="limiteTempo" value="${settings.limiteTempo}" style="width:80%; background:#222; color:#00ffcc; border:1px solid #444; border-radius:4px; padding:2px 5px;">
                    </div>
                    <div>
                        <label style="font-size:11px; color:#aaa; display:block;">Intervalo (ms):</label>
                        <input type="number" id="intervaloAldeia" value="${settings.intervaloAldeia}" style="width:80%; background:#222; color:#00ffcc; border:1px solid #444; border-radius:4px; padding:2px 5px;">
                    </div>
                </div>

                <div style="margin-bottom:15px; border:1px solid #333; padding:8px; border-radius:6px; background:rgba(0,0,0,0.3);">
                    <div style="font-size:11px; color:#aaa; margin-bottom:5px;">Tropas a usar:</div>
                    <div style="display:grid; grid-template-columns: repeat(4, 1fr); gap:5px;">
                        ${Object.keys(settings.unidades).map(u => `
                            <div title="${u}" style="text-align:center;">
                                <img src="/graphic/unit/unit_${u}.png" style="width:16px; cursor:pointer; opacity:${settings.unidades[u] ? '1' : '0.3'}" class="unit-toggle" data-unit="${u}">
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div style="font-size:13px; background:rgba(255,255,255,0.05); padding:8px; border-radius:6px;">
                    <div>Status: <span style="color:#00ffcc">${estado.status}</span></div>
                    <div style="font-size:11px; color:#ccc; margin-top:4px;">${estado.info}</div>
                </div>
            `;

            document.getElementById('togglePause').onclick = () => { settings.pausado = !settings.pausado; saveSettings(); updateUI(); };
            document.getElementById('limiteTempo').onchange = (e) => { settings.limiteTempo = e.target.value; saveSettings(); };
            document.getElementById('intervaloAldeia').onchange = (e) => { settings.intervaloAldeia = parseInt(e.target.value); saveSettings(); };
            
            document.querySelectorAll('.unit-toggle').forEach(el => {
                el.onclick = () => {
                    const unit = el.getAttribute('data-unit');
                    settings.unidades[unit] = !settings.unidades[unit];
                    saveSettings();
                    updateUI();
                };
            });
        };

        updateUI();
        setInterval(updateUI, 2000);
    }

    // 4. LÓGICA CORE
    async function iniciarColeta() {
        if (settings.pausado) {
            estado.status = "Pausado";
            estado.info = "Aguardando resumo...";
            return;
        }

        if (window.location.href.includes('mode=scavenge_mass')) {
            await executarModoMassa();
        } else if (window.location.href.includes('mode=scavenge')) {
            await executarModoIndividual();
        } else {
            estado.status = "Página Incorreta";
            estado.info = "Vá para a tela de coleta.";
        }
    }

    async function executarModoIndividual() {
        estado.status = "Modo Individual";
        const btns = document.querySelectorAll("a.btn.btn-default.free_send_button:not(.btn-disabled)");
        
        if (btns.length > 0) {
            estado.info = "Calculando tropas...";
            selecionarTropas(btns.length);
            
            await delay(aleatorio(800, 1500));
            const btn = btns[0];
            estado.info = "Enviando coleta...";
            btn.click();
            
            setTimeout(() => {
                if (document.querySelector('.arrowRight')) {
                   document.querySelector('.arrowRight').click();
                } else if (document.querySelector('.groupRight')) {
                   document.querySelector('.groupRight').click();
                } else {
                    location.reload();
                }
            }, aleatorio(2000, 4000));
        } else {
            estado.info = "Sem coletas disponíveis ou tropas.";
            setTimeout(() => {
                const btnNext = document.querySelector('.arrowRight') || document.querySelector('.groupRight');
                if (btnNext) btnNext.click();
                else location.reload();
            }, settings.intervaloAldeia);
        }
    }

    async function executarModoMassa() {
        estado.status = "Modo Massa";
        estado.info = "Procurando botões de envio...";
        
        const btns = document.querySelectorAll(".scavenge-screen-main-widget .free_send_button:not(.btn-disabled)");
        
        if (btns.length > 0) {
            for (let btn of btns) {
                if (settings.pausado) break;
                estado.info = "Enviando coleta em massa...";
                btn.click();
                await delay(aleatorio(1000, 2500));
            }
            estado.status = "Concluído";
            estado.info = "Aguardando próximo ciclo...";
            setTimeout(() => location.reload(), 10 * 60 * 1000); // 10 min
        } else {
            estado.info = "Nada para coletar agora.";
            setTimeout(() => location.reload(), 5 * 60 * 1000); // 5 min
        }
    }

    function selecionarTropas(divisor) {
        Object.keys(settings.unidades).forEach(u => {
            if (settings.unidades[u]) {
                const allLink = document.querySelector(`a.units-entry-all[data-unit='${u}']`);
                const input = document.getElementsByName(u)[0];
                if (allLink && input) {
                    const total = parseInt(allLink.innerText.replace('(', '').replace(')', '')) || 0;
                    if (total > 0) {
                        const valor = Math.floor(total / divisor);
                        input.value = valor;
                        input.dispatchEvent(new Event('input', { bubbles: true }));
                        input.dispatchEvent(new Event('change', { bubbles: true }));
                    }
                }
            }
        });

        // Verificar limite de tempo
        const durationEl = document.querySelector('.duration');
        if (durationEl) {
            const current = durationEl.innerText.replace(/:/g, '');
            const limit = settings.limiteTempo.replace(/:/g, '');
            if (parseInt(current) > parseInt(limit)) {
                // Se ultrapassar, tentamos reduzir as tropas (recursivo simples)
                selecionarTropas(divisor + 0.5);
            }
        }
    }

    // 5. ARRANQUE
    function boot() {
        criarPainel();
        setTimeout(iniciarColeta, 3000);
    }

    if (document.readyState === 'complete') boot();
    else window.addEventListener('load', boot);

})();
