// ==UserScript==
// @name         Quesalhas ACC Manager
// @namespace    Violentmonkey Scripts
// @version      2.8.0
// @description  Professional Account Manager created by quesalhas. Includes Custom Build Strategy, Recruiter, Farm, Scavenge, and Dodge.
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/game.php?*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // 1. GESTOR DE CONFIGURAÇÕES
    const DEFAULT_CONFIG = {
        DORMIR: { inicio: 1, fim: 7 },
        BUILDER: { ativo: true, usar_fixa: true },
        RECRUTADOR: { ativo: true, lote: 25 },
        FARM: { ativo: true },
        BUSCAS: { ativo: true, limite_tempo: '04:00:00' },
        DODGE: { ativo: true, coord: "500|500", segundos_fuga: 6 },
        SESSAO: { ativo: true, max_horas: 3, pausa_minutos: 45 },
        LIMITES_REC: { spear: 0, sword: 0, axe: 0, archer: 0, spy: 0, light: 0, marcher: 0, heavy: 0, ram: 0, catapult: 0 },
        BUILD_ORDER: [["main", 5], ["wood", 5], ["stone", 5], ["iron", 5], ["storage", 3], ["farm", 3]]
    };

    let CONFIG = JSON.parse(localStorage.getItem('tw_ultimate_config')) || DEFAULT_CONFIG;

    function salvarConfig(novaConfig) {
        CONFIG = Object.assign({}, CONFIG, novaConfig);
        localStorage.setItem('tw_ultimate_config', JSON.stringify(CONFIG));
    }

    let estado = {
        status: "A iniciar...", info: "Motor V2.8.0",
        timer: 0, proximo: "A analisar...", ultimaAcao: "Nenhuma",
        logAnalise: "A aguardar arranque...",
        ataqueAlerta: false,
        inicioSessao: Date.now(),
        get fadiga() {
            const horas = (Date.now() - this.inicioSessao) / 3600000;
            return Math.min(2, 1 + (horas * 0.15)); // Aumenta o tempo em até 100% após várias horas
        },
        get pausado() { return localStorage.getItem('tw_ultimate_pausado') === 'true'; },
        set pausado(val) { localStorage.setItem('tw_ultimate_pausado', val ? 'true' : 'false'); }
    };

    const NOMES_PT = {
        'main': 'Edifício Principal', 'wood': 'Bosque', 'stone': 'Poço de Argila', 'iron': 'Mina de Ferro',
        'farm': 'Fazenda', 'storage': 'Armazém', 'barracks': 'Quartel', 'smith': 'Ferreiro',
        'stable': 'Estábulo', 'wall': 'Muralha', 'market': 'Mercado', 'academy': 'Academia',
        'statue': 'Estátua', 'hide': 'Esconderijo', 'garage': 'Oficina'
    };

    const BUILD_ORDER_FIXA = [
        ['main', 1], ['wood', 1], ['stone', 1], ['iron', 1],
        ['wood', 2], ['stone', 2], ['iron', 2],
        ['main', 2], ['main', 3],
        ['barracks', 1],
        ['wood', 3], ['stone', 3], ['iron', 3],
        ['storage', 2], ['farm', 2],
        ['wood', 4], ['stone', 4], ['iron', 4],
        ['wood', 5], ['stone', 5], ['iron', 5],
        ['main', 4], ['main', 5],
        ['barracks', 2], ['barracks', 3],
        ['storage', 3], ['farm', 3],
        ['wood', 6], ['stone', 6], ['iron', 6],
        ['wall', 1],
        ['hide', 1], ['hide', 2], ['hide', 3], ['hide', 4], ['hide', 5],
        ['main', 6], ['main', 7],
        ['barracks', 4], ['barracks', 5],
        ['smith', 1],
        ['wood', 7], ['stone', 7], ['iron', 7],
        ['wood', 8], ['stone', 8], ['iron', 8],
        ['wood', 9], ['stone', 9], ['iron', 9],
        ['wood', 10], ['stone', 10], ['iron', 10],
        ['storage', 4], ['storage', 5],
        ['farm', 4], ['farm', 5],
        ['main', 8], ['main', 9], ['main', 10],
        ['smith', 2], ['smith', 3], ['smith', 4], ['smith', 5],
        ['stable', 1],
        ['market', 1],
        ['statue', 1],
        ['wood', 11], ['stone', 11], ['iron', 11],
        ['wood', 12], ['stone', 12], ['iron', 12],
        ['wood', 13], ['stone', 13], ['iron', 13],
        ['wood', 14], ['stone', 14], ['iron', 14],
        ['wood', 15], ['stone', 15], ['iron', 15],
        ['farm', 6], ['farm', 7], ['farm', 8], ['farm', 9], ['farm', 10],
        ['storage', 6], ['storage', 7], ['storage', 8], ['storage', 9], ['storage', 10],
        ['stable', 2], ['stable', 3], ['stable', 4], ['stable', 5],
        ['main', 11], ['main', 12], ['main', 13], ['main', 14], ['main', 15],
        ['barracks', 6], ['barracks', 7], ['barracks', 8], ['barracks', 9], ['barracks', 10],
        ['wall', 2], ['wall', 3], ['wall', 4], ['wall', 5], ['wall', 6], ['wall', 7], ['wall', 8], ['wall', 9], ['wall', 10],
        ['wood', 16], ['stone', 16], ['iron', 16],
        ['wood', 17], ['stone', 17], ['iron', 17],
        ['wood', 18], ['stone', 18], ['iron', 18],
        ['wood', 19], ['stone', 19], ['iron', 19],
        ['wood', 20], ['stone', 20], ['iron', 20],
        ['farm', 11], ['farm', 12], ['farm', 13], ['farm', 14], ['farm', 15],
        ['storage', 11], ['storage', 12], ['storage', 13], ['storage', 14], ['storage', 15],
        ['main', 16], ['main', 17], ['main', 18], ['main', 19], ['main', 20],
        ['smith', 6], ['smith', 7], ['smith', 8], ['smith', 9], ['smith', 10],
        ['smith', 11], ['smith', 12], ['smith', 13], ['smith', 14], ['smith', 15],
        ['market', 2], ['market', 3], ['market', 4], ['market', 5],
        ['stable', 6], ['stable', 7], ['stable', 8], ['stable', 9], ['stable', 10],
        ['garage', 1],
        ['smith', 16], ['smith', 17], ['smith', 18], ['smith', 19], ['smith', 20],
        ['academy', 1],
        ['wood', 21], ['stone', 21], ['iron', 21],
        ['wood', 22], ['stone', 22], ['iron', 22],
        ['wood', 23], ['stone', 23], ['iron', 23],
        ['wood', 24], ['stone', 24], ['iron', 24],
        ['wood', 25], ['stone', 25], ['iron', 25],
        ['farm', 16], ['farm', 17], ['farm', 18], ['farm', 19], ['farm', 20],
        ['storage', 16], ['storage', 17], ['storage', 18], ['storage', 19], ['storage', 20],
        ['barracks', 11], ['barracks', 12], ['barracks', 13], ['barracks', 14], ['barracks', 15],
        ['barracks', 16], ['barracks', 17], ['barracks', 18], ['barracks', 19], ['barracks', 20],
        ['stable', 11], ['stable', 12], ['stable', 13], ['stable', 14], ['stable', 15],
        ['wall', 11], ['wall', 12], ['wall', 13], ['wall', 14], ['wall', 15],
        ['market', 6], ['market', 7], ['market', 8], ['market', 9], ['market', 10],
        ['market', 11], ['market', 12], ['market', 13], ['market', 14], ['market', 15],
        ['garage', 2], ['garage', 3], ['garage', 4], ['garage', 5],
        ['wood', 26], ['stone', 26], ['iron', 26],
        ['wood', 27], ['stone', 27], ['iron', 27],
        ['wood', 28], ['stone', 28], ['iron', 28],
        ['wood', 29], ['stone', 29], ['iron', 29],
        ['wood', 30], ['stone', 30], ['iron', 30],
        ['storage', 21], ['storage', 22], ['storage', 23], ['storage', 24], ['storage', 25],
        ['storage', 26], ['storage', 27], ['storage', 28], ['storage', 29], ['storage', 30],
        ['farm', 21], ['farm', 22], ['farm', 23], ['farm', 24], ['farm', 25],
        ['farm', 26], ['farm', 27], ['farm', 28], ['farm', 29], ['farm', 30],
        ['barracks', 21], ['barracks', 22], ['barracks', 23], ['barracks', 24], ['barracks', 25],
        ['stable', 16], ['stable', 17], ['stable', 18], ['stable', 19], ['stable', 20],
        ['garage', 6], ['garage', 7], ['garage', 8], ['garage', 9], ['garage', 10],
        ['market', 16], ['market', 17], ['market', 18], ['market', 19], ['market', 20],
        ['wall', 16], ['wall', 17], ['wall', 18], ['wall', 19], ['wall', 20]
    ];

    // 2. UTILIDADES
    function clicarHumano(elemento, callback) {
        if (!elemento) return;
        const rect = elemento.getBoundingClientRect();
        const x = rect.left + (rect.width * 0.2) + Math.random() * (rect.width * 0.6);
        const y = rect.top + (rect.height * 0.2) + Math.random() * (rect.height * 0.6);
        const evtOptions = { bubbles: true, clientX: x, clientY: y };

        // Simular Hesitação (Hover)
        elemento.dispatchEvent(new MouseEvent('mouseenter', evtOptions));

        setTimeout(() => {
            elemento.dispatchEvent(new MouseEvent('mousedown', evtOptions));
            setTimeout(() => {
                elemento.dispatchEvent(new MouseEvent('mouseup', evtOptions));
                elemento.click();
                if (callback) callback();
            }, 30 + Math.random() * 60);
        }, 150 + Math.random() * 400 * estado.fadiga);
    }

    async function digitarHumano(elemento, texto) {
        if (!elemento) return;
        elemento.focus();
        elemento.value = "";
        const str = String(texto);
        for (let i = 0; i < str.length; i++) {
            const char = str[i];
            const opts = { bubbles: true, key: char, charCode: char.charCodeAt(0) };
            elemento.dispatchEvent(new KeyboardEvent('keydown', opts));
            elemento.dispatchEvent(new KeyboardEvent('keypress', opts));
            elemento.value += char;
            elemento.dispatchEvent(new KeyboardEvent('input', opts));
            elemento.dispatchEvent(new KeyboardEvent('keyup', opts));
            await new Promise(r => setTimeout(r, 80 + Math.random() * 150));
        }
        elemento.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function atrasoHumano(segundos) {
        // Distribuição de Gauss básica para tempos mais naturais
        const variacao = 0.8 + (Math.random() * 0.4);
        return Math.floor(segundos * variacao * estado.fadiga);
    }

    function setStatus(s, i, t, p) {
        estado.status = s; if (i) estado.info = i;
        if (t !== undefined) estado.timer = Math.floor(t);
        if (p) estado.proximo = p;
    }

    function parseTempo(segTexto) {
        if (!segTexto) return null;
        const match = segTexto.trim().match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})$/);
        if (!match) return null;
        const h = match[1] ? parseInt(match[1], 10) : 0;
        const m = match[2] ? parseInt(match[2], 10) : 0;
        const s = match[3] ? parseInt(match[3], 10) : 0;
        return (h * 3600) + (m * 60) + s;
    }

    function agendarAcao(segundos, callback) {
        estado.timer = Math.floor(segundos);
        let tV = setInterval(() => {
            if (estado.pausado) { estado.status = "⏸ PAUSADO"; return; }
            if (estado.timer <= 0) { clearInterval(tV); callback(); }
        }, 500);
    }

    function iniciarHumanizacao() {
        setInterval(() => {
            if (estado.pausado) return;
            const r = Math.random();
            if (r < 0.2) window.scrollBy({ top: (Math.random() * 250) - 125, behavior: 'smooth' });
            else if (r < 0.4) {
                // Hover em elementos de informação (Recursos, Tropas, Labels)
                const infoEls = document.querySelectorAll('.res, .pop, .visual-label, #menu_row2 td, .unit_link');
                const el = infoEls[Math.floor(Math.random() * infoEls.length)];
                if (el) {
                    el.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
                    setTimeout(() => el.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true })), 1000 + Math.random() * 2000);
                }
            }
        }, 12000 + Math.random() * 8000);
    }

    function setLog(msg) {
        estado.logAnalise = msg;
        console.log(`[Radar] ${msg}`);
    }

    function lerFilaConstrucao() {
        let nF = {}, it = 0;
        const c = document.getElementById('buildqueue') || document.querySelector('.build-queue-wrapper');
        if (!c) return { niveisNaFila: nF, itensNaFila: 0 };
        c.querySelectorAll('[data-building]').forEach((el) => {
            const n = el.getAttribute('data-building');
            nF[n] = (nF[n] || 0) + 1;
            it++;
        });
        return { niveisNaFila: nF, itensNaFila: it };
    }

    function construirUrl(screen, extra = {}) {
        const url = new URL(window.location.href);
        url.searchParams.set('screen', screen);
        Object.keys(extra).forEach(k => url.searchParams.set(k, extra[k]));
        return url.toString();
    }

    function detectarCaptcha() {
        if (document.getElementById('botcheck') || window.location.href.includes('botcheck')) {
            estado.pausado = true;
            setStatus("🛑 CAPTCHA!", "Aguardando humano", 99999, "PARADO");
            return true;
        }
        return false;
    }

    // 3. UI - PAINEL E DEFINIÇÕES
    function criarPainel() {
        if (typeof game_data === 'undefined' || game_data.screen !== 'main') return;
        if (document.getElementById('twUltimatePanel')) return;
        let p = document.createElement('div');
        p.id = 'twUltimatePanel';
        p.style.cssText = "position:fixed; bottom:20px; right:20px; background:rgba(15,15,15,0.95); color:white; padding:15px; border:1px solid #55ff55; border-radius:12px; z-index:10000; min-width:280px; font-family:sans-serif; box-shadow:0 0 20px rgba(0,0,0,0.7);";
        document.body.appendChild(p);

        setInterval(() => {
            if (!estado.pausado && estado.timer > 0) estado.timer--;
            let dS = estado.pausado ? "⏸ BOT PAUSADO" : estado.status;
            let corStatus = estado.pausado ? "#ff4444" : "#55ff55";
            p.innerHTML = `
                <div style="font-weight:bold; color:#55ff55; border-bottom:1px solid #333; margin-bottom:10px; padding-bottom:5px; display:flex; justify-content:space-between;">
                    <span>🚀 Quesalhas ACC Manager</span>
                    <button id="togglePause" style="background:${estado.pausado ? '#55ff55' : '#cc0000'}; color:${estado.pausado ? '#000' : '#fff'}; border:none; padding:2px 8px; border-radius:4px; cursor:pointer; font-size:10px; font-weight:bold;">${estado.pausado ? 'RESUMIR' : 'PAUSAR'}</button>
                </div>
                <div style="font-size:13px; margin-bottom:8px;"><strong>Status:</strong> <span style="color:${corStatus}">${dS}</span></div>
                <div style="background:rgba(0,0,0,0.5); padding:8px; border-radius:6px; margin-bottom:10px; border:1px solid #333;">
                    <div style="font-size:10px; color:#aaa; margin-bottom:4px;">🕵️ RADAR DE ANÁLISE:</div>
                    <div style="font-size:11px; color:#aaddff; font-style:italic; min-height:30px;">"${estado.logAnalise}"</div>
                </div>
                <div style="background:rgba(0,0,0,0.4); padding:6px; border-radius:4px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <div><span style="font-size:10px; color:#aaa;">Próximo:</span> <span style="color:#ffcc00; font-weight:bold;">${estado.timer}s</span></div>
                    <div style="font-size:11px; color:#aaffaa;">${estado.proximo}</div>
                </div>
                <button id="btnOpenConfig" style="width:100%; background:linear-gradient(180deg, #333, #111); color:#55ff55; border:1px solid #444; padding:8px; border-radius:5px; cursor:pointer; font-size:11px; font-weight:bold;">⚙️ DEFINIÇÕES DO BOT</button>
            `;
            document.getElementById('togglePause').onclick = () => { estado.pausado = !estado.pausado; setLog(estado.pausado ? "Pausa manual." : "Bot retomado."); };
            document.getElementById('btnOpenConfig').onclick = abrirConfiguracoes;
        }, 1000);
    }

    function abrirConfiguracoes() {
        if (document.getElementById('twConfigModal')) return;
        estado.pausado = true;
        let m = document.createElement('div');
        m.id = 'twConfigModal';
        m.style.cssText = "position:fixed; top:50%; left:50%; transform:translate(-50%, -50%); background:#111; color:white; padding:25px; border:2px solid #55ff55; border-radius:15px; z-index:10001; min-width:420px; box-shadow:0 0 50px #000;";
        m.innerHTML = `
            <h3 style="margin:0 0 20px 0; color:#55ff55; border-bottom:1px solid #333; padding-bottom:10px;">⚙️ Definições Hub - Quesalhas</h3>
            <div style="display:flex; gap:8px; margin-bottom:20px; flex-wrap:wrap;">
                <button onclick="tab('t-m')" style="background:#222;color:#fff;border:1px solid #444;padding:6px 10px;cursor:pointer;border-radius:4px;">Módulos</button>
                <button onclick="tab('t-e')" style="background:#222;color:#fff;border:1px solid #444;padding:6px 10px;cursor:pointer;border-radius:4px;">🏗️ Estratégia</button>
                <button onclick="tab('t-r')" style="background:#222;color:#fff;border:1px solid #444;padding:6px 10px;cursor:pointer;border-radius:4px;">Tropas</button>
                <button onclick="tab('t-s')" style="background:#222;color:#fff;border:1px solid #444;padding:6px 10px;cursor:pointer;border-radius:4px;">Segurança</button>
            </div>
            <div id="t-m" class="t-c"><label><input type="checkbox" id="c_b" ${CONFIG.BUILDER.ativo ? 'checked' : ''}> Builder</label><br><label><input type="checkbox" id="c_r" ${CONFIG.RECRUTADOR.ativo ? 'checked' : ''}> Recrutador</label><br><label><input type="checkbox" id="c_f" ${CONFIG.FARM.ativo ? 'checked' : ''}> Farm</label><br><label><input type="checkbox" id="c_s" ${CONFIG.BUSCAS.ativo ? 'checked' : ''}> Buscas</label><br><label><input type="checkbox" id="c_d" ${CONFIG.DODGE.ativo ? 'checked' : ''}> Dodge</label></div>
            <div id="t-e" class="t-c" style="display:none;">
                <label style="color:#ffcc00; font-weight:bold;"><input type="checkbox" id="c_b_fixa" ${CONFIG.BUILDER.usar_fixa ? 'checked' : ''}> USAR LISTA FIXA (Padrão)</label>
                <hr style="border:0; border-top:1px solid #333; margin:10px 0;">
                <div id="strat_controls" style="${CONFIG.BUILDER.usar_fixa ? 'opacity:0.4; pointer-events:none;' : ''}">
                    <div style="display:flex; gap:5px; margin-bottom:10px;">
                        <select id="add_b_name" style="flex:2; background:#000; color:#fff; border:1px solid #444;">${Object.keys(NOMES_PT).map(k => `<option value="${k}">${NOMES_PT[k]}</option>`).join('')}</select>
                        <input type="number" id="add_b_lvl" value="1" style="width:45px; background:#000; color:#fff; border:1px solid #444;">
                        <button id="add_b_btn" style="background:#55ff55; color:#000; border:none; padding:5px 10px; font-weight:bold; cursor:pointer;">+</button>
                    </div>
                    <div id="build_list" style="max-height:180px; overflow-y:auto; background:rgba(255,255,255,0.05); padding:5px; border-radius:4px;"></div>
                </div>
            </div>
            <div id="t-r" class="t-c" style="display:none; max-height:200px; overflow-y:auto;">
                ${Object.keys(CONFIG.LIMITES_REC).map(u => `<div style="display:flex; justify-content:space-between; margin-bottom:4px;">${u}: <input type="number" class="r-i" data-u="${u}" value="${CONFIG.LIMITES_REC[u]}" style="width:60px;background:#000;color:#fff;border:1px solid #444;"></div>`).join('')}
            </div>
            <div id="t-s" class="t-c" style="display:none;">
                Dodge Coords: <input type="text" id="c_dc" value="${CONFIG.DODGE.coord}" style="width:80px;background:#000;color:#fff;border:1px solid #444;"><br>
                Segundos Fuga: <input type="number" id="c_ds" value="${CONFIG.DODGE.segundos_fuga}" style="width:50px;background:#000;color:#fff;border:1px solid #444;">
            </div>
            <button id="s_c" style="width:100%; margin-top:20px; background:#55ff55; color:#000; border:none; padding:12px; cursor:pointer; font-weight:bold; border-radius:6px;">GUARDAR E REINICIAR</button>
            <p id="c_close" style="text-align:center; cursor:pointer; font-size:12px; color:#666; margin-top:10px;">Fechar</p>
        `;
        document.body.appendChild(m);
        window.tab = (id) => { document.querySelectorAll('.t-c').forEach(c => c.style.display = 'none'); document.getElementById(id).style.display = 'block'; };

        let tempOrder = JSON.parse(JSON.stringify(CONFIG.BUILD_ORDER));
        const renderList = () => {
            const list = document.getElementById('build_list');
            list.innerHTML = tempOrder.map((it, idx) => `
                <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(255,255,255,0.03); margin-bottom:2px; padding:3px 8px; border-radius:3px; font-size:11px;">
                    <span>${idx + 1}. ${NOMES_PT[it[0]]} (${it[1]})</span>
                    <div>
                        <button class="bm" data-idx="${idx}" data-dir="-1" style="background:#222;color:#fff;border:1px solid #444;cursor:pointer;">↑</button>
                        <button class="bm" data-idx="${idx}" data-dir="1" style="background:#222;color:#fff;border:1px solid #444;cursor:pointer;">↓</button>
                        <button class="bd" data-idx="${idx}" style="background:#600;color:#fff;border:none;cursor:pointer;padding:0 5px;">×</button>
                    </div>
                </div>
            `).join('');
            list.querySelectorAll('.bm').forEach(b => b.onclick = () => {
                const i = parseInt(b.dataset.idx), d = parseInt(b.dataset.dir);
                if (i + d >= 0 && i + d < tempOrder.length) { [tempOrder[i], tempOrder[i + d]] = [tempOrder[i + d], tempOrder[i]]; renderList(); }
            });
            list.querySelectorAll('.bd').forEach(b => b.onclick = () => { tempOrder.splice(parseInt(b.dataset.idx), 1); renderList(); });
        };
        renderList();
        document.getElementById('c_b_fixa').onchange = (e) => { document.getElementById('strat_controls').style.opacity = e.target.checked ? '0.4' : '1'; document.getElementById('strat_controls').style.pointerEvents = e.target.checked ? 'none' : 'auto'; };
        document.getElementById('add_b_btn').onclick = () => { tempOrder.push([document.getElementById('add_b_name').value, parseInt(document.getElementById('add_b_lvl').value)]); renderList(); };
        document.getElementById('c_close').onclick = () => { m.remove(); estado.pausado = false; };
        document.getElementById('s_c').onclick = () => {
            let nC = JSON.parse(JSON.stringify(CONFIG));
            nC.BUILDER.ativo = document.getElementById('c_b').checked;
            nC.BUILDER.usar_fixa = document.getElementById('c_b_fixa').checked;
            nC.RECRUTADOR.ativo = document.getElementById('c_r').checked;
            nC.FARM.ativo = document.getElementById('c_f').checked;
            nC.BUSCAS.ativo = document.getElementById('c_s').checked;
            nC.DODGE.ativo = document.getElementById('c_d').checked;
            nC.DODGE.coord = document.getElementById('c_dc').value;
            nC.DODGE.segundos_fuga = parseInt(document.getElementById('c_ds').value) || 6;
            nC.BUILD_ORDER = tempOrder;
            m.querySelectorAll('.r-i').forEach(i => nC.LIMITES_REC[i.getAttribute('data-u')] = parseInt(i.value) || 0);
            salvarConfig(nC);
            location.reload();
        };
    }

    // 4. MÓDULOS
    function executarBuilder() {
        if (!CONFIG.BUILDER.ativo) { setLog("Builder desativado."); irParaTarefaPendente(); return; }
        setLog("A verificar conclusões grátis...");
        const free = document.querySelector('.btn-instant-free:not(.btn-disabled)');
        if (free) { clicarHumano(free); setTimeout(() => location.reload(), 2000); return; }

        setLog(`A analisar estratégia (${CONFIG.BUILDER.usar_fixa ? 'Fixa' : 'Personalizada'})...`);
        let ed = game_data.village.buildings;
        let { niveisNaFila, itensNaFila } = lerFilaConstrucao();
        if (itensNaFila >= (game_data.features.Premium.active ? 5 : 2)) { setLog("Fila de construção cheia."); irParaTarefaPendente(); return; }

        let prox = null;
        const sL = game_data.village.storage * 0.92;
        if (game_data.village.wood > sL || game_data.village.stone > sL || game_data.village.iron > sL) prox = { n: 'storage', v: ed['storage'] };
        else if (game_data.village.pop > (game_data.village.pop_max - 50)) prox = { n: 'farm', v: ed['farm'] };

        if (!prox) {
            const listaALer = CONFIG.BUILDER.usar_fixa ? BUILD_ORDER_FIXA : CONFIG.BUILD_ORDER;
            for (let item of listaALer) {
                let [n, a] = item;
                let tot = (parseInt(ed[n]) || 0) + (niveisNaFila[n] || 0);
                if (tot < a) { prox = { n, v: tot }; break; }
            }
        }
        if (prox) {
            let btn = document.querySelector(`a[data-building="${prox.n}"], #main_buildlink_${prox.n}`);
            let desativado = !btn || btn.classList.contains('btn-disabled') || btn.classList.contains('inactive');

            if (btn && !desativado) {
                setLog(`Alvo: ${NOMES_PT[prox.n]} (${prox.v + 1})...`);
                setStatus(`Alvo: ${NOMES_PT[prox.n]}`, `Nível ${prox.v + 1}`, 6, "Construir");
                agendarAcao(6, () => { if (!estado.pausado) { clicarHumano(btn); setTimeout(() => location.reload(), 2000); } });
            } else {
                // Lógica de "Paciência" do AutoBuilder
                if (itensNaFila >= (game_data.features.Premium.active ? 5 : 2)) {
                    const timerEl = document.querySelector('.timer');
                    const tempoRestante = timerEl ? parseTempo(timerEl.textContent) : 300;
                    const espera = tempoRestante + 15 + Math.random() * 30;
                    setLog(`Fila cheia. A aguardar ${Math.floor(espera / 60)}m...`);
                    setStatus("Fila Cheia", "A aguardar término", espera, "Aguardar");
                    agendarAcao(espera, () => { if (!estado.pausado) irParaTarefaPendente(); });
                } else {
                    const esperaRec = 900 + Math.random() * 600; // 15 a 25 minutos
                    setLog(`Falta de recursos para ${NOMES_PT[prox.n]}.`);
                    setStatus("Sem Recursos", "A aguardar produção", esperaRec, "Paciência");
                    agendarAcao(esperaRec, () => { if (!estado.pausado) irParaTarefaPendente(); });
                }
            }
        } else { setLog("Estratégia concluída ou nada para construir."); irParaTarefaPendente(); }
    }

    async function executarRecrutamento() {
        if (!CONFIG.RECRUTADOR.ativo) { irParaTarefaPendente(); return; }
        setLog("A verificar recrutamento (Modo Orgânico)...");
        let sub = false;
        const inputs = Array.from(document.querySelectorAll('input[type="text"][name]'));
        for (let inp of inputs) {
            let u = inp.name, obj = CONFIG.LIMITES_REC[u] || 0;
            if (obj > 0) {
                let row = inp.closest('tr');
                let tot = parseInt(row.innerText.match(/\d+/)[0]);
                if (tot < obj) {
                    let mX = parseInt(row.innerText.match(/\d+/g).pop());
                    let qtd = Math.min(mX, CONFIG.RECRUTADOR.lote, obj - tot);
                    if (qtd > 0) {
                        setLog(`A digitar ${qtd} de ${u}...`);
                        await digitarHumano(inp, qtd);
                        sub = true;
                    }
                }
            }
        }
        if (sub) {
            const btn = document.querySelector('form .btn-recruit');
            agendarAcao(atrasoHumano(4), () => { if (!estado.pausado) { clicarHumano(btn); setTimeout(irParaTarefaPendente, 3000); } });
        }
        else { irParaTarefaPendente(); }
    }

    function executarBuscas() {
        if (!CONFIG.BUSCAS.ativo) { irParaTarefaPendente(); return; }
        setLog("A enviar coletas...");
        let btns = document.querySelectorAll(".free_send_button:not(.btn-disabled)");
        if (btns.length > 0) {
            document.querySelectorAll("a.units-entry-all").forEach(el => el.click());
            agendarAcao(atrasoHumano(5), () => { if (!estado.pausado) { clicarHumano(btns[0]); setTimeout(() => location.reload(), 2000); } });
        } else { irParaTarefaPendente(true); }
    }

    async function verificarDodge() {
        if (!CONFIG.DODGE.ativo) return false;
        let ts = document.querySelectorAll('.timer');
        let m = null;
        ts.forEach(t => { let v = parseTempo(t.textContent); if (v !== null && (m === null || v < m)) m = v; });
        if (m === null) { estado.ataqueAlerta = false; return false; }

        if (m <= 25 && m > CONFIG.DODGE.segundos_fuga && !window.location.href.includes('screen=place')) {
            if (!estado.ataqueAlerta) {
                estado.ataqueAlerta = true;
                const susto = 6 + Math.random() * 12; // 6 a 18 segundos de "susto"
                setLog(`⚠️ Ataque detectado! Reação em ${Math.floor(susto)}s...`);
                agendarAcao(susto, () => { if (!estado.pausado) window.location.href = construirUrl('place'); });
                return true;
            }
            return true; // Já está em processo de reação
        }
        if (window.location.href.includes('screen=place') && m <= 15) {
            const inpCoord = document.querySelector('input.target-input-field');
            if (inpCoord && inpCoord.value !== CONFIG.DODGE.coord) await digitarHumano(inpCoord, CONFIG.DODGE.coord);
            document.querySelectorAll('.units-entry-all').forEach(a => a.click());
            if (m <= CONFIG.DODGE.segundos_fuga + 2) {
                const btn = document.getElementById('target_support');
                clicarHumano(btn);
                return true;
            }
        }
        return false;
    }

    function irParaTarefaPendente(evitarMain = false) {
        if (Math.random() < (0.05 * estado.fadiga)) { setLog("☕ Pausa Café (Fadiga)..."); agendarAcao(atrasoHumano(300), () => location.reload()); return; }

        // Foco no 'main' (Edifício Principal) para construir mais rápido
        let t = ['main', 'main', 'main', 'am_farm', 'barracks', 'stable', 'place', 'map', 'report', 'ally'];
        if (evitarMain) t = t.filter(x => x !== 'main');

        const screenAtual = new URLSearchParams(window.location.search).get('screen');
        const modeAtual = new URLSearchParams(window.location.search).get('mode');
        const curiosidade = ['map', 'report', 'ally'].includes(screenAtual);

        let prox = t[Math.floor(Math.random() * t.length)];
        let extra = (prox === 'place') ? { mode: 'scavenge' } : {};

        // Tempo de Curiosidade: 3 a 8 minutos (180 a 480 segundos)
        let tempoEspera = curiosidade ? (180 + Math.random() * 300) : 12;

        if (curiosidade) setLog(`A analisar ${screenAtual} (Leitura humana: 3-8 min)...`);

        setStatus(curiosidade ? "A analisar" : "Pendente", `A navegar para ${prox}`, atrasoHumano(tempoEspera), "Próximo");
        agendarAcao(estado.timer, () => { if (!estado.pausado) window.location.href = construirUrl(prox, extra); });
    }

    async function arrancar() {
        if (detectarCaptcha()) return;
        if (typeof game_data !== 'undefined' && game_data.screen === 'main') criarPainel();

        // --- LÓGICA DE SONO E INSÓNIA ---
        const agora = new Date();
        const hora = agora.getHours();
        const min = agora.getMinutes();
        const seed = agora.getDate();

        let dormir = (hora >= CONFIG.DORMIR.inicio && hora < CONFIG.DORMIR.fim);
        let insonia = false;

        // Exceção: Insónia entre as 02:00 e 05:00 (Muda todos os dias)
        if (dormir && hora >= 2 && hora <= 4) {
            const minAcordar = 10 + (seed * 7 % 40);
            const duracao = 20 + (seed * 3 % 25);
            if (min >= minAcordar && min <= (minAcordar + duracao)) {
                dormir = false;
                insonia = true;
                setLog("🌙 Modo Insónia: Acordei a meio da noite.");
            }
        }

        if (dormir) {
            setStatus("💤 A DORMIR", "Protocolo Noturno", 1800, "Zzz...");
            setLog("O bot está a dormir para sua segurança.");
            agendarAcao(1800, () => location.reload());
            return;
        }
        if (insonia) setStatus("🌙 INSÓNIA", "Sessão Noturna", estado.timer, "Ativo");
        // --------------------------------

        iniciarHumanizacao();
        if (estado.pausado) return;
        if (await verificarDodge()) return;
        let s = new URLSearchParams(window.location.search).get('screen');
        let m = new URLSearchParams(window.location.search).get('mode');
        if (s === 'main') executarBuilder();
        else if (['barracks', 'stable'].includes(s)) await executarRecrutamento();
        else if (s === 'place' && m === 'scavenge') executarBuscas();
        else { irParaTarefaPendente(); }
    }

    setTimeout(arrancar, 2000);
})();
