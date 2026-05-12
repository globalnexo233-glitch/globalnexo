// ==UserScript==
// @name         TW Auto-Dodge (Fuga de Tropas)
// @namespace    Violentmonkey Scripts
// @version      1.0
// @description  Retira as tropas da aldeia segundos antes de um ataque e cancela logo a seguir
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/game.php?*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // ========================================================================
    // CONFIGURAÇÕES
    // ========================================================================
    const COORD_ALVO = "500|500"; // Coordenada para onde as tropas fogem (muda para uma aldeia bárbara próxima)
    const SEGUNDOS_PARA_FUGIR = 6;  // Quantos segundos antes do ataque as tropas saem
    const SEGUNDOS_PARA_VOLTAR = 2; // Quantos segundos depois do ataque as tropas são canceladas
    const DODGE_ATIVO = true;       // Ligar/Desligar o script

    // ========================================================================
    // LÓGICA DO SCRIPT
    // ========================================================================
    if (!DODGE_ATIVO) return;

    let estado = {
        status: "A vigiar ataques...",
        proximoAtaque: null,
        timer: "--"
    };

    function criarPainel() {
        if (document.getElementById('twDodgePanel')) return;
        let painel = document.createElement('div');
        painel.id = 'twDodgePanel';
        painel.style.position = 'fixed';
        painel.style.bottom = '290px'; // Acima do Auto-Builder e Auto-Vendedor
        painel.style.right = '20px';
        painel.style.padding = '12px 18px';
        painel.style.backgroundColor = 'rgba(40, 15, 15, 0.9)'; // Tom avermelhado para perigo
        painel.style.color = '#fff';
        painel.style.fontSize = '14px';
        painel.style.fontFamily = 'Arial, sans-serif';
        painel.style.border = '2px solid #5a3a3a';
        painel.style.borderRadius = '8px';
        painel.style.zIndex = '99999';
        painel.style.boxShadow = '0 4px 15px rgba(0,0,0,0.6)';
        painel.style.minWidth = '250px';
        document.body.appendChild(painel);
        render();
    }

    function render() {
        let el = document.getElementById('twDodgePanel');
        if (!el) return;
        el.innerHTML = `
            <div style="font-weight: bold; font-size: 16px; margin-bottom: 8px; color: #ff5555; border-bottom: 1px solid #555; padding-bottom: 5px;">🛡️ Auto-Dodge</div>
            <div style="margin-bottom: 5px;"><strong>Status:</strong> <span style="color: #aaddff;">${estado.status}</span></div>
            <div style="margin-bottom: 5px;"><strong>Ataque em:</strong> <span style="color: #ffaa00;">${estado.timer}</span></div>
            <div style="font-size: 11px; color: #aaa;">Alvo de fuga: ${COORD_ALVO}</div>
        `;
    }

    function monitorizarAtaques() {
        // Tenta encontrar o timer de ataque no cabeçalho ou na página
        let timers = document.querySelectorAll('.nowrap .timer, #show_incoming_units .timer');
        let menorTempo = Infinity;

        timers.forEach(t => {
            let match = t.textContent.trim().match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})$/);
            if (match) {
                let h = match[1] ? parseInt(match[1]) : 0;
                let m = parseInt(match[2]);
                let s = parseInt(match[3]);
                let total = h * 3600 + m * 60 + s;
                if (total < menorTempo) menorTempo = total;
            }
        });

        if (menorTempo !== Infinity) {
            estado.timer = `${Math.floor(menorTempo/60)}m ${menorTempo%60}s`;
            
            // FASE 1: Ir para a Praça de Reunião quando faltarem 20-30 segundos
            if (menorTempo <= 25 && menorTempo > SEGUNDOS_PARA_FUGIR && !window.location.href.includes('screen=place')) {
                estado.status = "A preparar fuga na Praça...";
                window.location.href = TribalWars.buildURL('place', {village: game_data.village.id});
            }

            // FASE 2: Na praça, preencher as tropas e a coordenada
            if (window.location.href.includes('screen=place') && !window.location.href.includes('try=confirm')) {
                preencherFuga(menorTempo);
            }

            // FASE 3: No ecrã de confirmação, clicar em confirmar no segundo exato
            if (window.location.href.includes('try=confirm')) {
                confirmarFuga(menorTempo);
            }

        } else {
            estado.timer = "Nenhum";
            estado.status = "Vigilância ativa.";
        }
        render();
    }

    function preencherFuga(segundosFalta) {
        if (segundosFalta > 15) {
            estado.status = "A aguardar o momento...";
            return;
        }

        let inputCoord = document.querySelector('input.target-input-field');
        if (inputCoord && inputCoord.value !== COORD_ALVO) {
            inputCoord.value = COORD_ALVO;
            inputCoord.dispatchEvent(new Event('input', { bubbles: true }));
        }

        // Clicar em "Todas as tropas" (os links de unidades do TW)
        document.querySelectorAll('.units-entry-all').forEach(a => a.click());

        if (segundosFalta <= SEGUNDOS_PARA_FUGIR + 2) {
            estado.status = "A enviar tropas!";
            let btnSupport = document.getElementById('target_support');
            if (btnSupport) btnSupport.click();
        }
    }

    function confirmarFuga(segundosFalta) {
        let btnConfirm = document.getElementById('troop_confirm_submit');
        if (!btnConfirm) return;

        if (segundosFalta <= SEGUNDOS_PARA_FUGIR) {
            estado.status = "FUGA EXECUTADA!";
            btnConfirm.click();
            
            // Após confirmar, vamos precisar de cancelar.
            // O TW redireciona para a praça, onde o comando aparece no topo.
            localStorage.setItem('tw_dodge_active', Date.now());
        }
    }

    function verificarCancelamento() {
        let dodgeStartTime = localStorage.getItem('tw_dodge_active');
        if (!dodgeStartTime) return;

        // Se passaram mais de 2 minutos, limpamos (segurança)
        if (Date.now() - parseInt(dodgeStartTime) > 120000) {
            localStorage.removeItem('tw_dodge_active');
            return;
        }

        // Se estamos na praça, procurar o comando de "Apoio" e cancelar
        if (window.location.href.includes('screen=place')) {
            let cancelLinks = document.querySelectorAll('a[href*="action=cancel"]');
            if (cancelLinks.length > 0) {
                estado.status = "A aguardar impacto para cancelar...";
                
                // Esperamos o tempo do impacto + margem de segurança
                setTimeout(() => {
                    estado.status = "A cancelar! Tropas a voltar.";
                    cancelLinks[0].click();
                    localStorage.removeItem('tw_dodge_active');
                }, (SEGUNDOS_PARA_FUGIR + SEGUNDOS_PARA_VOLTAR) * 1000);
            }
        }
    }

    // Loop principal
    setInterval(monitorizarAtaques, 1000);
    setInterval(verificarCancelamento, 1000);
    criarPainel();

})();
