// ==UserScript==
// @name         TW Paladin Manager (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.0
// @description  Gere o teu paladino: treina, consome livros e upa habilidades automaticamente.
// @author       Quesalhas & Antigravity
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
        setTimeout(() => {
            elemento.click();
            if (callback) callback();
        }, CONFIG.HUMANIZACAO.CLIQUE_MIN + Math.random() * (CONFIG.HUMANIZACAO.CLIQUE_MAX - CONFIG.HUMANIZACAO.CLIQUE_MIN));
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

        // 1. Verificar Treino
        const btnTreinar = document.querySelector('.btn-train');
        if (btnTreinar && !document.querySelector('.statue-training-timer')) {
            setStatus("Treinando", "Iniciando novo treino...");
            clicarHumano(btnTreinar, () => {
                setTimeout(() => location.reload(), 3000);
            });
            return;
        }

        // 2. Verificar Livros (Skill Books)
        const livros = document.querySelectorAll('.skill-book-container .btn-consume');
        if (livros.length > 0) {
            setStatus("Consumindo", "Usando livro de habilidade...");
            clicarHumano(livros[0], () => {
                setTimeout(() => location.reload(), 3000);
            });
            return;
        }

        // 3. Verificar Pontos de Habilidade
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

    // 5. ARRANQUE
    function arrancar() {
        criarPainel();
        // Atraso para garantir que o DOM carregou as tabs da estátua
        setTimeout(processarPaladino, 3000);
    }

    arrancar();

})();
