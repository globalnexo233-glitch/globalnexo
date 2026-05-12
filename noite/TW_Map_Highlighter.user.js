// ==UserScript==
// @name         TW Map Highlighter
// @namespace    https://github.com/fil7rms-gif/filrms
// @version      1.2.3
// @description  Hilight de aldeias, jogadores e tribos no mapa com UI Premium
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/*
// @match        *://*.tribalwars.com/*
// @match        *://*.tribalwars.net/*
// @grant        none
// ==/UserScript==

/*
 * Changelog:
 * v1.2.3 - Nomes longos agora aparecem em duas linhas em vez de serem abreviados.
 * v1.2.2 - Corrigido bug onde o loop quebrava se uma aldeia não estivesse mapeada.
 * v1.2.1 - Agora mostra o nome também na tua própria aldeia.
 * v1.2.0 - Labels agora aparecem sempre para todos (jogadores e bárbaras), mas as cores só se aplicam aos grupos.
 * v1.1.1 - Corrigido erro de sintaxe e adicionado toggle "Destacar Todos" na UI.
 * v1.1.0 - Otimizado o desempenho ao mover o mapa e adicionada opção de destacar todos os jogadores.
 * v1.0.0 - Versão inicial: UI Premium, suporte a tribos, jogadores e coordenadas, e persistência de dados.
 */

(function() {
    'use strict';

    // Configurações
    const UI_ID = 'tw-map-highlighter-panel';
    const STORAGE_KEY = 'tw_map_highlighter_settings';
    const HIGHLIGHT_PREFIX = 'antigravity_map_hilight_';

    const translations = {
        en_DK: {
            title: 'MAP HIGHLIGHTER',
            add_group: 'ADD GROUP',
            type_tribe: 'Tribe Tag',
            type_player: 'Player Name',
            type_village: 'Coord (XXX|YYY)',
            color: 'Color',
            barb: 'Barbs',
            min_pts: 'Min Pts',
            run: 'APPLY HIGHLIGHTS',
            status_map_only: 'This script only works on the Map screen.'
        },
        pt_PT: {
            title: 'DESTAQUES DO MAPA',
            add_group: 'ADICIONAR GRUPO',
            type_tribe: 'Tag da Tribo',
            type_player: 'Nome Jogador',
            type_village: 'Coord (XXX|YYY)',
            color: 'Cor',
            barb: 'Bárbaras',
            min_pts: 'Pts Mín.',
            run: 'APLICAR DESTAQUES',
            status_map_only: 'Este script só funciona no ecrã do Mapa.'
        }
    };

    function tt(key) {
        const lang = window.game_data.locale || 'pt_PT';
        return (translations[lang] || translations['en_DK'])[key] || key;
    }

    // --- LOGIC ENGINE ---
    
    const Logic = {
        settings: null,
        chainedHandler: null,
        redrawTimer: null,

        loadSettings: function() {
            const defaults = {
                groups: [
                    { type: 'tribes', items: [], color: '#ef4444', label: 'Inimigos' },
                    { type: 'players', items: [], color: '#3b82f6', label: 'Alvos' }
                ],
                barbs: { color: 'rgba(0, 0, 0, 0.6)', min_points: 26, enabled: true },
                textColor: '#FFFFFF'
            };
            this.settings = JSON.parse(localStorage.getItem(STORAGE_KEY) || JSON.stringify(defaults));
        },

        saveSettings: function() {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
        },

        clearHighlights: function() {
            $(`div[id^="${HIGHLIGHT_PREFIX}"]`).remove();
        },

        applyHighlights: function() {
            if (window.game_data.screen !== 'map') return;
            
            if (this.redrawTimer) clearTimeout(this.redrawTimer);
            this.redrawTimer = setTimeout(() => {
                this._doHighlight();
            }, 50);
        },

        _doHighlight: function() {
            this.clearHighlights();

            const { map, size, tileSize, villages, players, allies } = window.TWMap;
            if (!map || !size || !villages) return;

            for (let row = 0; row < size[1]; row++) {
                for (let col = 0; col < size[0]; col++) {
                    try {
                        const coord = map.coordByPixel(map.pos[0] + (tileSize[0] * col), map.pos[1] + (tileSize[1] * row));
                        if (!coord) continue;

                        const coordStr = coord.join('');
                        const coordPipe = coord.join('|');
                        const village = villages[coordStr];

                        if (village && village.id) {
                            let bgColor = 'rgba(0, 0, 0, 0.7)';
                            let labelText = '';
                            let player = village.owner ? players[village.owner] : null;
                            let tribe = (player && player.ally) ? allies[player.ally] : null;

                            let matched = false;
                            for (const group of this.settings.groups) {
                                if (group.type === 'villages' && group.items.includes(coordPipe)) {
                                    bgColor = group.color; matched = true;
                                } else if (player && group.type === 'players' && group.items.includes(player.name)) {
                                    bgColor = group.color; matched = true;
                                } else if (tribe && group.type === 'tribes' && group.items.includes(tribe.tag)) {
                                    bgColor = group.color; matched = true;
                                }
                                if (matched) break;
                            }

                            const points = village.points ? parseInt(village.points.toString().replace(/\./g, '')) : 0;
                            if (!player) {
                                if (points >= this.settings.barbs.min_points) {
                                    if (!matched) bgColor = this.settings.barbs.color;
                                    labelText = points + ' pts';
                                }
                            } else {
                                labelText = player.name;
                            }

                            if (labelText) {
                                this.drawHighlight(village.id, coordStr, bgColor, labelText);
                            }
                        }
                    } catch (e) {
                        continue;
                    }
                }
            }
        },

        drawHighlight: function(vId, coordStr, bgColor, text) {
            const target = document.getElementById('map_village_' + vId);
            if (!target) return;

            const style = target.style;
            const div = document.createElement('div');
            div.id = HIGHLIGHT_PREFIX + coordStr;
            
            const height = 14;
            let finalTop = (parseInt(style.top, 10) + 22);
            let finalHeight = height;
            let displayText = text;

            // Handle multi-line for long names (original bookmarklet logic)
            if (text.includes(' ') || text.length > 8) {
                const words = text.split(' ');
                if (words.length > 1) {
                    displayText = words[0] + '\n' + words.slice(1).join(' ');
                } else {
                    displayText = text.substring(0, 8) + '\n' + text.substring(8);
                }
                finalHeight = height * 2;
                finalTop = (parseInt(style.top, 10) + 10);
            }

            Object.assign(div.style, {
                position: style.position,
                left: style.left,
                top: finalTop + 'px',
                fontSize: '10px',
                fontWeight: '600',
                width: (window.TWMap.tileSize[0] - 1) + 'px',
                height: finalHeight + 'px',
                zIndex: '3',
                display: 'block',
                color: this.settings.textColor,
                textAlign: 'center',
                opacity: '0.8',
                border: '1px solid rgba(0,0,0,0.5)',
                borderRadius: '3px',
                textShadow: '0 0 3px black',
                backgroundColor: bgColor,
                pointerEvents: 'none',
                overflow: 'hidden',
                whiteSpace: 'pre-line',
                lineHeight: '12px',
                padding: '1px 0'
            });

            div.innerText = displayText;
            $(target).after(div);
        },

        initMapHook: function() {
            if (window.game_data.screen !== 'map') return;
            
            if (!this.chainedHandler) {
                this.chainedHandler = window.TWMap.mapHandler.onMove;
                window.TWMap.mapHandler.onMove = (x, y) => {
                    if (this.chainedHandler) this.chainedHandler(x, y);
                    this.applyHighlights();
                };
            }
            this.applyHighlights();
        }
    };

    // --- UI ENGINE ---

    function injectUI() {
        if (document.getElementById(UI_ID)) return;

        const panel = document.createElement('div');
        panel.id = UI_ID;
        Object.assign(panel.style, {
            position: 'fixed',
            top: '80px',
            right: '20px',
            width: '320px',
            backgroundColor: 'rgba(15, 20, 30, 0.95)',
            color: '#e2e8f0',
            border: '1px solid #334155',
            borderRadius: '12px',
            padding: '20px',
            zIndex: '10000',
            boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
            fontFamily: '"Segoe UI", Roboto, Helvetica, Arial, sans-serif',
            backdropFilter: 'blur(10px)',
            maxHeight: '80vh',
            overflowY: 'auto'
        });

        renderPanelContent(panel);
        document.body.appendChild(panel);
    }

    function renderPanelContent(panel) {
        panel.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px; border-bottom:1px solid #1e293b; padding-bottom:10px;">
                <div style="display:flex; align-items:center; gap:8px;">
                    <span style="font-size:18px;">🎯</span>
                    <h3 style="margin:0; font-size:14px; font-weight:700; color:#3b82f6;">${tt('title')}</h3>
                </div>
                <div style="cursor:pointer; color:#64748b; font-size:18px;" onclick="this.closest('#${UI_ID}').remove()">×</div>
            </div>

            <div id="groups-container" style="display:flex; flex-direction:column; gap:12px; margin-bottom:20px;">
                <!-- Groups injected here -->
            </div>

            <button id="btn-add-group" style="width:100%; padding:10px; background:#1e293b; color:#94a3b8; border:1px dashed #334155; border-radius:8px; cursor:pointer; font-size:11px; font-weight:700; margin-bottom:15px; transition: all 0.2s;">
                + ${tt('add_group')}
            </button>

            <div style="background:rgba(2, 6, 23, 0.5); border-radius:8px; padding:12px; margin-bottom:20px; border:1px solid #1e293b;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <span style="font-size:11px; font-weight:700; color:#64748b;">${tt('barb')}</span>
                    <input type="checkbox" id="barbs-enabled" ${Logic.settings.barbs.enabled ? 'checked' : ''}>
                </div>
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-top:8px;">
                    <input type="color" id="barbs-color" value="${Logic.settings.barbs.color.startsWith('rgba') ? '#64748b' : Logic.settings.barbs.color}" style="width:100%; height:25px; border:none; background:none; cursor:pointer;">
                    <input type="number" id="barbs-min" value="${Logic.settings.barbs.min_points}" style="width:100%; background:#0f172a; border:1px solid #1e293b; color:white; border-radius:4px; font-size:11px; padding:4px;">
                </div>
            </div>

            <button id="btn-apply-map" style="width:100%; padding:12px; background:linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%); color:white; border:none; border-radius:8px; cursor:pointer; font-weight:700; font-size:12px; text-transform:uppercase; letter-spacing:1px;">
                ${tt('run')}
            </button>
        `;

        const container = panel.querySelector('#groups-container');
        Logic.settings.groups.forEach((group, idx) => {
            const div = document.createElement('div');
            div.style.background = 'rgba(30, 41, 59, 0.4)';
            div.style.borderRadius = '8px';
            div.style.padding = '10px';
            div.style.border = '1px solid #334155';
            
            div.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <select class="group-type" data-idx="${idx}" style="background:none; border:none; color:#3b82f6; font-size:11px; font-weight:700; cursor:pointer; outline:none;">
                        <option value="tribes" ${group.type === 'tribes' ? 'selected' : ''}>${tt('type_tribe')}</option>
                        <option value="players" ${group.type === 'players' ? 'selected' : ''}>${tt('type_player')}</option>
                        <option value="villages" ${group.type === 'villages' ? 'selected' : ''}>${tt('type_village')}</option>
                    </select>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <input type="color" class="group-color" data-idx="${idx}" value="${group.color}" style="width:20px; height:20px; border:none; background:none; cursor:pointer; border-radius:50%;">
                        <span class="btn-del-group" data-idx="${idx}" style="color:#ef4444; cursor:pointer; font-size:14px;">×</span>
                    </div>
                </div>
                <textarea class="group-items" data-idx="${idx}" placeholder="Ex: TAG1, TAG2..." style="width:100%; background:#0f172a; border:1px solid #1e293b; color:white; border-radius:4px; font-size:11px; padding:6px; min-height:40px; resize:vertical; outline:none;">${group.items.join(', ')}</textarea>
            `;
            container.appendChild(div);
        });

        setupEvents(panel);
    }

    function setupEvents(panel) {
        panel.querySelector('#btn-add-group').onclick = () => {
            Logic.settings.groups.push({ type: 'tribes', items: [], color: '#94a3b8', label: 'Novo Grupo' });
            renderPanelContent(panel);
        };

        panel.querySelectorAll('.btn-del-group').forEach(btn => {
            btn.onclick = (e) => {
                const idx = parseInt(e.target.getAttribute('data-idx'));
                Logic.settings.groups.splice(idx, 1);
                renderPanelContent(panel);
            };
        });

        panel.querySelector('#btn-apply-map').onclick = () => {
            Logic.settings.barbs.enabled = panel.querySelector('#barbs-enabled').checked;
            Logic.settings.barbs.color = panel.querySelector('#barbs-color').value;
            Logic.settings.barbs.min_points = parseInt(panel.querySelector('#barbs-min').value);

            panel.querySelectorAll('.group-type').forEach((sel, i) => {
                Logic.settings.groups[i].type = sel.value;
                Logic.settings.groups[i].color = panel.querySelectorAll('.group-color')[i].value;
                const rawItems = panel.querySelectorAll('.group-items')[i].value;
                Logic.settings.groups[i].items = rawItems.split(/[, \n]+/).map(s => s.trim()).filter(s => s.length > 0);
            });

            Logic.saveSettings();
            Logic.applyHighlights();
            UI.SuccessMessage('Mapa atualizado!', 1000);
        };
    }

    // Initialize
    Logic.loadSettings();
    if (window.game_data.screen === 'map') {
        injectUI();
        Logic.initMapHook();
    }

})();
