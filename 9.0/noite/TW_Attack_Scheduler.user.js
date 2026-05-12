// ==UserScript==
// @name         TW Attack Scheduler
// @namespace    https://github.com/fil7rms-gif/filrms
// @version      1.2.2
// @description  Agendador de ataques com precisão de milissegundos para Tribal Wars
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/*
// @match        *://*.tribalwars.com/*
// @match        *://*.tribalwars.net/*
// @match        *://*.tribalwars.pl/*
// @match        *://*.tribalwars.org/*
// @match        *://*.plemiona.pl/*
// @match        *://*.die-staemme.de/*
// @grant        none
// ==/UserScript==

/*
 * Changelog:
 * v1.2.2 - Corrigido erro de deteção da aba de comandos (suporte a mode=command e mode=commands).
 * v1.2.1 - Restrito o funcionamento apenas à aba de Comandos e página de Confirmação.
 * v1.2.0 - Adicionado suporte a escolha de DATA (dia/mês). Ideal para agendamento de coordenados futuros.
 * v1.1.3 - Corrigida a deteção do botão "Enviar ataque" para suporte a múltiplos mundos e versões.
 * v1.1.2 - Alargado o @match para garantir compatibilidade total com todos os navegadores e mundos.
 * v1.1.1 - Melhoria na inicialização para garantir que a UI aparece em todas as condições de carregamento.
 * v1.1.0 - Adicionado suporte a Offset (ms) para compensar lag e Modo de Teste para verificação de timing.
 */

(function () {
    'use strict';

    // Verificar se estamos na Praça de Reuniões e na aba de Comandos ou Confirmação
    const url = window.location.href;
    const isPlace = url.includes('screen=place');
    const isConfirm = url.includes('try=confirm');
    const isCommands = !url.includes('mode=') || url.includes('mode=command');

    if (!isPlace || (!isCommands && !isConfirm)) {
        return;
    }

    console.log('[TW Scheduler] Script ativo na aba de Comandos/Confirmação.');

    // Configurações
    const UI_ID = 'tw-attack-scheduler-panel';
    const STORAGE_KEY = 'tw_attack_scheduler_settings';

    // Estado
    let scheduledTime = null;
    let isArmed = false;
    let isTestMode = false;
    let animationFrameId = null;

    // Utilitários de Tempo
    const TimeUtils = {
        getServerTime: function () {
            if (typeof Timing !== 'undefined' && Timing.getCurrentServerTime) {
                return Timing.getCurrentServerTime();
            }
            const offset = (typeof Timing !== 'undefined' && Timing.offset_to_server) ? Timing.offset_to_server : 0;
            return Date.now() + offset;
        },
        formatTime: function (ms) {
            const date = new Date(ms);
            return date.toLocaleTimeString('pt-PT', { hour12: false }) + ':' + String(date.getMilliseconds()).padStart(3, '0');
        },
        formatDate: function (date) {
            return date.toISOString().split('T')[0];
        }
    };

    // UI
    function injectUI() {
        if (document.getElementById(UI_ID)) return;

        if (!document.body) {
            setTimeout(injectUI, 100);
            return;
        }

        const panel = document.createElement('div');
        panel.id = UI_ID;
        Object.assign(panel.style, {
            position: 'fixed',
            top: '100px',
            right: '20px',
            width: '320px',
            backgroundColor: 'rgba(15, 20, 30, 0.98)',
            color: '#e2e8f0',
            border: '1px solid #334155',
            borderRadius: '12px',
            padding: '24px',
            zIndex: '10000',
            boxShadow: '0 20px 50px rgba(0,0,0,0.7)',
            fontFamily: '"Segoe UI", Roboto, Helvetica, Arial, sans-serif',
            backdropFilter: 'blur(10px)',
            display: 'block'
        });

        const isConfirmPage = window.location.href.includes('try=confirm');
        const lastSettings = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');

        const now = new Date(TimeUtils.getServerTime());
        const defaultDate = TimeUtils.formatDate(now);

        panel.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; border-bottom:1px solid #1e293b; padding-bottom:12px;">
                <div style="display:flex; align-items:center; gap:8px;">
                    <span style="font-size:20px;">⚔️</span>
                    <h3 style="margin:0; font-size:16px; font-weight:600; background: linear-gradient(90deg, #818cf8, #c084fc); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">TW SCHEDULER</h3>
                </div>
                <span id="server-time-display" style="font-family:'Courier New', monospace; font-size:13px; color:#94a3b8; background:#0f172a; padding:4px 8px; border-radius:4px;">00:00:00:000</span>
            </div>
            
            ${isConfirmPage ? `
                <div style="margin-bottom:15px;">
                    <label style="display:block; font-size:11px; color:#64748b; margin-bottom:5px; font-weight:600;">DATA DO ATAQUE</label>
                    <input type="date" id="sched-date" value="${lastSettings.date || defaultDate}" style="width:100%; background:#020617; border:1px solid #1e293b; color:white; border-radius:6px; padding:8px; font-size:14px; outline:none;">
                </div>

                <div style="display:grid; grid-template-columns: repeat(4, 1fr); gap:10px; margin-bottom:15px;">
                    <div>
                        <label style="display:block; font-size:11px; color:#64748b; margin-bottom:5px; font-weight:600;">HORA</label>
                        <input type="number" id="sched-h" value="${lastSettings.h || ''}" placeholder="00" min="0" max="23" style="width:100%; background:#020617; border:1px solid #1e293b; color:white; border-radius:6px; padding:8px; text-align:center; font-size:14px; outline:none;">
                    </div>
                    <div>
                        <label style="display:block; font-size:11px; color:#64748b; margin-bottom:5px; font-weight:600;">MIN</label>
                        <input type="number" id="sched-m" value="${lastSettings.m || ''}" placeholder="00" min="0" max="59" style="width:100%; background:#020617; border:1px solid #1e293b; color:white; border-radius:6px; padding:8px; text-align:center; font-size:14px; outline:none;">
                    </div>
                    <div>
                        <label style="display:block; font-size:11px; color:#64748b; margin-bottom:5px; font-weight:600;">SEG</label>
                        <input type="number" id="sched-s" value="${lastSettings.s || ''}" placeholder="00" min="0" max="59" style="width:100%; background:#020617; border:1px solid #1e293b; color:white; border-radius:6px; padding:8px; text-align:center; font-size:14px; outline:none;">
                    </div>
                    <div>
                        <label style="display:block; font-size:11px; color:#64748b; margin-bottom:5px; font-weight:600;">MS</label>
                        <input type="number" id="sched-ms" value="${lastSettings.ms || ''}" placeholder="000" min="0" max="999" style="width:100%; background:#020617; border:1px solid #1e293b; color:white; border-radius:6px; padding:8px; text-align:center; font-size:14px; outline:none;">
                    </div>
                </div>

                <div style="margin-bottom:20px;">
                    <label style="display:block; font-size:11px; color:#64748b; margin-bottom:5px; font-weight:600;">OFFSET (MS) <span style="font-weight:normal; color:#475569;">- antecipação p/ lag</span></label>
                    <input type="number" id="sched-offset" value="${lastSettings.offset || 0}" style="width:100%; background:#020617; border:1px solid #1e293b; color:#fbbf24; border-radius:6px; padding:8px; text-align:center; font-size:14px; outline:none;">
                </div>

                <div id="countdown-display" style="text-align:center; margin-bottom:20px; font-size:20px; font-weight:700; color:#f43f5e; font-family:monospace; height:32px;">
                    --:--:--
                </div>

                <div style="display:flex; align-items:center; gap:8px; margin-bottom:15px; cursor:pointer;" id="test-mode-toggle">
                    <div id="test-checkbox" style="width:16px; height:16px; border:2px solid #6366f1; border-radius:4px; position:relative;"></div>
                    <span style="font-size:12px; color:#94a3b8;">Modo de Teste (não clica)</span>
                </div>

                <button id="btn-schedule" style="width:100%; padding:14px; background:linear-gradient(135deg, #6366f1 0%, #4f46e5 100%); color:white; border:none; border-radius:8px; cursor:pointer; font-weight:700; font-size:14px; text-transform:uppercase; letter-spacing:1px; box-shadow: 0 4px 15px rgba(99, 102, 241, 0.3); transition: transform 0.2s, box-shadow 0.2s;">
                    AGENDAR ATAQUE
                </button>
                <button id="btn-cancel" style="width:100%; margin-top:10px; padding:12px; background:transparent; color:#ef4444; border:1px solid #ef4444; border-radius:8px; cursor:pointer; font-size:13px; font-weight:600; display:none; transition: background 0.2s;">
                    CANCELAR AGENDAMENTO
                </button>
            ` : `
                <div style="text-align:center; padding:10px; background:#1e293b; border-radius:8px; border:1px dashed #475569;">
                    <p style="margin:0; font-size:13px; color:#94a3b8;">Aguardando página de confirmação...</p>
                    <p style="margin:5px 0 0 0; font-size:11px; color:#64748b;">Prepare o ataque no Ponto de Encontro para agendar.</p>
                </div>
            `}
        `;

        document.body.appendChild(panel);

        if (isConfirmPage) {
            setupEvents();
        }

        setInterval(() => {
            const display = document.getElementById('server-time-display');
            if (display) display.innerText = TimeUtils.formatTime(TimeUtils.getServerTime());
        }, 30);
    }

    function setupEvents() {
        const btnSchedule = document.getElementById('btn-schedule');
        const btnCancel = document.getElementById('btn-cancel');
        const testToggle = document.getElementById('test-mode-toggle');
        const testCheckbox = document.getElementById('test-checkbox');

        if (btnSchedule) btnSchedule.onclick = toggleArmed;
        if (btnCancel) btnCancel.onclick = cancelSchedule;

        if (testToggle) {
            testToggle.onclick = () => {
                if (isArmed) return;
                isTestMode = !isTestMode;
                testCheckbox.style.background = isTestMode ? '#6366f1' : 'transparent';
                testCheckbox.innerHTML = isTestMode ? '<span style="position:absolute; top:-2px; left:2px; color:white; font-size:12px;">✓</span>' : '';
            };
        }

        if (btnSchedule) {
            btnSchedule.onmouseenter = () => btnSchedule.style.transform = 'translateY(-2px)';
            btnSchedule.onmouseleave = () => btnSchedule.style.transform = 'translateY(0)';
        }
    }

    function toggleArmed() {
        if (isArmed) {
            cancelSchedule();
            return;
        }

        const dateVal = document.getElementById('sched-date').value;
        const h = parseInt(document.getElementById('sched-h').value) || 0;
        const m = parseInt(document.getElementById('sched-m').value) || 0;
        const s = parseInt(document.getElementById('sched-s').value) || 0;
        const ms = parseInt(document.getElementById('sched-ms').value) || 0;
        const offset = parseInt(document.getElementById('sched-offset').value) || 0;

        if (!dateVal) {
            alert('Por favor, seleciona uma data válida.');
            return;
        }

        // Salvar settings
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ date: dateVal, h, m, s, ms, offset }));

        // Criar objeto de data a partir do input de data
        const [year, month, day] = dateVal.split('-').map(Number);
        const target = new Date(year, month - 1, day, h, m, s, ms);

        const now = TimeUtils.getServerTime();

        if (target.getTime() <= now) {
            alert('A data e hora selecionadas já passaram!');
            return;
        }

        scheduledTime = target.getTime() - offset;
        isArmed = true;

        updateUIStatus(true);
        startExecutionLoop();
    }

    function cancelSchedule() {
        isArmed = false;
        scheduledTime = null;
        if (animationFrameId) {
            cancelAnimationFrame(animationFrameId);
        }
        updateUIStatus(false);
    }

    function updateUIStatus(armed) {
        const btnSchedule = document.getElementById('btn-schedule');
        const btnCancel = document.getElementById('btn-cancel');
        const countdownEl = document.getElementById('countdown-display');
        const inputs = ['sched-date', 'sched-h', 'sched-m', 'sched-s', 'sched-ms', 'sched-offset'];

        if (armed) {
            if (btnSchedule) btnSchedule.style.display = 'none';
            if (btnCancel) btnCancel.style.display = 'block';
            inputs.forEach(id => {
                const el = document.getElementById(id);
                if (el) el.disabled = true;
            });
            const toggle = document.getElementById('test-mode-toggle');
            if (toggle) toggle.style.opacity = '0.5';
        } else {
            if (btnSchedule) btnSchedule.style.display = 'block';
            if (btnCancel) btnCancel.style.display = 'none';
            if (countdownEl) {
                countdownEl.innerText = '--:--:--';
                countdownEl.style.color = '#f43f5e';
            }
            inputs.forEach(id => {
                const el = document.getElementById(id);
                if (el) el.disabled = false;
            });
            const toggle = document.getElementById('test-mode-toggle');
            if (toggle) toggle.style.opacity = '1';
        }
    }

    function startExecutionLoop() {
        const countdownEl = document.getElementById('countdown-display');

        // Procurar o botão de confirmação com vários seletores comuns
        const selectors = [
            '#troop_confirm_go',
            '.btn-confirm-yes',
            'input[type="submit"].btn-attack',
            'input[type="submit"]',
            '.troop_confirm_go',
            '#confirm_button'
        ];

        let confirmButton = null;
        for (const selector of selectors) {
            confirmButton = document.querySelector(selector);
            if (confirmButton && confirmButton.offsetParent !== null) {
                console.log(`[TW Scheduler] Botão encontrado com o seletor: ${selector}`);
                break;
            }
        }

        if (!confirmButton && !isTestMode) {
            alert('Erro: Botão de confirmação não encontrado! Por favor, verifica se estás na página correta.');
            cancelSchedule();
            return;
        }

        function loop() {
            if (!isArmed) return;

            const now = TimeUtils.getServerTime();
            const diff = scheduledTime - now;

            if (diff <= 0) {
                if (isTestMode) {
                    console.log('[TW Scheduler] TESTE: Clique simulado agora!');
                    if (countdownEl) countdownEl.innerText = "SIMULADO!";
                } else {
                    if (confirmButton) {
                        confirmButton.click();
                        console.log('[TW Scheduler] Ataque enviado!');
                    }
                    if (countdownEl) countdownEl.innerText = "LANÇADO!";
                }
                isArmed = false;
                setTimeout(cancelSchedule, 3000);
                return;
            }

            // Atualizar contagem regressiva
            if (countdownEl) {
                if (diff > 2000) {
                    const totalSeconds = Math.floor(diff / 1000);
                    const h = Math.floor(totalSeconds / 3600);
                    const m = Math.floor((totalSeconds % 3600) / 60);
                    const s = totalSeconds % 60;
                    countdownEl.innerText = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
                    countdownEl.style.color = '#f43f5e';
                } else {
                    countdownEl.innerText = (diff / 1000).toFixed(3) + 's';
                    countdownEl.style.color = '#fbbf24';
                }
            }

            animationFrameId = requestAnimationFrame(loop);
        }

        animationFrameId = requestAnimationFrame(loop);
    }

    // Inicialização mais robusta
    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        injectUI();
    } else {
        window.addEventListener('load', injectUI);
    }

})();
