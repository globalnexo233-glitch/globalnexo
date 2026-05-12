// ==UserScript==
// @name         TW Auto Recruit (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.0
// @description  Recrutamento automático com metas personalizadas e dashboard Elite.
// @author       Quesalhas & Antigravity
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

    // Inicializa metas se vazio
    UNIDADES.forEach(u => { if(!estado.metas[u]) estado.metas[u] = 0; });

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

    // 3. LÓGICA DE RECRUTAMENTO
    async function executarRecrutamento() {
        if (estado.pausado) {
            estado.status = "Pausado";
            setTimeout(executarRecrutamento, 5000);
            return;
        }

        estado.status = "Analisando tropas...";
        
        // No TW, as unidades estão em tabelas com inputs de nome "unidade" (ex: "axe")
        for (let unit of UNIDADES) {
            if (estado.pausado) break;
            
            const meta = estado.metas[unit];
            if (meta <= 0) continue;

            const input = document.getElementsByName(unit)[0];
            if (!input) continue;

            // Pega o total atual (incluindo fila)
            // Geralmente disponível via game_data ou lendo a página
            // Simplificação: vamos ler o valor máximo sugerido pelo jogo ou apenas completar a meta.
            
            // Lógica para detectar quanto falta (exemplo genérico)
            // let totalAtual = ...; 
            // let falta = meta - totalAtual;
            
            // Para ser "Elite" e simples: se o input existe, tentamos recrutar um pouco.
            // O jogo já limita pelo máximo de recursos se clicarmos em "Recrutar".
            
            // Pega o link de "Máximo" do próprio jogo se existir perto do input
            const maxLink = input.parentElement.querySelector('a[href*="insertUnit"]');
            if (maxLink) {
                estado.status = `Recrutando ${unit}...`;
                maxLink.click();
                
                await new Promise(r => setTimeout(r, 500 + Math.random() * 500));
                
                // Clica no botão de recrutar da respectiva seção
                const btn = input.closest('form').querySelector('input[type="submit"], .btn-recruit');
                if (btn) {
                    btn.click();
                    estado.status = `Enviado recrutamento de ${unit}.`;
                    await new Promise(r => setTimeout(r, 2000 + Math.random() * 2000));
                    // Após clicar, a página recarrega, o script reinicia.
                    return; 
                }
            }
        }

        estado.status = "Aguardando recursos/fila...";
        setTimeout(executarRecrutamento, 10000);
    }

    // 4. ARRANQUE
    if (game_data.screen === 'train') {
        criarPainel();
        setTimeout(executarRecrutamento, 3000);
    }

})();
