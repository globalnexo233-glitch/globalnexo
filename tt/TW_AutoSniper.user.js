// ==UserScript==
// @name         TW Auto-Sniper
// @namespace    Violentmonkey Scripts
// @version      1.0
// @description  Clica no botão de enviar ataque/apoio no milissegundo exato para snipar
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/game.php?*screen=place&try=confirm*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    if (!window.location.href.includes("try=confirm")) return;
    if (typeof Timing === 'undefined') return; // Precisamos do relógio do jogo

    // O tempo que a net demora a enviar o pedido para o servidor da InnoGames (Ajustado p/ Net Rápida)
    const OFFSET_REDE_MS = 50; 

    // Extrair duração da viagem
    let duracaoSegundos = 0;
    let tds = document.querySelectorAll('#command-data-form table.vis td');
    for (let i = 0; i < tds.length; i++) {
        if (tds[i].innerText.includes('Duração') || tds[i].innerText.includes('Duração da viagem')) {
            let tempoTexto = tds[i+1].innerText.trim();
            let match = tempoTexto.match(/(\d{1,2}):(\d{2}):(\d{2})/);
            if (match) {
                duracaoSegundos = parseInt(match[1]) * 3600 + parseInt(match[2]) * 60 + parseInt(match[3]);
            }
            break;
        }
    }

    if (duracaoSegundos === 0) {
        console.log("[Auto-Sniper] Erro: Não foi possível ler a duração da viagem.");
        return;
    }

    function criarPainel() {
        let painel = document.createElement('div');
        painel.style.backgroundColor = 'rgba(20, 20, 40, 0.95)';
        painel.style.color = '#fff';
        painel.style.padding = '15px';
        painel.style.border = '2px solid #5555ff';
        painel.style.borderRadius = '8px';
        painel.style.marginTop = '15px';
        painel.style.fontFamily = 'Arial';
        painel.style.textAlign = 'center';

        let html = `<div style="font-weight:bold; font-size:16px; margin-bottom:10px; color:#55aaff;">🎯 TW Auto-Sniper</div>`;
        
        html += `<div style="margin-bottom:10px; font-size:12px;">Duração da viagem detetada: <strong>${formatTime(duracaoSegundos)}</strong></div>`;
        
        html += `<div style="margin-bottom:10px;">
                    Hora de <strong>CHEGADA</strong> que pretendes:<br>
                    <input type="text" id="snipe_target" placeholder="Ex: 14:30:45:150" style="padding:5px; text-align:center; font-size:14px; font-weight:bold; width:150px; margin-top:5px; background:#222; color:#fff; border:1px solid #777;">
                 </div>`;
        
        html += `<div style="margin-bottom:10px;">
                    Hora de <strong>ENVIO</strong> necessária:<br>
                    <span id="snipe_send_time" style="font-size:16px; font-weight:bold; color:#ffcc00;">--:--:--:---</span>
                 </div>`;

        html += `<div>
                    <button id="btn_arm_snipe" style="padding:10px 20px; font-weight:bold; cursor:pointer; background:#44ff44; color:#000; border:none; border-radius:4px; font-size:14px;">
                        ARMAR SNIPER
                    </button>
                    <button id="btn_cancel_snipe" style="padding:10px 20px; font-weight:bold; cursor:pointer; background:#ff4444; color:#000; border:none; border-radius:4px; font-size:14px; display:none;">
                        CANCELAR
                    </button>
                 </div>`;
                 
        html += `<div id="snipe_status" style="margin-top:10px; font-size:14px; font-weight:bold; color:#ff4444;"></div>`;

        painel.innerHTML = html;

        let container = document.getElementById('command-data-form');
        if (container) {
            container.parentNode.insertBefore(painel, container.nextSibling);
        }

        // Eventos
        let inputTarget = document.getElementById('snipe_target');
        inputTarget.addEventListener('input', calcularHoraEnvio);

        document.getElementById('btn_arm_snipe').addEventListener('click', armarSniper);
        document.getElementById('btn_cancel_snipe').addEventListener('click', cancelarSniper);
    }

    function formatTime(segs) {
        let h = Math.floor(segs / 3600);
        let m = Math.floor((segs % 3600) / 60);
        let s = segs % 60;
        return `${h < 10 ? '0':''}${h}:${m < 10 ? '0':''}${m}:${s < 10 ? '0':''}${s}`;
    }

    let targetSendTimeMS = 0;
    let snipeLoopId = null;

    function calcularHoraEnvio() {
        let targetText = document.getElementById('snipe_target').value.trim();
        // Permite "14:30:45:150" ou "14:30:45.150" ou apenas "14:30:45"
        let match = targetText.match(/(\d{1,2}):(\d{1,2}):(\d{1,2})(?:[:.](\d{1,3}))?/);
        if (match) {
            let h = parseInt(match[1]);
            let m = parseInt(match[2]);
            let s = parseInt(match[3]);
            let ms = parseInt(match[4] || "0"); // Se não puser os ms, assume 0

            // Obter timestamp base do dia de hoje no servidor
            let serverTime = new Date(Timing.getCurrentServerTime());
            let targetDate = new Date(serverTime.getFullYear(), serverTime.getMonth(), serverTime.getDate(), h, m, s, ms);
            
            // Se a hora alvo já passou hoje, significa que é para amanhã
            if (targetDate.getTime() < serverTime.getTime() && (serverTime.getTime() - targetDate.getTime() > 12 * 3600000)) {
                targetDate.setDate(targetDate.getDate() + 1);
            }

            // Subtrair a duração da viagem para descobrir a hora exata de envio
            targetSendTimeMS = targetDate.getTime() - (duracaoSegundos * 1000);

            let sendDate = new Date(targetSendTimeMS);
            
            let sh = sendDate.getHours().toString().padStart(2, '0');
            let sm = sendDate.getMinutes().toString().padStart(2, '0');
            let ss = sendDate.getSeconds().toString().padStart(2, '0');
            let sms = sendDate.getMilliseconds().toString().padStart(3, '0');

            document.getElementById('snipe_send_time').innerText = `${sh}:${sm}:${ss}:${sms}`;
            document.getElementById('snipe_send_time').style.color = '#00ff00';
            return true;
        } else {
            document.getElementById('snipe_send_time').innerText = "Formato inválido!";
            document.getElementById('snipe_send_time').style.color = '#ff4444';
            targetSendTimeMS = 0;
            return false;
        }
    }

    function armarSniper(e) {
        e.preventDefault();
        if (!calcularHoraEnvio() || targetSendTimeMS === 0) {
            alert("Insere uma hora de chegada válida no formato HH:MM:SS:ms");
            return;
        }

        let tempoFalta = targetSendTimeMS - Timing.getCurrentServerTime();
        if (tempoFalta < 0) {
            alert("A hora de envio calculada já passou!");
            return;
        }

        document.getElementById('snipe_target').disabled = true;
        document.getElementById('btn_arm_snipe').style.display = 'none';
        document.getElementById('btn_cancel_snipe').style.display = 'inline-block';
        
        iniciarLoop();
    }

    function cancelarSniper(e) {
        e.preventDefault();
        cancelAnimationFrame(snipeLoopId);
        document.getElementById('snipe_target').disabled = false;
        document.getElementById('btn_arm_snipe').style.display = 'inline-block';
        document.getElementById('btn_cancel_snipe').style.display = 'none';
        document.getElementById('snipe_status').innerText = "";
    }

    function iniciarLoop() {
        let currentTime = Timing.getCurrentServerTime();
        let diff = targetSendTimeMS - currentTime - OFFSET_REDE_MS;

        if (diff <= 0) {
            // CHEGOU A HORA! DISPARAR!
            document.getElementById('snipe_status').innerText = "DISPARADO!";
            document.getElementById('snipe_status').style.color = '#00ff00';
            
            // Suporte para vários IDs/classes do botão no Tribal Wars
            let btn = document.getElementById('troop_confirm_submit') || 
                      document.querySelector('.btn-attack') || 
                      document.querySelector('#troop_confirm_go');
                      
            if (btn) btn.click();
            else console.log("[Auto-Sniper] ERRO: Botão de enviar não encontrado!");
            return;
        }

        let segsFalta = (diff / 1000).toFixed(3);
        document.getElementById('snipe_status').innerText = `A aguardar disparo... Faltam ${segsFalta}s`;

        snipeLoopId = requestAnimationFrame(iniciarLoop);
    }

    criarPainel();

})();
