// ==UserScript==
// @name         TW Command Scheduler (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.1
// @description  Agenda ataques e apoios com precisão de milissegundos usando o relógio do servidor.
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/game.php?*screen=place*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // 1. ESTADO
    let estado = {
        targetTime: localStorage.getItem('tw_scheduler_target') || "", // Ex: "2026-05-07 08:00:00:150"
        status: "Aguardando input...",
        info: "Pronto para agendar",
        timerId: null
    };

    // 2. UTILIDADES DE TEMPO
    function getRelogioServidor() {
        return new Date(Timing.getCurrentServerTime());
    }

    // 3. UI - PAINEL ELITE
    function criarPainel() {
        if (document.getElementById('twEliteSchedulerPanel')) return;
        let p = document.createElement('div');
        p.id = 'twEliteSchedulerPanel';
        p.style.cssText = "position:fixed; bottom:20px; right:20px; background:rgba(20,20,20,0.9); color:white; padding:15px; border:1px solid #ff4444; border-radius:10px; z-index:10000; min-width:300px; font-family:sans-serif; box-shadow:0 0 15px rgba(0,0,0,0.5);";
        document.body.appendChild(p);

        setInterval(() => {
            let agora = getRelogioServidor();
            let agoraStr = agora.getHours().toString().padStart(2, '0') + ":" + 
                           agora.getMinutes().toString().padStart(2, '0') + ":" + 
                           agora.getSeconds().toString().padStart(2, '0') + ":" + 
                           agora.getMilliseconds().toString().padStart(3, '0');

            p.innerHTML = `
                <div style="font-weight:bold; color:#ff4444; border-bottom:1px solid #444; margin-bottom:8px; padding-bottom:5px;">
                    🎯 Command Scheduler (Elite)
                </div>
                <div style="font-size:12px; margin-bottom:10px;">
                    Servidor: <span style="color:#00ff00; font-family:monospace;">${agoraStr}</span>
                </div>
                <div style="font-size:11px; margin-bottom:5px;">Tempo de Chegada (YYYY-MM-DD HH:MM:SS:MS):</div>
                <input type="text" id="targetTimeInput" value="${estado.targetTime}" style="width:100%; background:#333; color:white; border:1px solid #555; padding:4px; font-size:11px; margin-bottom:10px;">
                
                <div style="display:flex; gap:5px; margin-bottom:10px;">
                    <button id="btnAgendar" style="flex:1; background:#28a745; color:white; border:none; padding:5px; border-radius:3px; cursor:pointer;">AGENDAR</button>
                    <button id="btnCancelar" style="flex:1; background:#dc3545; color:white; border:none; padding:5px; border-radius:3px; cursor:pointer;">CANCELAR</button>
                </div>

                <div style="font-size:12px;">Status: <span style="color:#aaddff">${estado.status}</span></div>
                <div style="font-size:11px; color:#ccc;">${estado.info}</div>
            `;

            document.getElementById('btnAgendar').onclick = agendar;
            document.getElementById('btnCancelar').onclick = cancelar;
            document.getElementById('targetTimeInput').onchange = (e) => {
                estado.targetTime = e.target.value;
                localStorage.setItem('tw_scheduler_target', e.target.value);
            };
        }, 100);
    }

    // 4. LÓGICA DE AGENDAMENTO
    function agendar() {
        if (!estado.targetTime) return alert("Insira o tempo de chegada!");

        const partes = estado.targetTime.split(/[ :\-]/);
        if (partes.length < 7) return alert("Formato inválido! Use: YYYY-MM-DD HH:MM:SS:MS");

        const tDate = new Date(partes[0], partes[1] - 1, partes[2], partes[3], partes[4], partes[5], partes[6]).getTime();
        const agora = Timing.getCurrentServerTime();

        if (tDate <= agora) return alert("O tempo alvo já passou!");

        estado.status = "🔥 Agendado!";
        
        if (estado.timerId) cancelAnimationFrame(estado.timerId);

        const loop = () => {
            const current = Timing.getCurrentServerTime();
            const diff = tDate - current;

            if (diff <= 25) { 
                const btnAttack = document.getElementById('troop_confirm_go') || 
                                 document.getElementById('troop_confirm_submit') ||
                                 document.querySelector('.btn-attack') ||
                                 document.querySelector('.btn-confirm-yes');
                if (btnAttack) {
                    btnAttack.click();
                    estado.status = "🚀 DISPARADO!";
                    estado.timerId = null;
                    return;
                }
            }
            
            if (estado.status === "🔥 Agendado!") {
                estado.info = `Faltam ${(diff/1000).toFixed(3)}s`;
                estado.timerId = requestAnimationFrame(loop);
            }
        };
        
        estado.timerId = requestAnimationFrame(loop);
    }

    function cancelar() {
        if (estado.timerId) cancelAnimationFrame(estado.timerId);
        estado.timerId = null;
        estado.status = "Cancelado";
        estado.info = "Pode agendar novamente";
    }

    criarPainel();

})();
