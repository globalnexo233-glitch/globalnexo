// ==UserScript==
// @name         TW Auto Balancer (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.0
// @description  Equilibra recursos entre todas as tuas aldeias automaticamente com simulação humana.
// @author       Quesalhas & Antigravity
// @match        *://*.tribalwars.com.pt/game.php?*screen=overview_villages&mode=prod*
// @match        *://*.tribalwars.com.pt/game.php?*screen=market&mode=send*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // 1. CONFIGURAÇÕES
    const CONFIG = {
        MARGEM_ERRO: 0.1,          // 10% de margem para considerar "equilibrado"
        RECARGA_MINUTOS: 30,      // Verifica novamente a cada 30 min
        HUMANIZACAO: {
            DIGITAR_MIN: 50,
            DIGITAR_MAX: 150,
            CLIQUE_MIN: 500,
            CLIQUE_MAX: 1500
        }
    };

    let estado = {
        status: "Iniciando...",
        info: "Lendo aldeias...",
        timer: 0,
        comandosGerados: [],
        get pausado() { return localStorage.getItem('tw_balancer_pausado') === 'true'; },
        set pausado(val) { localStorage.setItem('tw_balancer_pausado', val ? 'true' : 'false'); }
    };

    // 2. UTILIDADES
    function setStatus(s, i, t) {
        estado.status = s; if (i) estado.info = i;
        if (t !== undefined) estado.timer = t;
    }

    async function digitarHumano(input, texto) {
        input.focus();
        input.value = "";
        for (let char of texto.toString()) {
            input.value += char;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            await new Promise(r => setTimeout(r, CONFIG.HUMANIZACAO.DIGITAR_MIN + Math.random() * (CONFIG.HUMANIZACAO.DIGITAR_MAX - CONFIG.HUMANIZACAO.DIGITAR_MIN)));
        }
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
        if (document.getElementById('twEliteBalancerPanel')) return;
        let p = document.createElement('div');
        p.id = 'twEliteBalancerPanel';
        p.style.cssText = "position:fixed; bottom:20px; left:20px; background:rgba(20,20,20,0.9); color:white; padding:15px; border:1px solid #00ccff; border-radius:10px; z-index:10000; min-width:280px; font-family:sans-serif; box-shadow:0 0 15px rgba(0,0,0,0.5);";
        document.body.appendChild(p);

        setInterval(() => {
            p.innerHTML = `
                <div style="font-weight:bold; color:#00ccff; border-bottom:1px solid #444; margin-bottom:8px; padding-bottom:5px; display:flex; justify-content:space-between;">
                    <span>⚖️ Auto Balancer</span>
                    <button id="togglePauseBalancer" style="background:${estado.pausado ? '#28a745' : '#dc3545'}; color:white; border:none; padding:2px 6px; border-radius:3px; cursor:pointer; font-size:10px;">${estado.pausado ? 'RESUMIR' : 'PAUSAR'}</button>
                </div>
                <div style="font-size:12px;">Status: <span style="color:#aaddff">${estado.status}</span></div>
                <div style="font-size:12px;">Info: <span style="color:#ccc">${estado.info}</span></div>
                <div style="margin-top:8px; font-size:11px; background:rgba(0,0,0,0.3); padding:5px; border-radius:4px; max-height:100px; overflow-y:auto;" id="balancerLogs">
                    ${estado.comandosGerados.length > 0 ? `Pendentes: <b>${estado.comandosGerados.length}</b>` : 'Aguardando leitura...'}
                </div>
            `;
            document.getElementById('togglePauseBalancer').onclick = () => { estado.pausado = !estado.pausado; };
        }, 1000);
    }

    // 4. LÓGICA DE CÁLCULO (NA OVERVIEW)
    function calcularEquilibrio() {
        const rows = document.querySelectorAll('#production_table tr.nowrap');
        let dadosAldeias = [];
        let totalRec = { wood: 0, stone: 0, iron: 0 };

        rows.forEach(row => {
            const id = row.querySelector('.quickedit-vn').getAttribute('data-id');
            const coords = row.querySelector('.quickedit-label').innerText.match(/\((\d+)\|(\d+)\)/);
            const wood = parseInt(row.querySelector('span.wood').innerText.replace('.', ''));
            const stone = parseInt(row.querySelector('span.stone').innerText.replace('.', ''));
            const iron = parseInt(row.querySelector('span.iron').innerText.replace('.', ''));
            const storage = parseInt(row.querySelector('td:nth-child(5)').innerText);

            dadosAldeias.push({ id, x: coords[1], y: coords[2], wood, stone, iron, storage });
            totalRec.wood += wood; totalRec.stone += stone; totalRec.iron += iron;
        });

        const numAldeias = dadosAldeias.length;
        const media = { wood: totalRec.wood / numAldeias, stone: totalRec.stone / numAldeias, iron: totalRec.iron / numAldeias };

        let comandos = [];
        let doadores = dadosAldeias.filter(a => a.wood > media.wood * (1 + CONFIG.MARGEM_ERRO));
        let recetores = dadosAldeias.filter(a => a.wood < media.wood * (1 - CONFIG.MARGEM_ERRO));

        // Simplificação: Focar apenas no que sobra e no que falta (Lógica Gananciosa)
        doadores.forEach(d => {
            recetores.forEach(r => {
                let diffWood = Math.min(d.wood - media.wood, media.wood - r.wood);
                if (diffWood > 5000) {
                    comandos.push({ from: d.id, toX: r.x, toY: r.y, wood: Math.floor(diffWood), stone: 0, iron: 0 });
                    d.wood -= diffWood; r.wood += diffWood;
                }
            });
        });

        if (comandos.length > 0) {
            localStorage.setItem('tw_balancer_queue', JSON.stringify(comandos));
            executarProximoComando();
        } else {
            setStatus("Equilibrado", "Tudo ok!");
            setTimeout(() => location.reload(), CONFIG.RECARGA_MINUTOS * 60 * 1000);
        }
    }

    function executarProximoComando() {
        let queue = JSON.parse(localStorage.getItem('tw_balancer_queue') || "[]");
        if (queue.length === 0) {
            setStatus("Fim", "Balanceamento concluído.");
            return;
        }

        let cmd = queue[0];
        setStatus("Redirecionando", `Para aldeia ${cmd.from}`);
        window.location.href = `/game.php?village=${cmd.from}&screen=market&mode=send&target_x=${cmd.toX}&target_y=${cmd.toY}&wood=${cmd.wood}&stone=${cmd.stone}&iron=${cmd.iron}`;
    }

    // 5. LÓGICA DE ENVIO (NO MERCADO)
    async function preencherMercado() {
        const urlParams = new URLSearchParams(window.location.search);
        const wood = urlParams.get('wood');
        const x = urlParams.get('target_x');
        const y = urlParams.get('target_y');

        if (wood && x && y) {
            setStatus("Preenchendo", `Enviando para ${x}|${y}`);
            
            await digitarHumano(document.querySelector('input[name="wood"]'), wood);
            await digitarHumano(document.querySelector('input[name="x"]'), x);
            await digitarHumano(document.querySelector('input[name="y"]'), y);

            clicarHumano(document.getElementById('market_send_button'), () => {
                // Após clicar em "Enviar", o jogo vai para a confirmação
                setTimeout(() => {
                    const btnConfirm = document.querySelector('input[type="submit"].btn-confirm');
                    if (btnConfirm) {
                        clicarHumano(btnConfirm, () => {
                            // Sucesso! Remover da fila e ir para o próximo
                            let queue = JSON.parse(localStorage.getItem('tw_balancer_queue') || "[]");
                            queue.shift();
                            localStorage.setItem('tw_balancer_queue', JSON.stringify(queue));
                            setTimeout(executarProximoComando, 2000);
                        });
                    }
                }, 2000);
            });
        }
    }

    // 6. ARRANQUE
    function arrancar() {
        criarPainel();
        if (window.location.href.includes('mode=prod')) {
            calcularEquilibrio();
        } else if (window.location.href.includes('screen=market&mode=send')) {
            preencherMercado();
        }
    }

    arrancar();

})();
