// ==UserScript==
// @name         TW Auto Recruit (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.1
// @description  Recrutamento automático com metas personalizadas e dashboard Elite.
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/game.php?*screen=train*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // 1. CONFIGURAÇÕES E ESTADO
    const UNIDADES = ['spear', 'sword', 'axe', 'archer', 'spy', 'light', 'marcher', 'heavy', 'ram', 'catapult'];
    
    let estado = {
        status: "Iniciando...",
        get pausado() { return localStorage.getItem('tw_recruit_pausado') === 'true'; },
        set pausado(val) { localStorage.setItem('tw_recruit_pausado', val ? 'true' : 'false'); },
        metas: JSON.parse(localStorage.getItem('tw_recruit_metas') || '{}')
    };

    UNIDADES.forEach(u => { if(!estado.metas[u]) estado.metas[u] = 0; });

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
        if (document.getElementById('twEliteRecruitPanel')) return;
        let p = document.createElement('div');
        p.id = 'twEliteRecruitPanel';
        p.style.cssText = "position:fixed; bottom:20px; right:20px; background:rgba(20,20,20,0.9); color:white; padding:15px; border:1px solid #ffaa00; border-radius:10px; z-index:10000; min-width:250px; font-family:sans-serif; box-shadow:0 0 15px rgba(0,0,0,0.5); max-height:80vh; overflow-y:auto;";
        document.body.appendChild(p);

        const atualizarUI = () => {
            let htmlUnits = UNIDADES.map(u => `
                <div style="display:flex; justify-content:space-between; margin-bottom:5px; align-items:center;">
                    <span style="font-size:11px; text-transform:capitalize;">${u}:</span>
                    <input type="number" class="recruit-meta" data-unit="${u}" value="${estado.metas[u]}" style="width:50px; background:#333; color:white; border:1px solid #555; font-size:10px; padding:2px;">
                </div>
            `).join('');

            p.innerHTML = `
                <div style="font-weight:bold; color:#ffaa00; border-bottom:1px solid #444; margin-bottom:10px; padding-bottom:5px; display:flex; justify-content:space-between;">
                    <span>⚔️ Auto Recruit</span>
                    <button id="togglePauseRecruit" style="background:${estado.pausado ? '#28a745' : '#dc3545'}; color:white; border:none; padding:2px 6px; border-radius:3px; cursor:pointer; font-size:10px;">${estado.pausado ? 'RESUMIR' : 'PAUSAR'}</button>
                </div>
                <div style="margin-bottom:10px;">
                    ${htmlUnits}
                </div>
                <div style="font-size:12px; border-top:1px solid #444; padding-top:5px;">Status: <span style="color:#aaddff">${estado.status}</span></div>
            `;

            document.getElementById('togglePauseRecruit').onclick = () => { estado.pausado = !estado.pausado; atualizarUI(); };
            document.querySelectorAll('.recruit-meta').forEach(input => {
                input.onchange = (e) => {
                    estado.metas[e.target.dataset.unit] = parseInt(e.target.value);
                    localStorage.setItem('tw_recruit_metas', JSON.stringify(estado.metas));
                };
            });
        };
        atualizarUI();
    }

    async function executarRecrutamento() {
        if (estado.pausado) {
            estado.status = "Pausado";
            setTimeout(executarRecrutamento, 5000);
            return;
        }

        estado.status = "Analisando tropas...";
        
        for (let unit of UNIDADES) {
            if (estado.pausado) break;
            
            const meta = estado.metas[unit];
            if (meta <= 0) continue;

            const input = document.getElementsByName(unit)[0];
            if (!input) continue;

            let totalAtual = 0;
            const tr = input.closest('tr');
            if (tr) {
                const tds = tr.querySelectorAll('td');
                const txt = tds[2] ? tds[2].innerText.replace(/[.\s]/g, '') : "0";
                totalAtual = parseInt(txt.split('/')[0]) || 0;
            }

            const faltam = meta - totalAtual;
            if (faltam <= 0) continue;

            const maxLink = input.parentElement.querySelector('a[href*="insertUnit"]');
            const maxDisponivel = maxLink ? parseInt(maxLink.innerText.match(/\d+/)?.[0] || "0") : 0;
            const aRecrutar = Math.min(faltam, maxDisponivel);

            if (aRecrutar > 0) {
                estado.status = `Recrutando ${aRecrutar} ${unit}...`;
                input.value = aRecrutar;
                input.dispatchEvent(new Event('input', { bubbles: true }));
                input.dispatchEvent(new Event('change', { bubbles: true }));
                
                await new Promise(r => setTimeout(r, 800 + Math.random() * 1000));
                
                const btn = input.closest('form').querySelector('input[type="submit"], .btn-recruit');
                if (btn) {
                    clicarHumano(btn);
                    return; 
                }
            }
        }

        estado.status = "Fila OK ou Sem Recursos";
        setTimeout(executarRecrutamento, 15000 + Math.random() * 15000);
    }

    if (game_data.screen === 'train') {
        criarPainel();
        setTimeout(executarRecrutamento, 3000);
    }

})();
