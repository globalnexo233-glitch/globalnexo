// ==UserScript==
// @name         TW Paladin Manager (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.1
// @description  Gere o teu paladino: treina, consome livros e upa habilidades automaticamente.
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/game.php?*screen=statue*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // 1. CONFIGURAÇÕES
    const CONFIG = {
        RECARGA_MINUTOS: 60,      // Verifica a cada 1h
        PRIORIDADE_SKILLS: ['offense', 'defense', 'utility'], // Ordem de preferência para livros
        HUMANIZACAO: {
            CLIQUE_MIN: 800,
            CLIQUE_MAX: 2000
        }
    };

    let estado = {
        status: "Iniciando...",
        info: "Lendo dados do Paladino...",
        timer: 0,
        get pausado() { return localStorage.getItem('tw_paladin_pausado') === 'true'; },
        set pausado(val) { localStorage.setItem('tw_paladin_pausado', val ? 'true' : 'false'); }
    };

    // 2. UTILIDADES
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

    // 3. UI - PAINEL ELITE
    function criarPainel() {
        if (document.getElementById('twElitePaladinPanel')) return;
        let p = document.createElement('div');
        p.id = 'twElitePaladinPanel';
        p.style.cssText = "position:fixed; bottom:20px; right:20px; background:rgba(20,20,20,0.9); color:white; padding:15px; border:1px solid #ffaa00; border-radius:10px; z-index:10000; min-width:250px; font-family:sans-serif; box-shadow:0 0 15px rgba(0,0,0,0.5);";
        document.body.appendChild(p);

        setInterval(() => {
            p.innerHTML = `
                <div style="font-weight:bold; color:#ffaa00; border-bottom:1px solid #444; margin-bottom:8px; padding-bottom:5px; display:flex; justify-content:space-between;">
                    <span>🛡️ Paladin Manager</span>
                    <button id="togglePausePaladin" style="background:${estado.pausado ? '#28a745' : '#dc3545'}; color:white; border:none; padding:2px 6px; border-radius:3px; cursor:pointer; font-size:10px;">${estado.pausado ? 'RESUMIR' : 'PAUSAR'}</button>
                </div>
                <div style="font-size:12px;">Status: <span style="color:#aaddff">${estado.status}</span></div>
                <div style="font-size:12px;">Info: <span style="color:#ccc">${estado.info}</span></div>
            `;
            document.getElementById('togglePausePaladin').onclick = () => { estado.pausado = !estado.pausado; };
        }, 1000);
    }

    // 4. LÓGICA DE GESTÃO
    async function processarPaladino() {
        if (estado.pausado) return;

        const btnTreinar = document.querySelector('.btn-train');
        if (btnTreinar && !document.querySelector('.statue-training-timer')) {
            setStatus("Treinando", "Iniciando novo treino...");
            clicarHumano(btnTreinar, () => {
                setTimeout(() => location.reload(), 3000);
            });
            return;
        }

        const livros = document.querySelectorAll('.skill-book-container .btn-consume');
        if (livros.length > 0) {
            setStatus("Consumindo", "Usando livro de habilidade...");
            clicarHumano(livros[0], () => {
                setTimeout(() => location.reload(), 3000);
            });
            return;
        }

        const btnUpar = document.querySelector('.btn-upgrade-skill');
        if (btnUpar) {
            setStatus("Upando", "Atribuindo pontos de habilidade...");
            clicarHumano(btnUpar, () => {
                setTimeout(() => location.reload(), 3000);
            });
            return;
        }

        setStatus("Ocioso", "Tudo em dia.");
        setTimeout(() => location.reload(), CONFIG.RECARGA_MINUTOS * 60 * 1000);
    }

    criarPainel();
    setTimeout(processarPaladino, 3000);

})();
