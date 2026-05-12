// ==UserScript==
// @name         TW Elite License Manager
// @namespace    Violentmonkey Scripts
// @version      2.0.1
// @description  Gerenciador de Licença e Central de Comandos Elite.
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/game.php?*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // 1. CONFIGURAÇÕES
    const KEY_LICENSE = "tw_elite_license_data";
    const EXPIRY_DATE = "2026-12-31"; // Exemplo de validade longa

    function getLicenseData() {
        return JSON.parse(localStorage.getItem(KEY_LICENSE)) || {
            status: "Ativa",
            validade: EXPIRY_DATE,
            usuario: (typeof game_data !== 'undefined' ? game_data.player.name : "Membro Elite"),
            premium: true
        };
    }

    let licenseData = getLicenseData();

    // 2. UI - PAINEL DE LICENÇA (DASHBOARD HUB)
    function criarPainelLicenca() {
        if (document.getElementById('twEliteLicenseHub')) return;

        const hub = document.createElement('div');
        hub.id = 'twEliteLicenseHub';
        hub.style.cssText = "position:fixed; top:10px; left:50%; transform:translateX(-50%); background:rgba(0,0,0,0.85); border:1px solid #00ffcc; border-radius:20px; padding:5px 20px; z-index:20000; display:flex; align-items:center; gap:15px; color:white; font-family:sans-serif; box-shadow:0 0 15px rgba(0,255,204,0.4); pointer-events: none; transition: opacity 0.5s;";
        
        hub.innerHTML = `
            <div style="display:flex; align-items:center; gap:8px;">
                <span style="color:#00ffcc; font-size:18px;">💎</span>
                <span style="font-weight:bold; letter-spacing:1px; font-size:12px;">ELITE COLLECTION</span>
            </div>
            <div style="height:15px; width:1px; background:#444;"></div>
            <div style="font-size:11px;">
                STATUS: <span style="color:#00ffcc; font-weight:bold;">${licenseData.status.toUpperCase()}</span>
            </div>
            <div style="height:15px; width:1px; background:#444;"></div>
            <div style="font-size:11px;">
                VALIDADE: <span style="color:#ccc;">${licenseData.validade}</span>
            </div>
        `;

        document.body.appendChild(hub);

        setTimeout(() => {
            hub.style.opacity = "0.4";
            hub.style.pointerEvents = "auto";
            hub.onmouseover = () => hub.style.opacity = "1";
            hub.onmouseout = () => hub.style.opacity = "0.4";
        }, 5000);
    }

    window.isEliteActive = () => true;
    window.eliteVersion = "2.0 Gold";

    function iniciar() {
        if (typeof game_data === 'undefined' || !game_data.player) {
            setTimeout(iniciar, 200);
            return;
        }
        licenseData = getLicenseData(); // Atualiza com o nome real se disponível
        criarPainelLicenca();
    }

    if (document.readyState === 'complete') iniciar();
    else window.addEventListener('load', iniciar);

})();
