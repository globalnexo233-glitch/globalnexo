// ==UserScript==
// @name         TW Command Labeler (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.0
// @description  Etiqueta ataques a chegar automaticamente com base na velocidade das unidades.
// @author       Quesalhas & Antigravity
// @match        *://*.tribalwars.com.pt/game.php?*screen=overview_villages&mode=incomings*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // 1. CONFIGURAÇÕES
    const CONFIG = {
        RECARGA_MINUTOS: 2,       // Verifica novos ataques a cada 2 min
        HUMANIZACAO: {
            CLIQUE_MIN: 500,
            CLIQUE_MAX: 1500
        }
    };

    let estado = {
        status: "Iniciando...",
        info: "Lendo ataques...",
        ataquesEtiquetados: 0,
        get pausado() { return localStorage.getItem('tw_labeler_pausado') === 'true'; },
        set pausado(val) { localStorage.setItem('tw_labeler_pausado', val ? 'true' : 'false'); }
    };

    // 2. UTILIDADES
    function setStatus(s, i) {
        estado.status = s; if (i) estado.info = i;
    }

    function clicarHumano(elemento, callback) {
        if (!elemento) return;
        setTimeout(() => {
            elemento.click();
            if (callback) callback();
        }, CONFIG.HUMANIZACAO.CLIQUE_MIN + Math.random() * (CONFIG.HUMANIZACAO.CLIQUE_MAX - CONFIG.HUMANIZACAO.CLIQUE_MIN));
    }

    // 3. UI - PAINEL ELITE
    function criarPainel() {
        if (document.getElementById('twEliteLabelerPanel')) return;
        let p = document.createElement('div');
        p.id = 'twEliteLabelerPanel';
        p.style.cssText = "position:fixed; bottom:20px; right:20px; background:rgba(20,20,20,0.9); color:white; padding:15px; border:1px solid #00ff00; border-radius:10px; z-index:10000; min-width:250px; font-family:sans-serif; box-shadow:0 0 15px rgba(0,0,0,0.5);";
        document.body.appendChild(p);

        setInterval(() => {
            p.innerHTML = `
                <div style="font-weight:bold; color:#00ff00; border-bottom:1px solid #444; margin-bottom:8px; padding-bottom:5px; display:flex; justify-content:space-between;">
                    <span>🏷️ Command Labeler</span>
                    <button id="togglePauseLabeler" style="background:${estado.pausado ? '#28a745' : '#dc3545'}; color:white; border:none; padding:2px 6px; border-radius:3px; cursor:pointer; font-size:10px;">${estado.pausado ? 'RESUMIR' : 'PAUSAR'}</button>
                </div>
                <div style="font-size:12px;">Status: <span style="color:#aaddff">${estado.status}</span></div>
                <div style="font-size:12px;">Info: <span style="color:#ccc">${estado.info}</span></div>
                <div style="margin-top:8px; font-size:13px; background:rgba(0,0,0,0.3); padding:5px; border-radius:4px;">
                    ✅ Etiquetados: <strong>${estado.ataquesEtiquetados}</strong>
                </div>
            `;
            document.getElementById('togglePauseLabeler').onclick = () => { estado.pausado = !estado.pausado; };
        }, 1000);
    }

    // 4. LÓGICA DE ETIQUETAGEM
    async function processarEtiquetagem() {
        if (estado.pausado) return;

        const incomingTable = document.getElementById('incomings_table');
        if (!incomingTable) {
            setStatus("Erro", "Tabela de ataques não encontrada.");
            return;
        }

        const rows = Array.from(incomingTable.querySelectorAll('tr.nowrap')).slice(0, 10); // Processar 10 de cada vez
        let etiquetaClicada = false;

        for (let row of rows) {
            const label = row.querySelector('.quickedit-label').innerText;
            // Se o ataque ainda se chama "Ataque" ou similar (depende da língua)
            if (label.includes('Ataque') || label.includes('Attack')) {
                const btnEdit = row.querySelector('span.quickedit-vn');
                const btnLabel = row.querySelector('input.btn-label'); // Botão padrão do jogo para rotular

                if (btnLabel) {
                    setStatus("Etiquetando", "Identificando unidade...");
                    clicarHumano(btnLabel, () => {
                        estado.ataquesEtiquetados++;
                        // Recarrega após um pequeno delay para processar o próximo
                        setTimeout(() => location.reload(), 2000);
                    });
                    etiquetaClicada = true;
                    break;
                }
            }
        }

        if (!etiquetaClicada) {
            setStatus("Concluído", "Todos os ataques etiquetados.");
            setTimeout(() => location.reload(), CONFIG.RECARGA_MINUTOS * 60 * 1000);
        }
    }

    // 5. ARRANQUE
    function arrancar() {
        criarPainel();
        setTimeout(processarEtiquetagem, 3000);
    }

    arrancar();

})();
