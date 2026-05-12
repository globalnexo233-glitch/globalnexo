// ==UserScript==
// @name         TW Church Manager (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.0
// @description  Gere a cobertura das tuas igrejas e identifica aldeias sem fé.
// @author       Quesalhas & Antigravity
// @match        *://*.tribalwars.com.pt/game.php?*screen=overview_villages*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // 1. CONFIGURAÇÕES
    const CONFIG = {
        RAIO_IGREJA: [null, 4, 6, 8], // Nível 1: 4 campos, N2: 6, N3: 8
        RAIO_PRIMEIRA: 6             // Primeira Igreja: 6 campos
    };

    let estado = {
        aldeias: [],
        igrejas: [],
        semFe: 0,
        status: "Analisando...",
        info: "Lendo aldeias e igrejas..."
    };

    // 2. UTILIDADES
    function calcularDistancia(x1, y1, x2, y2) {
        return Math.sqrt(Math.pow(x1 - x2, 2) + Math.pow(y1 - y2, 2));
    }

    // 3. UI - PAINEL ELITE
    function criarPainel() {
        if (document.getElementById('twEliteChurchPanel')) return;
        let p = document.createElement('div');
        p.id = 'twEliteChurchPanel';
        p.style.cssText = "position:fixed; bottom:20px; right:20px; background:rgba(20,20,20,0.9); color:white; padding:15px; border:1px solid #ffffff; border-radius:10px; z-index:10000; min-width:250px; font-family:sans-serif; box-shadow:0 0 15px rgba(0,0,0,0.5);";
        document.body.appendChild(p);

        setInterval(() => {
            p.innerHTML = `
                <div style="font-weight:bold; color:#ffffff; border-bottom:1px solid #444; margin-bottom:8px; padding-bottom:5px;">
                    ⛪ Church Manager (Elite)
                </div>
                <div style="font-size:12px;">Status: <span style="color:#aaddff">${estado.status}</span></div>
                <div style="font-size:12px;">Info: <span style="color:#ccc">${estado.info}</span></div>
                <div style="margin-top:8px; font-size:13px; background:rgba(255,0,0,0.2); padding:5px; border-radius:4px;">
                    ⚠️ Aldeias sem fé: <strong>${estado.semFe}</strong>
                </div>
            `;
        }, 1000);
    }

    // 4. LÓGICA DE ANÁLISE
    function analisarMapa() {
        // Se estivermos no modo Edifícios, podemos ler os níveis das igrejas
        if (window.location.href.includes('mode=buildings')) {
            const table = document.getElementById('buildings_table');
            if (!table) return;

            const rows = table.querySelectorAll('tr.nowrap');
            estado.aldeias = [];
            estado.igrejas = [];

            rows.forEach(row => {
                const coordMatch = row.querySelector('.quickedit-label').innerText.match(/\((\d+)\|(\d+)\)/);
                if (!coordMatch) return;

                const x = parseInt(coordMatch[1]);
                const y = parseInt(coordMatch[2]);
                const id = row.id.replace('edit_label_', '');

                const churchCell = row.querySelector('td.church');
                const firstChurchCell = row.querySelector('td.church_f');
                
                let temIgreja = false;
                let raio = 0;

                if (churchCell && churchCell.innerText.trim() !== "0") {
                    temIgreja = true;
                    raio = CONFIG.RAIO_IGREJA[parseInt(churchCell.innerText)] || 0;
                } else if (firstChurchCell && firstChurchCell.innerText.trim() !== "0") {
                    temIgreja = true;
                    raio = CONFIG.RAIO_PRIMEIRA;
                }

                estado.aldeias.push({ id, x, y, faith: false });
                if (temIgreja) {
                    estado.igrejas.push({ x, y, raio });
                }
            });

            // Calcular Fé
            estado.semFe = 0;
            estado.aldeias.forEach(aldeia => {
                let coberta = false;
                estado.igrejas.forEach(igreja => {
                    if (calcularDistancia(aldeia.x, aldeia.y, igreja.x, igreja.y) <= igreja.raio) {
                        coberta = true;
                    }
                });
                aldeia.faith = coberta;
                if (!coberta) {
                    estado.semFe++;
                    // Destacar na tabela
                    const row = document.getElementById(`edit_label_${aldeia.id}`).parentElement.parentElement;
                    row.style.backgroundColor = "rgba(255, 0, 0, 0.15)";
                }
            });

            estado.status = "Análise Concluída";
            estado.info = `Encontradas ${estado.igrejas.length} igrejas.`;
        } else {
            estado.status = "Aguardando";
            estado.info = "Vá para Visualização Geral -> Edifícios";
        }
    }

    // 5. ARRANQUE
    criarPainel();
    setTimeout(analisarMapa, 2000);

})();
