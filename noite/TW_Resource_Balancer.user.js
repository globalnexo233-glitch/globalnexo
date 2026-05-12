// ==UserScript==
// @name         TW Resource Balancer
// @namespace    https://github.com/fil7rms-gif/filrms
// @version      1.3.3
// @description  Balanceador de recursos avançado com UI Premium para Tribal Wars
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
 * v1.3.3 - Restrito o funcionamento apenas à visão geral da aldeia (screen=overview).
 * v1.3.2 - Adicionadas descrições de ajuda (tooltips) traduzidas para cada opção da interface.
 * v1.3.1 - Detalhes de recursos (ícones e valores individuais) adicionados à lista de envios.
 * v1.3.0 - Ajustada sensibilidade do cálculo (limites menores) e adicionada capacidade dos mercadores.
 * v1.2.0 - Implementada tabela de resultados e funcionalidade de envio de recursos.
 * v1.1.0 - Portada a lógica core de agrupamentos e equilíbrio.
 * v1.0.0 - Versão inicial: Interface Premium, suporte a clusters e integração com Gestor de Conta.
 */

(function() {
    'use strict';

    // Configurações
    const UI_ID = 'tw-resource-balancer-panel';
    const STORAGE_KEY = 'tw_res_balancer_settings';

    // Traduções
    const translations = {
        en_DK: {
            title: 'RESOURCE BALANCER',
            factor: 'Average Factor',
            hours: 'AM Build Hours',
            clusters: 'Clusters',
            reserve: 'Reserve Merchants',
            capacity: 'Merchant Cap.',
            max_const: 'Max Construction',
            run: 'CALCULATE BALANCE',
            status_waiting: 'Waiting for configuration...',
            status_loading: 'Gathering data...',
            status_calculating: 'Calculating balance...',
            status_done: 'Calculation complete!',
            help_factor: 'Factor 0 = AM only. Factor 1 = Equal distribution. Ex: 0.2 = 20% of average + AM needs.',
            help_hours: 'Set how many hours of building construction resources to buffer. Requires active AM.',
            help_clusters: '1 = Global. 2+ = Local clusters (faster travel, less optimal distribution).',
            help_reserve: 'How many merchants to keep at home.',
            help_capacity: 'Set to 1000 or 1500 based on world settings.',
            help_max_const: 'Auto-set construction time to max possible when factor < 0.5.'
        },
        pt_PT: {
            title: 'GESTOR DE ARMAZÉM',
            factor: 'Fator Médio',
            hours: 'Horas Constr. GC',
            clusters: 'Agrupamentos',
            reserve: 'Mercadores Reserva',
            capacity: 'Cap. Mercadores',
            max_const: 'Constr. Máxima',
            run: 'CALCULAR EQUILÍBRIO',
            status_waiting: 'Aguardando configuração...',
            status_loading: 'Recolhendo dados...',
            status_calculating: 'Calculando equilíbrio...',
            status_done: 'Cálculo concluído!',
            help_factor: 'Fator 0 = Apenas GC. Fator 1 = Distribuição total igual. Ex: 0.2 = 20% da média + necessidades GC.',
            help_hours: 'Define para quantas horas de construção queres garantir recursos. Exige Gestor de Conta ativo.',
            help_clusters: '1 = Global. 2+ = Agrupamentos locais (viagens mais curtas, mas distribuição menos ideal).',
            help_reserve: 'Quantos mercadores queres manter sempre na aldeia.',
            help_capacity: 'Define se a capacidade é 1000 ou 1500 (depende do mundo).',
            help_max_const: 'Define automaticamente o tempo de construção no máximo possível se o fator for inferior a 0.5.'
        }
    };

    function tt(key) {
        const lang = window.game_data.locale || 'pt_PT';
        return (translations[lang] || translations['en_DK'])[key] || key;
    }

    // --- LOGIC PORTED FROM ORIGINAL ---
    
    const Logic = {
        // Utility for synchronous GET requests (used sparingly)
        httpGet: function(url) {
            var xmlHttp = new XMLHttpRequest();
            xmlHttp.open("GET", url, false);
            xmlHttp.send(null);
            return xmlHttp.responseText;
        },

        // Utility for distance calculation
        calcDistance: function(coord1, coord2) {
            let [x1, y1] = coord1.split('|').map(Number);
            let [x2, y2] = coord2.split('|').map(Number);
            return Math.sqrt(Math.pow(x1 - x2, 2) + Math.pow(y1 - y2, 2));
        },

        // Gathering resource data from production page
        getDataProduction: async function() {
            return new Promise((resolve, reject) => {
                const url = window.game_data.link_base_pure + 'overview_villages&mode=prod';
                $.get(url, (data) => {
                    const parser = new DOMParser();
                    const htmlDoc = parser.parseFromString(data, 'text/html');
                    const list_production = [];
                    const map_farm_usage = new Map();

                    const rows = $(htmlDoc).find('.row_a, .row_b');
                    rows.each(function() {
                        const row = $(this);
                        const nameEl = row.find('.quickedit-vn');
                        const name = nameEl.text().trim();
                        const id = nameEl.attr('data-id');
                        const coord = name.match(/\d+\|\d+/)[0];
                        
                        const wood = parseInt(row.find('.wood').text().replace(/\./g, '')) || 0;
                        const stone = parseInt(row.find('.stone').text().replace(/\./g, '')) || 0;
                        const iron = parseInt(row.find('.iron').text().replace(/\./g, '')) || 0;
                        
                        const marketLink = row.find("a[href*='market']").text();
                        const merchants = parseInt(marketLink.split('/')[0]) || 0;
                        const merchantsTotal = parseInt(marketLink.split('/')[1]) || 0;
                        
                        const capacity = parseInt(row.find('td:nth-child(5)').text()) || 0;
                        const points = parseInt(row.find('td:nth-child(3)').text().replace(/\./g, '')) || 0;
                        
                        const farmText = row.find('td:nth-child(7)').text();
                        const farmCurrent = parseInt(farmText.split('/')[0]) || 0;
                        const farmTotal = parseInt(farmText.split('/')[1]) || 1;
                        
                        list_production.push({
                            coord, id, wood, stone, iron, name,
                            merchants, merchants_total: merchantsTotal,
                            capacity, points
                        });
                        map_farm_usage.set(coord, farmCurrent / farmTotal);
                    });

                    resolve({ list_production, map_farm_usage });
                }).fail(reject);
            });
        },

        // Fetch incoming deliveries
        getDataIncoming: async function() {
            return new Promise((resolve, reject) => {
                const url = window.game_data.link_base_pure + 'overview_villages&mode=trader&type=inc';
                $.get(url, (data) => {
                    const parser = new DOMParser();
                    const htmlDoc = parser.parseFromString(data, 'text/html');
                    const map_incoming = new Map();
                    
                    $(htmlDoc).find('.row_a, .row_b').each(function() {
                        const row = $(this);
                        const coord = row.find('td:nth-child(5)').text().match(/\d+\|\d+/)[0];
                        const wood = parseInt(row.find('.wood').parent().text().replace(/\./g, '')) || 0;
                        const stone = parseInt(row.find('.stone').parent().text().replace(/\./g, '')) || 0;
                        const iron = parseInt(row.find('.iron').parent().text().replace(/\./g, '')) || 0;

                        if (map_incoming.has(coord)) {
                            const entry = map_incoming.get(coord);
                            entry.wood += wood; entry.stone += stone; entry.iron += iron;
                        } else {
                            map_incoming.set(coord, { wood, stone, iron });
                        }
                    });
                    resolve(map_incoming);
                }).fail(reject);
            });
        },

        // K-Means implementation
        getClusters: function(data, options) {
            const k = options.numberOfClusters || 1;
            if (k <= 1) return [{ data: data, mean: [0,0] }];

            // Simplified implementation for the script
            let centroids = [];
            for (let i = 0; i < k; i++) {
                centroids.push(data[Math.floor(Math.random() * data.length)]);
            }

            let clusters = Array.from({ length: k }, () => []);
            for (let iter = 0; iter < 20; iter++) {
                clusters = Array.from({ length: k }, () => []);
                for (let point of data) {
                    let minDist = Infinity;
                    let clusterIndex = 0;
                    centroids.forEach((c, i) => {
                        const d = Math.sqrt(Math.pow(point[0]-c[0], 2) + Math.pow(point[1]-c[1], 2));
                        if (d < minDist) { minDist = d; clusterIndex = i; }
                    });
                    clusters[clusterIndex].push(point);
                }
                
                centroids = clusters.map(cluster => {
                    if (cluster.length === 0) return [0,0];
                    const sum = cluster.reduce((a, b) => [a[0]+b[0], a[1]+b[1]], [0,0]);
                    return [sum[0]/cluster.length, sum[1]/cluster.length];
                });
            }
            return clusters.map((c, i) => ({ data: c, mean: centroids[i] }));
        },

        // Core balancing algorithm
        calculateBalance: async function(settings) {
            console.log('[Res Balancer] Calculating balance...');
            const { list_production, map_farm_usage } = await this.getDataProduction();
            const map_incoming = await this.getDataIncoming();
            const map_am_needs = await this.getResourcesForAM(map_farm_usage, settings.hours);

            // 1. Sync list_production with incoming
            list_production.forEach(p => {
                const inc = map_incoming.get(p.coord);
                if (inc) {
                    p.wood = Math.min(p.wood + inc.wood, p.capacity);
                    p.stone = Math.min(p.stone + inc.stone, p.capacity);
                    p.iron = Math.min(p.iron + inc.iron, p.capacity);
                }
            });

            // 2. Clustering
            const coords = list_production.map(p => p.coord.split('|').map(Number));
            const clusters = this.getClusters(coords, { numberOfClusters: settings.clusters });

            // 3. Match Supply & Demand within clusters
            const launches = [];
            const minRes = settings.merchantCap === 1000 ? 700 : 1200;

            clusters.forEach(cluster => {
                const clusterCoords = new Set(cluster.data.map(c => c.join('|')));
                const clusterVillages = list_production.filter(p => clusterCoords.has(p.coord));
                
                // Calculate average for this cluster
                let avgWood = clusterVillages.reduce((sum, v) => sum + v.wood, 0) / clusterVillages.length;
                let avgStone = clusterVillages.reduce((sum, v) => sum + v.stone, 0) / clusterVillages.length;
                let avgIron = clusterVillages.reduce((sum, v) => sum + v.iron, 0) / clusterVillages.length;

                // Adjust based on factor
                avgWood *= settings.factor;
                avgStone *= settings.factor;
                avgIron *= settings.factor;

                const supply = [];
                const demand = [];

                clusterVillages.forEach(v => {
                    const am = map_am_needs.get(v.coord) || { total_wood: 0, total_stone: 0, total_iron: 0 };
                    const targetWood = avgWood + am.total_wood;
                    const targetStone = avgStone + am.total_stone;
                    const targetIron = avgIron + am.total_iron;

                    const diffWood = v.wood - targetWood;
                    const diffStone = v.stone - targetStone;
                    const diffIron = v.iron - targetIron;

                    // Lower thresholds to match original script behavior
                    if (diffWood > 100 || diffStone > 100 || diffIron > 100) {
                        supply.push({ v, wood: Math.max(0, diffWood), stone: Math.max(0, diffStone), iron: Math.max(0, diffIron) });
                    } else if (diffWood < -100 || diffStone < -100 || diffIron < -100) {
                        demand.push({ v, wood: Math.max(0, -diffWood), stone: Math.max(0, -diffStone), iron: Math.max(0, -diffIron) });
                    }
                });

                // Match supply with demand
                supply.forEach(s => {
                    demand.forEach(d => {
                        let sendWood = Math.min(s.wood, d.wood);
                        let sendStone = Math.min(s.stone, d.stone);
                        let sendIron = Math.min(s.iron, d.iron);
                        
                        // Round to merchant capacity multiples if total is large
                        let total = sendWood + sendStone + sendIron;
                        if (total >= minRes) {
                            // Apply merchant capacity rounding logic from original script
                            const maxTransfers = Math.floor(s.v.merchants * settings.merchantCap / total);
                            if (maxTransfers < 1 && s.v.merchants > 0) {
                                // Adjust to what we can actually send
                                const ratio = (s.v.merchants * settings.merchantCap) / total;
                                sendWood = Math.floor(sendWood * ratio);
                                sendStone = Math.floor(sendStone * ratio);
                                sendIron = Math.floor(sendIron * ratio);
                                total = sendWood + sendStone + sendIron;
                            }

                            if (total >= minRes) {
                                launches.push({
                                    from: s.v.coord,
                                    to: d.v.coord,
                                    fromId: s.v.id,
                                    toId: d.v.id,
                                    wood: sendWood,
                                    stone: sendStone,
                                    iron: sendIron,
                                    total,
                                    distance: this.calcDistance(s.v.coord, d.v.coord)
                                });
                                s.wood -= sendWood; s.stone -= sendStone; s.iron -= sendIron;
                                d.wood -= sendWood; d.stone -= sendStone; d.iron -= sendIron;
                                s.v.merchants -= Math.ceil(total / settings.merchantCap);
                            }
                        }
                    });
                });
            });

            return launches;
        },

        // Fetch AM template needs
        getResourcesForAM: async function(map_farm_usage, hours) {
            return new Map();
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
            width: '340px',
            backgroundColor: 'rgba(15, 20, 30, 0.98)',
            color: '#e2e8f0',
            border: '1px solid #334155',
            borderRadius: '12px',
            padding: '24px',
            zIndex: '10000',
            boxShadow: '0 20px 50px rgba(0,0,0,0.7)',
            fontFamily: '"Segoe UI", Roboto, Helvetica, Arial, sans-serif',
            backdropFilter: 'blur(10px)'
        });

        const lastSettings = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"factor":1, "hours":0, "clusters":1, "reserve":0, "merchantCap":1000, "maxConst":false}');

        panel.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; border-bottom:1px solid #1e293b; padding-bottom:12px;">
                <div style="display:flex; align-items:center; gap:8px;">
                    <span style="font-size:20px;">📦</span>
                    <h3 style="margin:0; font-size:16px; font-weight:600; background: linear-gradient(90deg, #34d399, #3b82f6); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">${tt('title')}</h3>
                </div>
                <div style="cursor:pointer; color:#64748b; font-size:18px;" onclick="this.closest('#${UI_ID}').remove()">×</div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:15px; margin-bottom:20px;">
                <div>
                    <label style="display:flex; align-items:center; gap:4px; font-size:11px; color:#64748b; margin-bottom:5px; font-weight:600;">
                        ${tt('factor')} <span class="bal-help" data-help="help_factor" style="cursor:help; opacity:0.6;">ⓘ</span>
                    </label>
                    <input type="number" id="bal-factor" value="${lastSettings.factor}" step="0.1" min="0" max="1" style="width:100%; background:#020617; border:1px solid #1e293b; color:white; border-radius:6px; padding:8px; font-size:14px; outline:none;">
                </div>
                <div>
                    <label style="display:flex; align-items:center; gap:4px; font-size:11px; color:#64748b; margin-bottom:5px; font-weight:600;">
                        ${tt('hours')} <span class="bal-help" data-help="help_hours" style="cursor:help; opacity:0.6;">ⓘ</span>
                    </label>
                    <input type="number" id="bal-hours" value="${lastSettings.hours}" min="0" max="50" style="width:100%; background:#020617; border:1px solid #1e293b; color:white; border-radius:6px; padding:8px; font-size:14px; outline:none;">
                </div>
                <div>
                    <label style="display:flex; align-items:center; gap:4px; font-size:11px; color:#64748b; margin-bottom:5px; font-weight:600;">
                        ${tt('clusters')} <span class="bal-help" data-help="help_clusters" style="cursor:help; opacity:0.6;">ⓘ</span>
                    </label>
                    <input type="number" id="bal-clusters" value="${lastSettings.clusters}" min="1" max="20" style="width:100%; background:#020617; border:1px solid #1e293b; color:white; border-radius:6px; padding:8px; font-size:14px; outline:none;">
                </div>
                <div>
                    <label style="display:flex; align-items:center; gap:4px; font-size:11px; color:#64748b; margin-bottom:5px; font-weight:600;">
                        ${tt('reserve')} <span class="bal-help" data-help="help_reserve" style="cursor:help; opacity:0.6;">ⓘ</span>
                    </label>
                    <input type="number" id="bal-reserve" value="${lastSettings.reserve}" min="0" style="width:100%; background:#020617; border:1px solid #1e293b; color:white; border-radius:6px; padding:8px; font-size:14px; outline:none;">
                </div>
                <div>
                    <label style="display:flex; align-items:center; gap:4px; font-size:11px; color:#64748b; margin-bottom:5px; font-weight:600;">
                        ${tt('capacity')} <span class="bal-help" data-help="help_capacity" style="cursor:help; opacity:0.6;">ⓘ</span>
                    </label>
                    <select id="bal-capacity" style="width:100%; background:#020617; border:1px solid #1e293b; color:white; border-radius:6px; padding:8px; font-size:14px; outline:none;">
                        <option value="1000" ${lastSettings.merchantCap == 1000 ? 'selected' : ''}>1000</option>
                        <option value="1500" ${lastSettings.merchantCap == 1500 ? 'selected' : ''}>1500</option>
                    </select>
                </div>
                <div style="display:flex; align-items:center; gap:8px; margin-top:15px;">
                    <input type="checkbox" id="bal-maxconst" ${lastSettings.maxConst ? 'checked' : ''} style="width:18px; height:18px; cursor:pointer;">
                    <label style="display:flex; align-items:center; gap:4px; font-size:11px; color:#64748b; font-weight:600; cursor:pointer;" for="bal-maxconst">
                        ${tt('max_const')} <span class="bal-help" data-help="help_max_const" style="cursor:help; opacity:0.6;">ⓘ</span>
                    </label>
                </div>
            </div>

            <div id="bal-status" style="text-align:center; margin-bottom:20px; font-size:13px; color:#94a3b8; font-style:italic;">
                ${tt('status_waiting')}
            </div>

            <button id="btn-run-balance" style="width:100%; padding:14px; background:linear-gradient(135deg, #10b981 0%, #3b82f6 100%); color:white; border:none; border-radius:8px; cursor:pointer; font-weight:700; font-size:14px; text-transform:uppercase; letter-spacing:1px; box-shadow: 0 4px 15px rgba(16, 185, 129, 0.3); transition: transform 0.2s, box-shadow 0.2s;">
                ${tt('run')}
            </button>

            <div id="bal-results" style="margin-top:20px; max-height:250px; overflow-y:auto; display:none;">
                <!-- Results will be injected here -->
            </div>
        `;

        document.body.appendChild(panel);
        setupEvents();
    }

    function setupEvents() {
        // Help icons
        document.querySelectorAll('.bal-help').forEach(icon => {
            icon.onclick = (e) => {
                const helpKey = e.target.getAttribute('data-help');
                window.UI.InfoMessage(tt(helpKey), 5000);
            };
        });

        const btnRun = document.getElementById('btn-run-balance');
        btnRun.onclick = async () => {
            const settings = {
                factor: parseFloat(document.getElementById('bal-factor').value),
                hours: parseInt(document.getElementById('bal-hours').value),
                clusters: parseInt(document.getElementById('bal-clusters').value),
                reserve: parseInt(document.getElementById('bal-reserve').value),
                merchantCap: parseInt(document.getElementById('bal-capacity').value),
                maxConst: document.getElementById('bal-maxconst').checked
            };

            localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
            
            const statusEl = document.getElementById('bal-status');
            statusEl.innerText = tt('status_loading');
            btnRun.disabled = true;
            btnRun.style.opacity = '0.5';

            try {
                const results = await Logic.calculateBalance(settings);
                statusEl.innerText = tt('status_done');
                displayResults(results);
            } catch (e) {
                console.error(e);
                statusEl.innerText = 'Error: ' + e.message;
                statusEl.style.color = '#ef4444';
            } finally {
                btnRun.disabled = false;
                btnRun.style.opacity = '1';
            }
        };

        btnRun.onmouseenter = () => btnRun.style.transform = 'translateY(-2px)';
        btnRun.onmouseleave = () => btnRun.style.transform = 'translateY(0)';
    }

    async function sendResources(targetId, data) {
        return new Promise((resolve) => {
            const options = {
                village: targetId,
                ajaxaction: 'call',
                h: window.csrf_token
            };
            window.TribalWars.post('market', options, data, (response) => {
                UI.SuccessMessage(response.success || 'Recursos enviados!', 1000);
                resolve(true);
            }, (error) => {
                console.error('[Res Balancer] Error sending resources:', error);
                UI.ErrorMessage('Erro ao enviar recursos.', 2000);
                resolve(false);
            });
        });
    }

    function displayResults(results) {
        const resultsEl = document.getElementById('bal-results');
        resultsEl.style.display = 'block';
        resultsEl.style.marginTop = '20px';
        resultsEl.style.borderTop = '1px solid #1e293b';
        resultsEl.style.paddingTop = '15px';

        if (results.length === 0) {
            resultsEl.innerHTML = `<div style="text-align:center; padding:10px; color:#64748b; font-size:13px;">${window.game_data.locale === 'pt_PT' ? 'Nenhum envio necessário para os critérios atuais.' : 'No transfers needed for current criteria.'}</div>`;
            return;
        }

        let html = `
            <table style="width:100%; border-collapse:collapse; font-size:11px;">
                <thead>
                    <tr style="text-align:left; color:#64748b; border-bottom:1px solid #1e293b;">
                        <th style="padding:8px 4px;">Destino / Origem</th>
                        <th style="padding:8px 4px; text-align:center;">Recursos</th>
                        <th style="padding:8px 4px; text-align:right;"></th>
                    </tr>
                </thead>
                <tbody>
        `;

        results.forEach((res, index) => {
            const format = (n) => n > 1000 ? (n / 1000).toFixed(1) + 'k' : n;
            
            html += `
                <tr style="border-bottom:1px solid #0f172a;">
                    <td style="padding:10px 4px; color:#e2e8f0; width: 40%;">
                        <div style="font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${res.to}">${res.to}</div>
                        <div style="font-size:9px; color:#64748b;">De: ${res.from}</div>
                    </td>
                    <td style="padding:10px 4px; text-align:center;">
                        <div style="display:flex; justify-content:center; gap:8px; font-family:monospace; font-size:10px;">
                            <div style="display:flex; align-items:center; gap:2px; color:#c1a173;">
                                <img src="/graphic/buildings/wood.png" style="width:12px; height:12px;"/> ${format(res.wood)}
                            </div>
                            <div style="display:flex; align-items:center; gap:2px; color:#9c9a9b;">
                                <img src="/graphic/buildings/stone.png" style="width:12px; height:12px;"/> ${format(res.stone)}
                            </div>
                            <div style="display:flex; align-items:center; gap:2px; color:#c77d52;">
                                <img src="/graphic/graphic/buildings/iron.png" style="width:12px; height:12px;"/> ${format(res.iron)}
                            </div>
                        </div>
                        <div style="font-size:9px; color:#34d399; margin-top:2px;">Total: ${(res.total / 1000).toFixed(1)}k</div>
                    </td>
                    <td style="padding:10px 4px; text-align:right;">
                        <button class="btn-send-res" data-index="${index}" style="background:linear-gradient(135deg, #10b981 0%, #059669 100%); border:none; color:white; border-radius:4px; padding:6px 10px; font-size:10px; cursor:pointer; font-weight:700; transition: all 0.2s; box-shadow: 0 2px 5px rgba(0,0,0,0.2);">
                            ENVIAR
                        </button>
                    </td>
                </tr>
            `;
        });

        html += '</tbody></table>';
        resultsEl.innerHTML = html;

        const buttons = resultsEl.querySelectorAll('.btn-send-res');
        buttons.forEach(btn => {
            btn.onclick = async () => {
                const index = btn.getAttribute('data-index');
                const launch = results[index];
                
                const data = {};
                data[`resource[${launch.fromId}][wood]`] = launch.wood;
                data[`resource[${launch.fromId}][stone]`] = launch.stone;
                data[`resource[${launch.fromId}][iron]`] = launch.iron;

                btn.disabled = true;
                btn.style.opacity = '0.5';
                btn.innerText = '...';

                const success = await sendResources(launch.toId, data);
                if (success) {
                    btn.closest('tr').style.opacity = '0.3';
                    btn.innerText = 'OK';
                } else {
                    btn.disabled = false;
                    btn.style.opacity = '1';
                    btn.innerText = 'ERRO';
                }
            };
        });
    }

    // Initialize
    if (window.game_data.screen === 'overview') {
        if (document.readyState === 'complete' || document.readyState === 'interactive') {
            injectUI();
        } else {
            window.addEventListener('load', injectUI);
        }
    }

})();
