// ==UserScript==
// @name         TW Auto-Dodge (Fuga de Tropas)
// @namespace    Violentmonkey Scripts
// @version      1.0.1
// @description  Retira as tropas da aldeia segundos antes de um ataque e cancela logo a seguir
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/game.php?*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    const COORD_ALVO = "500|500"; 
    const SEGUNDOS_PARA_FUGIR = 6;  
    const SEGUNDOS_PARA_VOLTAR = 2; 
    const DODGE_ATIVO = true;       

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
        painel.style.bottom = '290px';
        painel.style.right = '20px';
        painel.style.padding = '12px 18px';
        painel.style.backgroundColor = 'rgba(40, 15, 15, 0.9)';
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
            if (menorTempo <= 25 && menorTempo > SEGUNDOS_PARA_FUGIR && !window.location.href.includes('screen=place')) {
                estado.status = "A preparar fuga na Praça...";
                window.location.href = TribalWars.buildURL('place', {village: game_data.village.id});
            }
            if (window.location.href.includes('screen=place') && !window.location.href.includes('try=confirm')) {
                preencherFuga(menorTempo);
            }
            if (window.location.href.includes('try=confirm')) {
                confirmarFuga(menorTempo);
            }
        } else {
            estado.timer = "Nenhum";
            estado.status = "Vigilância ativa.";
        }
        render();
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
        document.querySelectorAll('.units-entry-all').forEach(a => clicarHumano(a));
        if (segundosFalta <= SEGUNDOS_PARA_FUGIR + 2) {
            estado.status = "A enviar tropas!";
            let btnSupport = document.getElementById('target_support');
            if (btnSupport) clicarHumano(btnSupport);
        }
    }

    function confirmarFuga(segundosFalta) {
        let btnConfirm = document.getElementById('troop_confirm_submit');
        if (!btnConfirm) return;
        if (segundosFalta <= SEGUNDOS_PARA_FUGIR) {
            estado.status = "FUGA EXECUTADA!";
            clicarHumano(btnConfirm);
            localStorage.setItem('tw_dodge_active', Date.now());
        }
    }

    function verificarCancelamento() {
        let dodgeStartTime = localStorage.getItem('tw_dodge_active');
        if (!dodgeStartTime) return;
        
        const diffMs = Date.now() - parseInt(dodgeStartTime);
        const targetMs = (SEGUNDOS_PARA_FUGIR + SEGUNDOS_PARA_VOLTAR) * 1000;

        if (diffMs > 120000) { 
            localStorage.removeItem('tw_dodge_active');
            return;
        }

        if (window.location.href.includes('screen=place')) {
            const commands = document.querySelectorAll('#commands_out tr.command-row');
            let targetRow = null;
            commands.forEach(row => {
                if (row.innerText.includes(COORD_ALVO)) targetRow = row;
            });

            if (targetRow) {
                const cancelLink = targetRow.querySelector('a[href*="action=cancel"]');
                if (cancelLink) {
                    if (diffMs >= targetMs) {
                        estado.status = "A cancelar! Tropas a voltar.";
                        clicarHumano(cancelLink);
                        localStorage.removeItem('tw_dodge_active');
                    } else {
                        estado.status = `A aguardar impacto... (${Math.ceil((targetMs - diffMs)/1000)}s)`;
                    }
                }
            }
        } else if (diffMs >= targetMs) {
            window.location.href = TribalWars.buildURL('place', {village: game_data.village.id});
        }
    }

    setInterval(monitorizarAtaques, 1000);
    setInterval(verificarCancelamento, 1000);
    criarPainel();

})();
