// ==UserScript==
// @name         TW Auto-Recrutador
// @namespace    Violentmonkey Scripts
// @version      4.2
// @description  Recruta tropas em lotes até ao limite definido
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/game.php*
// @match        *://*.tribalwars.net/game.php*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // ── Verificar página ──────────────────────────────────────────────────────
    const url = window.location.href;
    if (!url.includes('screen=barracks') &&
        !url.includes('screen=train')    &&
        !url.includes('screen=stable')   &&
        !url.includes('screen=garage'))   return;
    if (url.includes('mode=mass')) return;

    // ── Aguardar game_data ────────────────────────────────────────────────────
    let _t = 0;
    function aguardar() {
        if (typeof game_data !== 'undefined') arrancar();
        else if (_t++ < 20) setTimeout(aguardar, 300);
    }
    aguardar();

    // ── Configuração ──────────────────────────────────────────────────────────
    function arrancar() {
        const LOTE       = 25;   // tropas por lote
        const ESPERA_MIN = 10;   // minutos entre lotes

        const vid    = game_data.village.id;
        const KLIM   = 'twrec_lim_' + vid;
        const KRUN   = 'twrec_run_' + vid;
        const KMOD   = 'twrec_mod_' + vid; // 'lotes' ou 'massa'

        const UNITS = ['spear','sword','axe','archer','spy','light','marcher','heavy','ram','catapult'];
        const NM    = {
            spear:'Lanças', sword:'Espadas', axe:'Machados', archer:'Arcos',
            spy:'Espiões', light:'C. Leve', marcher:'A. Cavalo', heavy:'C. Pesada',
            ram:'Aríetes', catapult:'Catapultas'
        };

        let lim     = JSON.parse(localStorage.getItem(KLIM) || '{}');
        let active  = localStorage.getItem(KRUN) === 'true';
        let modo    = localStorage.getItem(KMOD) || 'lotes'; // 'lotes' ou 'massa'

        // ── Painel ────────────────────────────────────────────────────────────
        const panel = document.createElement('div');
        panel.id = 'twRecPanel';
        panel.style.cssText = [
            'position:fixed','top:70px','left:10px','width:235px',
            'background:rgba(18,10,6,0.97)','color:#eee',
            'padding:13px','border:2px solid #8b4513','border-radius:8px',
            'z-index:99999','font:12px Arial,sans-serif',
            'box-shadow:0 6px 22px rgba(0,0,0,0.75)'
        ].join(';');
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
                ⚔️ Auto-Recrutador v4.0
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
                setTimeout(() => info(''), 2000);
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
            document.getElementById('rl_lotes').onclick = () => {
                modo = 'lotes';
                localStorage.setItem(KMOD, 'lotes');
                render();
            };
            document.getElementById('rl_massa').onclick = () => {
                modo = 'massa';
                localStorage.setItem(KMOD, 'massa');
                render();
            };
        }

        function info(txt) {
            let el = document.getElementById('rl_info');
            if (el) el.innerText = txt;
        }

        // ── Leitura do máximo recrutável (pela link "max" do TW) ──────────────
        function lerMax(unit) {
            let inp = document.querySelector(`input[name="${unit}"]`);
            if (!inp) return 0;

            // 1. Verificar atributo max do próprio input
            if (inp.max && parseInt(inp.max) > 0) return parseInt(inp.max);

            let tr = inp.closest('tr');
            if (!tr) return 0;

            // 2. Procurar links que contenham números (o link "máx" do TW)
            let links = tr.querySelectorAll('a');
            for (let a of links) {
                let txt = (a.innerText || '').trim();
                // Extrair apenas os números (ignora parênteses, pontos de milhar, etc)
                let match = txt.match(/\d+/);
                if (match) {
                    let n = parseInt(match[0]);
                    if (n > 0) return n;
                }
            }

            // 3. Verificar se o TW injetou o valor num data-attribute (comum em scripts/extensões)
            let linkData = document.querySelector(`a[data-unit="${unit}"]`);
            if (linkData) {
                let match = linkData.innerText.match(/\d+/);
                if (match) return parseInt(match[0]);
            }

            return 0;
        }

        // ── Contador de unidades em espera ────────────────────────────────────
        // Ler número da linha de treino: percorrer tds antes do input e pegar o último número.
        function lerTotal(unit) {
            let inp = document.querySelector(`input[name="${unit}"]`);
            if (!inp) return 0;

            let tr = inp.closest('tr');
            if (!tr) return 0;

            let tds = Array.from(tr.querySelectorAll('td'));
            let idxInp = tds.indexOf(inp.closest('td'));

            // Percorrer as células antes do input (Total é geralmente a imediatamente anterior)
            for (let i = idxInp - 1; i >= 0; i--) {
                let txt = (tds[i].innerText || '').trim().replace(/[.\s]/g, ''); // Remover pontos e espaços
                let match = txt.match(/^(\d+)(?:\/\d+)?$/); // Captura "100" ou "100/500"
                if (match) return parseInt(match[1]);
            }
            return 0;
        }

        // ── Timer de espera ───────────────────────────────────────────────────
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

        // ── Recrutamento ──────────────────────────────────────────────────────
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

                let total    = lerTotal(unit);
                let faltam   = limite - total;
                if (faltam <= 0) continue;

                let maxRec   = lerMax(unit);
                if (maxRec <= 0) continue;

                let aTreinar = (modo === 'massa')
                    ? Math.min(faltam, maxRec)          // Massa: tudo de uma vez
                    : Math.min(LOTE, faltam, maxRec);   // Lotes: máx LOTE de cada vez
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
                setTimeout(() => {
                    btnForm.click();
                    setTimeout(() => location.reload(), 2500);
                }, 1200 + Math.random() * 1800);
            } else {
                // Verificar se todos os limites foram atingidos
                let concluido = UNITS.every(unit => {
                    let limite = lim[unit] || 0;
                    if (!limite) return true;
                    let inp = document.querySelector(`input[name="${unit}"]`);
                    if (!inp) return true; // Unidade não nesta página — ignorar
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

        // ── Arranque ──────────────────────────────────────────────────────────
        render();
        if (active) setTimeout(recrutar, 1500 + Math.random() * 2000);
    }

})();
