// ==UserScript==
// @name         TW WhatsApp Notifier (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.1
// @description  Recebe notificações no WhatsApp quando fores atacado.
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/game.php?*
// @grant        GM_xmlhttpRequest
// ==/UserScript==

(function () {
    'use strict';

    // 1. CONFIGURAÇÕES
    const CONFIG = {
        WEBHOOK_URL: localStorage.getItem('tw_notifier_url') || "INSERE_AQUI_A_TUA_URL",
        VERIFICAR_SEGUNDOS: 30,
        SOM_ALERTA: true
    };

    let estado = {
        ataquesAntigos: parseInt(localStorage.getItem('tw_ataques_count') || "0"),
        status: "Monitorando...",
        info: "Aguardando ataques..."
    };

    // 2. UI - PAINEL ELITE
    function criarPainel() {
        if (document.getElementById('twEliteNotifierPanel')) return;
        let p = document.createElement('div');
        p.id = 'twEliteNotifierPanel';
        p.style.cssText = "position:fixed; bottom:20px; right:20px; background:rgba(20,20,20,0.9); color:white; padding:15px; border:1px solid #25d366; border-radius:10px; z-index:10000; min-width:250px; font-family:sans-serif; box-shadow:0 0 15px rgba(0,0,0,0.5);";
        document.body.appendChild(p);

        setInterval(() => {
            p.innerHTML = `
                <div style="font-weight:bold; color:#25d366; border-bottom:1px solid #444; margin-bottom:8px; padding-bottom:5px;">
                    💬 WhatsApp Notifier
                </div>
                <div style="font-size:11px; margin-bottom:5px;">Webhook URL:</div>
                <input type="text" id="webhookUrlInput" value="${CONFIG.WEBHOOK_URL}" style="width:100%; background:#333; color:white; border:1px solid #555; padding:3px; font-size:10px; margin-bottom:10px;">
                
                <div style="font-size:12px;">Status: <span style="color:#aaddff">${estado.status}</span></div>
                <div style="font-size:11px; color:#ccc;">Ataques ativos: <strong>${estado.ataquesAntigos}</strong></div>
            `;

            document.getElementById('webhookUrlInput').onchange = (e) => {
                localStorage.setItem('tw_notifier_url', e.target.value);
                location.reload();
            };
        }, 1000);
    }

    function monitorarAtaques() {
        const incomingsElem = document.getElementById('incomings_amount');
        const count = incomingsElem ? parseInt(incomingsElem.innerText) : 0;

        if (count > estado.ataquesAntigos) {
            const novos = count - estado.ataquesAntigos;
            estado.status = "⚠️ ATAQUE DETECTADO!";
            enviarNotificacao(`🛡️ ALERTA: Recebeste ${novos} novo(s) ataque(s) no Tribal Wars! Total: ${count}`);
            
            if (CONFIG.SOM_ALERTA) {
                const audio = new Audio('https://www.myinstants.com/media/sounds/alarm.mp3');
                audio.play();
            }
        }

        estado.ataquesAntigos = count;
        localStorage.setItem('tw_ataques_count', count.toString());
    }

    function enviarNotificacao(msg) {
        if (!CONFIG.WEBHOOK_URL || CONFIG.WEBHOOK_URL.includes("INSERE_AQUI")) {
            console.log("Notificação simulada (URL não configurada): " + msg);
            return;
        }

        if (typeof GM_xmlhttpRequest !== 'undefined') {
            GM_xmlhttpRequest({
                method: "POST",
                url: CONFIG.WEBHOOK_URL,
                headers: { "Content-Type": "application/json" },
                data: JSON.stringify({ 
                    content: msg, 
                    text: msg,   
                    message: msg 
                }),
                onload: (res) => console.log("Notificação enviada!", res.status),
                onerror: (err) => {
                    fetch(CONFIG.WEBHOOK_URL + (CONFIG.WEBHOOK_URL.includes('?') ? '&' : '?') + "text=" + encodeURIComponent(msg))
                        .catch(e => console.error("Falha total no envio", e));
                }
            });
        } else {
            fetch(CONFIG.WEBHOOK_URL + (CONFIG.WEBHOOK_URL.includes('?') ? '&' : '?') + "text=" + encodeURIComponent(msg))
                .then(r => console.log("Notificação enviada via GET!"))
                .catch(e => console.error("Erro ao enviar notificação", e));
        }
    }

    criarPainel();
    setInterval(monitorarAtaques, CONFIG.VERIFICAR_SEGUNDOS * 1000);
    monitorarAtaques();

})();
