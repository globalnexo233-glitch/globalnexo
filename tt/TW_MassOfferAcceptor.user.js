// ==UserScript==
// @name         TW Mass Offer Acceptor (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.0
// @description  Aceita ofertas no mercado automaticamente com simulação humana e rácio inteligente.
// @author       Quesalhas & Antigravity
// @match        *://*.tribalwars.com.pt/game.php?*screen=market&mode=other_offer*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // 1. CONFIGURAÇÕES
    const CONFIG = {
        MAX_RATIO: 1.0,           // Aceita apenas ofertas com rácio até 1:1
        RECARGA_MINUTOS: 15,      // Verifica novas ofertas a cada 15 min
        HUMANIZACAO: {
            CLIQUE_MIN: 400,
            CLIQUE_MAX: 1200
        },
        DORMIR: { inicio: 1, fim: 7 }
    };

    let estado = {
        status: "A iniciar...",
        info: "Motor v1.0",
        timer: 0,
        ofertasAceitas: 0,
        get pausado() { return localStorage.getItem('tw_mass_acceptor_pausado') === 'true'; },
        set pausado(val) { localStorage.setItem('tw_mass_acceptor_pausado', val ? 'true' : 'false'); }
    };

    // 2. UTILIDADES HUMANAS
    function clicarHumano(elemento, callback) {
        if (!elemento) return;
        const rect = elemento.getBoundingClientRect();
        const x = rect.left + (rect.width * 0.3) + Math.random() * (rect.width * 0.4);
        const y = rect.top + (rect.height * 0.3) + Math.random() * (rect.height * 0.4);
        const evtOptions = { bubbles: true, clientX: x, clientY: y };

        elemento.dispatchEvent(new MouseEvent('mouseenter', evtOptions));
        setTimeout(() => {
            elemento.dispatchEvent(new MouseEvent('mousedown', evtOptions));
            setTimeout(() => {
                elemento.dispatchEvent(new MouseEvent('mouseup', evtOptions));
                elemento.click();
                if (callback) callback();
            }, 50 + Math.random() * 100);
        }, CONFIG.HUMANIZACAO.CLIQUE_MIN + Math.random() * (CONFIG.HUMANIZACAO.CLIQUE_MAX - CONFIG.HUMANIZACAO.CLIQUE_MIN));
    }

    function setStatus(s, i, t) {
        estado.status = s; if (i) estado.info = i;
        if (t !== undefined) estado.timer = t;
    }

    // 3. UI - PAINEL ELITE
    function criarPainel() {
        if (document.getElementById('twEliteAcceptorPanel')) return;
        let p = document.createElement('div');
        p.id = 'twEliteAcceptorPanel';
        p.style.cssText = "position:fixed; bottom:20px; right:20px; background:rgba(20,20,20,0.9); color:white; padding:15px; border:1px solid #ffcc00; border-radius:10px; z-index:10000; min-width:250px; font-family:sans-serif; box-shadow:0 0 15px rgba(0,0,0,0.5);";
        document.body.appendChild(p);

        setInterval(() => {
            if (!estado.pausado && estado.timer > 0) estado.timer--;
            p.innerHTML = `
                <div style="font-weight:bold; color:#ffcc00; border-bottom:1px solid #444; margin-bottom:8px; padding-bottom:5px; display:flex; justify-content:space-between;">
                    <span>🛡️ Mass Offer Acceptor</span>
                    <button id="togglePause" style="background:${estado.pausado ? '#28a745' : '#dc3545'}; color:white; border:none; padding:2px 6px; border-radius:3px; cursor:pointer; font-size:10px;">${estado.pausado ? 'RESUMIR' : 'PAUSAR'}</button>
                </div>
                <div style="font-size:12px;">Status: <span style="color:#aaddff">${estado.pausado ? 'Pausado' : estado.status}</span></div>
                <div style="font-size:12px;">Info: <span style="color:#ccc">${estado.info}</span></div>
                <div style="margin-top:8px; font-size:13px; background:rgba(0,0,0,0.3); padding:5px; border-radius:4px;">
                    🎯 Ofertas Aceites: <strong>${estado.ofertasAceitas}</strong><br>
                    ⏳ Próxima Ação: <strong>${estado.timer}s</strong>
                </div>
            `;
            document.getElementById('togglePause').onclick = () => { estado.pausado = !estado.pausado; };
        }, 1000);
    }

    // 4. LÓGICA PRINCIPAL
    async function processarOfertas() {
        if (estado.pausado) return;
        
        // Verificar se estamos no Mercado -> Outras Ofertas
        if (!window.location.href.includes('mode=other_offer')) {
            setStatus("Navegação", "A ir para o mercado...");
            setTimeout(() => { window.location.href = window.location.href.replace('mode=basic', 'mode=other_offer').replace('screen=market', 'screen=market&mode=other_offer'); }, 2000);
            return;
        }

        const linhas = document.querySelectorAll('#ot_table tr.exchange-entry');
        if (linhas.length === 0) {
            setStatus("A aguardar", `Sem ofertas. Próximo check em ${CONFIG.RECARGA_MINUTOS}m`);
            setTimeout(() => location.reload(), CONFIG.RECARGA_MINUTOS * 60 * 1000);
            return;
        }

        for (let linha of linhas) {
            if (estado.pausado) break;

            // Extrair rácio
            const ratioEl = linha.querySelector('td:nth-child(4)');
            const ratio = parseFloat(ratioEl ? ratioEl.innerText.replace(',', '.') : "99");

            if (ratio <= CONFIG.MAX_RATIO) {
                const btnAceitar = linha.querySelector('a.btn-instant-free, input.btn-accept, a.btn');
                if (btnAceitar && !btnAceitar.classList.contains('btn-disabled')) {
                    setStatus("A aceitar", "Oferta com rácio " + ratio);
                    clicarHumano(btnAceitar);
                    estado.ofertasAceitas++;
                    
                    // Esperar um pouco entre aceitações
                    await new Promise(r => setTimeout(r, 2000 + Math.random() * 2000));
                    
                    // Se houver popup de confirmação (algumas versões do jogo têm)
                    const btnConfirm = document.querySelector('.popup_box .btn-confirm, .popup_box input[type="submit"]');
                    if (btnConfirm) clicarHumano(btnConfirm);
                    
                    // Recarregar após aceitar algumas para atualizar recursos
                    if (estado.ofertasAceitas % 5 === 0) {
                        setStatus("A atualizar", "Recarregando recursos...");
                        setTimeout(() => location.reload(), 3000);
                        return;
                    }
                }
            }
        }

        setStatus("Concluído", "Todas as ofertas processadas.");
        estado.timer = CONFIG.RECARGA_MINUTOS * 60;
        setTimeout(() => location.reload(), CONFIG.RECARGA_MINUTOS * 60 * 1000);
    }

    // 5. ARRANQUE
    function arrancar() {
        const agora = new Date();
        const hora = agora.getHours();
        if (hora >= CONFIG.DORMIR.inicio && hora < CONFIG.DORMIR.fim) {
            setStatus("🌙 A dormir", "Protocolo de segurança noturno");
            setTimeout(() => location.reload(), 30 * 60 * 1000);
            return;
        }

        criarPainel();
        setTimeout(processarOfertas, 3000);
    }

    arrancar();

})();
