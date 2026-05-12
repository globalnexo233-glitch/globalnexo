// ==UserScript==
// @name         TW Auto-Recrutador (Elite)
// @namespace    Violentmonkey Scripts
// @version      4.2.1
// @description  Recruta tropas em lotes até ao limite definido com dashboard Elite.
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/game.php*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    const url = window.location.href;
    if (!url.includes('screen=barracks') &&
        !url.includes('screen=train')    &&
        !url.includes('screen=stable')   &&
        !url.includes('screen=garage'))   return;
    if (url.includes('mode=mass')) return;

    let _t = 0;
    function aguardar() {
        if (typeof game_data !== 'undefined') arrancar();
        else if (_t++ < 20) setTimeout(aguardar, 300);
    }
    aguardar();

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

    function arrancar() {
        const LOTE       = 25;   
        const ESPERA_MIN = 10;   

        const vid    = game_data.village.id;
        const KLIM   = 'twrec_lim_' + vid;
        const KRUN   = 'twrec_run_' + vid;
        const KMOD   = 'twrec_mod_' + vid; 

        const UNITS = ['spear','sword','axe','archer','spy','light','marcher','heavy','ram','catapult'];
        const NM    = {
            spear:'Lanças', sword:'Espadas', axe:'Machados', archer:'Arcos',
            spy:'Espiões', light:'C. Leve', marcher:'A. Cavalo', heavy:'C. Pesada',
            ram:'Aríetes', catapult:'Catapultas'
        };

        let lim     = JSON.parse(localStorage.getItem(KLIM) || '{}');
        let active  = localStorage.getItem(KRUN) === 'true';
        let modo    = localStorage.getItem(KMOD) || 'lotes'; 

        const panel = document.createElement('div');
        panel.id = 'twRecPanel';
        panel.style.cssText = "position:fixed; top:70px; left:10px; width:235px; background:rgba(18,10,6,0.97); color:#eee; padding:13px; border:2px solid #8b4513; border-radius:8px; z-index:99999; font:12px Arial,sans-serif; box-shadow:0 6px 22px rgba(0,0,0,0.75);";
        document.body.appendChild(panel);

        function render() {
            let rows = UNITS.map(u => `
                <tr>
                  <td style="color:#ccc;padding:2px 3px">${NM[u]}</td>
                  <td style="padding:2px 3px;text-align:right">
                    <input type="number" id="rl_${u}" min="0" value="${lim[u]||0}"
                      style="width:54px;background:#111;color:#fff;border:1px solid #555;
                             text-align:center;padding:2px;border-radius:3px">
                  </td>
                </tr>`).join('');

            panel.innerHTML = `
              <div style="font-weight:bold;font-size:13px;color:#ffcc00;text-align:center;
                          border-bottom:1px solid #444;padding-bottom:6px;margin-bottom:9px">
                ⚔️ Auto-Recrutador (Elite)
              </div>
              <div style="text-align:center;margin-bottom:8px">
                Estado: <b style="color:${active?'#33ff33':'#ff4444'}">${active?'● ATIVO':'● PARADO'}</b>
              </div>
              <div style="font-size:10px;color:#777;text-align:center;margin-bottom:6px">
                Intervalo: ${ESPERA_MIN} min
              </div>
              <div style="display:flex;gap:4px;margin-bottom:9px;background:#111;border-radius:5px;padding:3px">
                <button id="rl_lotes" style="flex:1;padding:5px;font-size:11px;font-weight:bold;cursor:pointer;border:none;border-radius:4px;
                  background:${modo==='lotes'?'#8b4513':'#222'};color:${modo==='lotes'?'#fff':'#aaa'}">
                  📦 Lotes (${LOTE})
                </button>
                <button id="rl_massa" style="flex:1;padding:5px;font-size:11px;font-weight:bold;cursor:pointer;border:none;border-radius:4px;
                  background:${modo==='massa'?'#8b4513':'#222'};color:${modo==='massa'?'#fff':'#aaa'}">
                  💥 Massa
                </button>
              </div>
              <table style="width:100%;border-collapse:collapse;margin-bottom:9px">${rows}</table>
              <div style="display:flex;gap:5px;margin-bottom:7px">
                <button id="rl_tog" style="flex:1;padding:7px;font-weight:bold;cursor:pointer;
                  background:${active?'#881111':'#116611'};color:#fff;border:none;border-radius:4px">
                  ${active?'⏹ PARAR':'▶ INICIAR'}
                </button>
                <button id="rl_sav" style="flex:1;padding:7px;font-weight:bold;cursor:pointer;
                  background:#113366;color:#fff;border:none;border-radius:4px">
                  💾 GUARDAR
                </button>
              </div>
              <div id="rl_info" style="font-size:11px;color:#aaa;text-align:center;min-height:14px"></div>`;

            document.getElementById('rl_sav').onclick = () => {
                UNITS.forEach(u => {
                    let el = document.getElementById('rl_' + u);
                    if (el) lim[u] = parseInt(el.value) || 0;
                });
                localStorage.setItem(KLIM, JSON.stringify(lim));
                info('✅ Guardado!');
            };
            document.getElementById('rl_tog').onclick = () => {
                UNITS.forEach(u => {
                    let el = document.getElementById('rl_' + u);
                    if (el) lim[u] = parseInt(el.value) || 0;
                });
                localStorage.setItem(KLIM, JSON.stringify(lim));
                active = !active;
                localStorage.setItem(KRUN, active);
                location.reload();
            };
            document.getElementById('rl_lotes').onclick = () => { modo = 'lotes'; localStorage.setItem(KMOD, 'lotes'); render(); };
            document.getElementById('rl_massa').onclick = () => { modo = 'massa'; localStorage.setItem(KMOD, 'massa'); render(); };
        }

        function info(txt) {
            let el = document.getElementById('rl_info');
            if (el) el.innerText = txt;
        }

        function lerMax(unit) {
            let inp = document.querySelector(`input[name="${unit}"]`);
            if (!inp) return 0;
            if (inp.max && parseInt(inp.max) > 0) return parseInt(inp.max);
            let tr = inp.closest('tr');
            if (!tr) return 0;
            let links = tr.querySelectorAll('a');
            for (let a of links) {
                let match = a.innerText.match(/\d+/);
                if (match) return parseInt(match[0]);
            }
            return 0;
        }

        function lerTotal(unit) {
            let inp = document.querySelector(`input[name="${unit}"]`);
            if (!inp) return 0;
            let tr = inp.closest('tr');
            if (!tr) return 0;
            let tds = Array.from(tr.querySelectorAll('td'));
            let idxInp = tds.indexOf(inp.closest('td'));
            for (let i = idxInp - 1; i >= 0; i--) {
                let txt = (tds[i].innerText || '').trim().replace(/[.\s]/g, '');
                let match = txt.match(/^(\d+)(?:\/\d+)?$/);
                if (match) return parseInt(match[1]);
            }
            return 0;
        }

        function esperar(minutos) {
            let seg = Math.floor(minutos * 60 * (1 + (Math.random() - 0.5) * 0.2));
            let r = seg;
            setInterval(() => {
                r--;
                let m = Math.floor(r / 60), s = r % 60;
                info(`⏳ Próximo lote em: ${m}m ${s<10?'0':''}${s}s`);
                if (r <= 0) location.reload();
            }, 1000);
        }

        function recrutar() {
            if (!active) return;
            info('🔍 A calcular...');
            let submeteu = false;
            let btnForm  = null;
            let log      = [];
            for (let unit of UNITS) {
                let limite = lim[unit] || 0;
                if (limite <= 0) continue;
                let inp = document.querySelector(`input[name="${unit}"]`);
                if (!inp) continue;
                let total = lerTotal(unit);
                let faltam = limite - total;
                if (faltam <= 0) continue;
                let maxRec = lerMax(unit);
                if (maxRec <= 0) continue;
                let aTreinar = (modo === 'massa') ? Math.min(faltam, maxRec) : Math.min(LOTE, faltam, maxRec);
                if (aTreinar <= 0) continue;
                inp.value = aTreinar;
                submeteu  = true;
                log.push(`${NM[unit]}×${aTreinar}`);
                inp.dispatchEvent(new Event('input',  { bubbles: true }));
                inp.dispatchEvent(new Event('change', { bubbles: true }));
                if (!btnForm) {
                    let f = inp.closest('form');
                    if (f) btnForm = f.querySelector('input[type=submit],button[type=submit]');
                }
            }
            if (submeteu && btnForm) {
                info(`🏹 A recrutar: ${log.join(' | ')}`);
                clicarHumano(btnForm, () => {
                    setTimeout(() => location.reload(), 2500);
                });
            } else {
                let concluido = UNITS.every(unit => {
                    let limite = lim[unit] || 0;
                    if (!limite) return true;
                    let inp = document.querySelector(`input[name="${unit}"]`);
                    if (!inp) return true;
                    return lerTotal(unit) >= limite;
                });
                if (concluido) {
                    active = false;
                    localStorage.setItem(KRUN, 'false');
                    info('✅ Objetivo atingido! Bot parado.');
                    setTimeout(() => location.reload(), 3000);
                } else {
                    info('⚠️ Sem recursos. Próxima tentativa em breve...');
                    esperar(ESPERA_MIN);
                }
            }
        }

        render();
        if (active) setTimeout(recrutar, 1500 + Math.random() * 2000);
    }

})();
