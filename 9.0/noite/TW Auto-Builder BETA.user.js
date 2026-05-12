// ==UserScript==
// @name         TW Auto-Builder BETA
// @namespace    https://github.com/fil7rms-gif/filrms
// @version      9.0.0-beta
// @description  Gestor automático de construção com suporte a atualizações automáticas [VERSÃO BETA]
// @author       quesalhas
// @homepageURL  https://github.com/fil7rms-gif/filrms
// @supportURL   https://github.com/fil7rms-gif/filrms/issues
// @match        *://*.tribalwars.com.pt/*
// @match        *://*.tribalwars.com/*
// @match        *://*.tribalwars.net/*
// @match        *://*.tribalwars.pl/*
// @match        *://*.tribalwars.org/*
// @match        *://*.plemiona.pl/*
// @match        *://*.die-staemme.de/*
// @include      *://*.tribalwars.com.pt/*
// @installURL   https://cdn.jsdelivr.net/gh/fil7rms-gif/filrms@main/TW_AutoBuilder.user.js
// @updateURL    https://cdn.jsdelivr.net/gh/fil7rms-gif/filrms@main/TW_AutoBuilder.user.js
// @downloadURL  https://cdn.jsdelivr.net/gh/fil7rms-gif/filrms@main/TW_AutoBuilder.user.js
// @grant        none
// ==/UserScript==

/*
 * Changelog:
 * v8.2.3 - Correção crítica de timer: Usa Date.now() para calcular tempo real, eliminando atrasos em abas inativas/minimizadas (throttling).
 * v8.2.2 - Correção de renderização parcial: percentagem do armazém arredondada e fila recente sem [object Object].
 * v8.2.1 - Otimização de UI: Atualização de elementos específicos para evitar fecho do dropdown de estratégia.
 * v8.2.0 - UI atualizada: Substituída info "Anti-Bot" por "Sessão" e "Conta". Contador de obras persistente.
 * v8.1.9 - Melhoria na detecção de timers da fila e status detalhado em fila cheia.
 * v8.1.8 - Corrigido erro de escala na humanização que causava esperas de minutos em vez de segundos.
 * v8.1.7 - Detecção de Conta Premium reforçada para permitir 5 construções na fila.
 * v8.1.6 - Correção de "Double Humanization" no timer e melhoria na detecção de produção decimal.
 * v8.1.5 - Otimização de cálculos de tempo e correção definitiva de esperas anormais.
 * v8.1.4 - Corrige esperas gigantes por leitura incorreta de recursos/producao e limita esperas anormais.
 * v8.1.3 - URLs de instalação/atualização alteradas para jsDelivr para evitar falhas no raw.githubusercontent.com.
 * v8.1.2 - Metadados reforçados para atualizações automáticas via GitHub/Tampermonkey.
 * v8.1.1 - Interface atualizada para compatibilidade com a versão atual do Tribal Wars.
 * v8.1.0 - Remoção de painel e ações fora da página Principal. Limites de espera (max 24h).
 * v8.0.2 - URLs de atualização alteradas para GitHub raw. Correção de limites de espera anormal.
 * v8.0.0 - Sistema anti-deteção v8.0, humanização melhorada, suporte a estratégias.
 */

(function () {
    'use strict';

    // Detectar versão actualizada
    // ========================================================================
    // O script vai ler de cima para baixo. Se um edifício já estiver no nível
    // desejado, ele passa para o próximo da lista.
    // Podes editar à vontade! Nomes: main, wood, stone, iron, farm, storage, 
    // barracks, smith, stable, wall, garage, market, hide, academy, snob.
    // CONFIGURAÇÕES GLOBAIS v4.0
    const AUTO_NEXT_VILLAGE = true;

    // NOVO: Configurações de Notificações
    const NOTIFICATIONS = {
        enabled: localStorage.getItem('tw_autobuilder_notifications') !== 'false',
        storageThreshold: 90,
        attackAlert: true,
        constructionComplete: true
    };

    // NOVO: Configurações de Modo Defesa
    const DEFENSE_MODE = {
        enabled: localStorage.getItem('tw_autobuilder_defense_mode') === 'true',
        autoWall: true,
        autoHide: true,
        pauseOnAttack: false
    };

    // NOVO: Configurações Ultra-Stealth
    const ULTRA_STEALTH = {
        enabled: localStorage.getItem('tw_autobuilder_ultra_stealth') === 'true',
        peakHours: [19, 20, 21], // Horas de pico (19h-22h)
        reducedActivity: 0.5 // 50% da atividade normal
    };

    // NOVO: Configurações de Estatísticas
    const STATS_CONFIG = {
        enabled: true,
        trackResourceLoss: true,
        trackConstructionTimes: true,
        maxHistoryDays: 7
    };

    // NOVO: Modo Farm (template de construção focado em farming)
    const FARM_MODE = {
        enabled: localStorage.getItem('tw_autobuilder_farm_mode') === 'true',
        order: [
            ['wood',1],['stone',1],['iron',1],
            ['barracks',1],['barracks',2],['barracks',3],
            ['stable',1],['stable',2],
            ['wall',1],['wall',2],['wall',3],
            ['hide',1],['hide',2],['hide',3],['hide',4],['hide',5]
        ]
    };

    // NOVO: Auto-ajuste de estratégia
    const AUTO_ADJUST = {
        enabled: localStorage.getItem('tw_autobuilder_auto_adjust') !== 'false',
        checkInterval: 30, // minutos
        thresholds: {
            storageFull: 85, // Se armazém > 85% durante 3 verificações
            popFull: 85,     // Se pop > 85% durante 3 verificações
            resourceStagnant: 3 // Se recursos iguais por 3 verificações
        }
    };

    // NOVO: Modo Sniper (construir no momento exato)
    const SNIPER_MODE = {
        enabled: localStorage.getItem('tw_autobuilder_sniper') === 'true',
        windowSeconds: 15, // Janela de 15 segundos antes do fim
        preQueue: true     // Adicionar à fila antes de acabar
    };

    // NOVO: Gestor de Rotação de Aldeias
    const VILLAGE_ROTATION = {
        enabled: localStorage.getItem('tw_autobuilder_rotation') === 'true',
        minTimePerVillage: 30, // segundos mínimo em cada aldeia
        priorityByResources: true, // Priorizar aldeias com mais recursos
        rotationOrder: JSON.parse(localStorage.getItem('tw_autobuilder_rotation_order') || '[]'), // Ordem específica
        currentIndex: parseInt(localStorage.getItem('tw_autobuilder_rotation_index') || '0', 10)
    };

    // NOVO: Deteção de Resource Pushes
    const RESOURCE_PUSH = {
        enabled: localStorage.getItem('tw_autobuilder_resource_push') !== 'false',
        detectIncoming: true,
        pauseOnPush: true,
        pushThreshold: 1000 // Mínimo de recursos recebidos para considerar
    };

    // NOVO: Modo Férias/Away
    const AWAY_MODE = {
        enabled: localStorage.getItem('tw_autobuilder_away_mode') === 'true',
        until: parseInt(localStorage.getItem('tw_autobuilder_away_until') || '0', 10),
        longBuildingsOnly: true, // Apenas edifícios longos
        extendedReload: 2 * 3600, // 2 horas entre reloads
        minBuildTime: 1800 // 30 minutos mínimo de construção
    };

    // buildOrder precisa ser declarado antes de TEMPLATES
    // Será definido abaixo, mas TEMPLATES vai referenciá-lo via função
    let buildOrderRef = null;
    
    // NOVO: Templates de Construção
    const TEMPLATES = {
        current: localStorage.getItem('tw_autobuilder_template') || 'default',
        available: {
            get default() { return buildOrderRef || []; },
            get farm() { return FARM_MODE.order; },
            noble: [
                ['main',20],['smith',20],['market',10],['academy',1]
            ],
            defense: [
                ['wall',20],['barracks',15],['hide',10],['farm',20]
            ],
            economy: [
                ['wood',20],['stone',20],['iron',20],['storage',20],['farm',20]
            ],
            offensive: [
                ['barracks',20],['stable',15],['smith',15],['garage',10],['wall',10]
            ]
        }
    };

    // NOVO: Modo Guerra (War Mode)
    const WAR_MODE = {
        enabled: localStorage.getItem('tw_autobuilder_war_mode') === 'true',
        autoActivate: true,
        attackThreshold: 2, // Ativar se 2+ ataques da mesma tribo
        priority: ['wall', 'hide', 'barracks', 'stable'],
        pauseExpensive: true, // Pausar academy/snob
        lastActivated: parseInt(localStorage.getItem('tw_autobuilder_war_last') || '0', 10)
    };

    // NOVO: Análise de Eficiência
    const EFFICIENCY = {
        enabled: localStorage.getItem('tw_autobuilder_efficiency') !== 'false',
        trackRPM: true, // Recursos Por Minuto
        showROI: true,  // Return on Investment
        compareAlternatives: true
    };

    // NOVO: Controlo Inteligente de Fila
    const SMART_QUEUE = {
        enabled: localStorage.getItem('tw_autobuilder_smart_queue') !== 'false',
        reserveSlot: true, // Reservar 1 slot para emergências
        slotThreshold: 80, // Se armazém > 80%, manter slot livre
        autoReorder: false // Reordenar fila se possível (Premium only)
    };

    // NOVO: Deteção de Idle
    const IDLE_DETECTION = {
        enabled: localStorage.getItem('tw_autobuilder_idle') !== 'false',
        idleThreshold: 10 * 60 * 1000, // 10 minutos
        reduceRefresh: true,
        autoResume: true,
        notifyOnIdle: true
    };

    // NOVO: Quests Automáticas
    const QUESTS = {
        enabled: localStorage.getItem('tw_autobuilder_quests') === 'true',
        prioritizeQuestBuildings: true,
        trackProgress: true,
        autoClaim: false // Claim rewards automaticamente
    };

    // NOVO: Simulador de Custo
    const COST_SIMULATOR = {
        enabled: localStorage.getItem('tw_autobuilder_cost_sim') !== 'false',
        showTotalForOrder: true,
        showMissingResources: true,
        timeToTarget: true
    };

    // NOVO: Integração TW Stats
    const TW_STATS = {
        enabled: localStorage.getItem('tw_autobuilder_twstats') !== 'false',
        showRanking: true,
        dailyGoals: true,
        compareOthers: false
    };

    // NOVO: Modo Fantasma (Ghost Mode)
    const GHOST_MODE = {
        enabled: localStorage.getItem('tw_autobuilder_ghost') === 'false', // Default OFF (mais seguro)
        randomizeName: true,
        silentConsole: true,
        encryptedComms: false
    };

    // NOVO: Melhorias Técnicas - Rate Limiting
    const RATE_LIMIT = {
        enabled: true,
        tokens: 10, // Tokens disponíveis
        maxTokens: 10,
        refillRate: 60000, // 1 token por minuto
        lastRefill: Date.now()
    };

    // NOVO: Melhorias Técnicas - Retry Exponencial
    const EXPONENTIAL_RETRY = {
        enabled: true,
        baseDelay: 5000, // 5 segundos base
        maxDelay: 300000, // 5 minutos máximo
        maxRetries: 5,
        currentRetry: 0
    };

    // NOVO: Melhorias Técnicas - Circuit Breaker
    const CIRCUIT_BREAKER = {
        enabled: true,
        failures: 0,
        threshold: 3, // Abrir após 3 falhas
        timeout: 300000, // 5 minutos aberto
        state: 'CLOSED', // CLOSED, OPEN, HALF_OPEN
        lastFailure: 0
    };

    // NOVO: Memoization cache
    const MEMO_CACHE = new Map();
    const MEMO_TTL = 60000; // 1 minuto

    // NOVO: Debounce para atualizações do painel
    let panelUpdateTimeout = null;
    const PANEL_DEBOUNCE = 100; // 100ms

    const STRATEGIES = {
        agressivo: {
            STORAGE_THRESHOLD: 80,
            POPULATION_THRESHOLD: 85,
            FOCO: 'militar'
        },
        economico: {
            STORAGE_THRESHOLD: 95,
            POPULATION_THRESHOLD: 95,
            FOCO: 'recursos'
        },
        hibrido: {
            STORAGE_THRESHOLD: 90,
            POPULATION_THRESHOLD: 90,
            FOCO: 'equilibrado'
        }
    };

    let STRATEGY = localStorage.getItem('tw_autobuilder_strategy') || 'hibrido';
    if (!STRATEGIES[STRATEGY]) {
        STRATEGY = 'hibrido';
        localStorage.setItem('tw_autobuilder_strategy', STRATEGY);
    }
    let CURRENT_STRATEGY = STRATEGIES[STRATEGY];

    let STORAGE_THRESHOLD = CURRENT_STRATEGY.STORAGE_THRESHOLD;
    let POPULATION_THRESHOLD = CURRENT_STRATEGY.POPULATION_THRESHOLD;

    const MAX_WAIT_SECONDS = 4 * 3600; // limitar esperas anormais a 4h (era 24h, mas 24h sugere erro de cálculo)
    const MAX_PURGE_MATCH_SECONDS = 7 * 24 * 3600; // ignorar timers impossíveis acima de 7 dias

    // CONFIGURAÇÕES DE HUMANIZAÇÃO (Protocolo Biológico)
    const HORA_DORMIR = 1;  // Começa a dormir às 01:xx
    const HORA_ACORDAR = 7; // Acorda às 07:xx
    const CHANCE_MICRO_BREAK = 0.15; // 15% de chance de "ignorar" uma construção para parecer humano

    const buildOrder = [
        ['main',1],['wood',1],['stone',1],['iron',1],
        ['wood',2],['stone',2],['iron',2],
        ['main',2],['main',3],
        ['barracks',1],
        ['wood',3],['stone',3],['iron',3],
        ['storage',2],['farm',2],
        ['wood',4],['stone',4],['iron',4],
        ['wood',5],['stone',5],['iron',5],
        ['main',4],['main',5],
        ['barracks',2],['barracks',3],
        ['storage',3],['farm',3],
        ['wood',6],['stone',6],['iron',6],
        ['wall',1],
        ['hide',1],['hide',2],['hide',3],['hide',4],['hide',5],
        ['main',6],['main',7],
        ['barracks',4],['barracks',5],
        ['smith',1],
        ['wood',7],['stone',7],['iron',7],
        ['wood',8],['stone',8],['iron',8],
        ['wood',9],['stone',9],['iron',9],
        ['wood',10],['stone',10],['iron',10],
        ['storage',4],['storage',5],
        ['farm',4],['farm',5],
        ['main',8],['main',9],['main',10],
        ['smith',2],['smith',3],['smith',4],['smith',5],
        ['stable',1],
        ['market',1],
        ['statue',1],
        ['wood',11],['stone',11],['iron',11],
        ['wood',12],['stone',12],['iron',12],
        ['wood',13],['stone',13],['iron',13],
        ['wood',14],['stone',14],['iron',14],
        ['wood',15],['stone',15],['iron',15],
        ['farm',6],['farm',7],['farm',8],['farm',9],['farm',10],
        ['storage',6],['storage',7],['storage',8],['storage',9],['storage',10],
        ['stable',2],['stable',3],['stable',4],['stable',5],
        ['main',11],['main',12],['main',13],['main',14],['main',15],
        ['barracks',6],['barracks',7],['barracks',8],['barracks',9],['barracks',10],
        ['wall',2],['wall',3],['wall',4],['wall',5],['wall',6],['wall',7],['wall',8],['wall',9],['wall',10],
        ['wood',16],['stone',16],['iron',16],
        ['wood',17],['stone',17],['iron',17],
        ['wood',18],['stone',18],['iron',18],
        ['wood',19],['stone',19],['iron',19],
        ['wood',20],['stone',20],['iron',20],
        ['farm',11],['farm',12],['farm',13],['farm',14],['farm',15],
        ['storage',11],['storage',12],['storage',13],['storage',14],['storage',15],
        ['main',16],['main',17],['main',18],['main',19],['main',20],
        ['smith',6],['smith',7],['smith',8],['smith',9],['smith',10],
        ['smith',11],['smith',12],['smith',13],['smith',14],['smith',15],
        ['market',2],['market',3],['market',4],['market',5],
        ['stable',6],['stable',7],['stable',8],['stable',9],['stable',10],
        ['garage',1],
        ['smith',16],['smith',17],['smith',18],['smith',19],['smith',20],
        ['academy',1],
        ['wood',21],['stone',21],['iron',21],
        ['wood',22],['stone',22],['iron',22],
        ['wood',23],['stone',23],['iron',23],
        ['wood',24],['stone',24],['iron',24],
        ['wood',25],['stone',25],['iron',25],
        ['farm',16],['farm',17],['farm',18],['farm',19],['farm',20],
        ['storage',16],['storage',17],['storage',18],['storage',19],['storage',20],
        ['barracks',11],['barracks',12],['barracks',13],['barracks',14],['barracks',15],
        ['barracks',16],['barracks',17],['barracks',18],['barracks',19],['barracks',20],
        ['stable',11],['stable',12],['stable',13],['stable',14],['stable',15],
        ['wall',11],['wall',12],['wall',13],['wall',14],['wall',15],
        ['market',6],['market',7],['market',8],['market',9],['market',10],
        ['market',11],['market',12],['market',13],['market',14],['market',15],
        ['garage',2],['garage',3],['garage',4],['garage',5],
        ['wood',26],['stone',26],['iron',26],
        ['wood',27],['stone',27],['iron',27],
        ['wood',28],['stone',28],['iron',28],
        ['wood',29],['stone',29],['iron',29],
        ['wood',30],['stone',30],['iron',30],
        ['storage',21],['storage',22],['storage',23],['storage',24],['storage',25],
        ['storage',26],['storage',27],['storage',28],['storage',29],['storage',30],
        ['farm',21],['farm',22],['farm',23],['farm',24],['farm',25],
        ['farm',26],['farm',27],['farm',28],['farm',29],['farm',30],
        ['barracks',21],['barracks',22],['barracks',23],['barracks',24],['barracks',25],
        ['stable',16],['stable',17],['stable',18],['stable',19],['stable',20],
        ['garage',6],['garage',7],['garage',8],['garage',9],['garage',10],
        ['market',16],['market',17],['market',18],['market',19],['market',20],
        ['wall',16],['wall',17],['wall',18],['wall',19],['wall',20]
    ];

    // Versao centralizada para facil atualizacao
    const VERSION_ATUAL = '9.0.0-beta';
    const LOG_PREFIX = `[Auto-Builder BETA v${VERSION_ATUAL}]`;

    // Detectar versao actualizada
    const VERSION_ANTERIOR = localStorage.getItem('tw_autobuilder_version');
    if (VERSION_ANTERIOR && VERSION_ANTERIOR !== VERSION_ATUAL) {
        console.log(`${LOG_PREFIX} Versao atualizada: ${VERSION_ANTERIOR} -> ${VERSION_ATUAL}. Atualizacoes aplicadas!`);
        localStorage.removeItem('twAutoBuilder_hist');
    }
    localStorage.setItem('tw_autobuilder_version', VERSION_ATUAL);

    // ========================================================================
    // SISTEMA ANTI-DETEÇÃO v8.0
    // ========================================================================
    const ANTI_BOT = {
        enabled: true,
        mouseJitter: true,
        randomDelays: true,
        patternBreak: true,
        lastAction: Date.now(),
        actionCount: 0,
        sessionStart: Date.now()
    };

    // Randomização avançada - distribuição normal mais realista
    function randomNormal(mean, stdDev) {
        let u = 0, v = 0;
        while(u === 0) u = Math.random();
        while(v === 0) v = Math.random();
        return Math.abs(mean + stdDev * Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v));
    }

    // Delay humanizado com padrões irregulares
    function humanizedDelay(base, variance = 0.3) {
        if (!ANTI_BOT.randomDelays) return base;
        const variation = base * variance;
        const delay = randomNormal(base, variation);
        // Adicionar "micro-pausas" proporcionais para evitar saltos de escala (s vs ms)
        if (Math.random() < 0.05) {
            const extra = base * 0.15; // Adiciona 15% extra como "reflexão"
            return delay + randomNormal(extra, extra * 0.2);
        }
        return delay;
    }

    const nomesPt = {
        'main':'Edifício Principal','wood':'Bosque','stone':'Poço de Argila','iron':'Mina de Ferro',
        'farm':'Fazenda','storage':'Armazém','barracks':'Quartel','smith':'Ferreiro',
        'stable':'Estábulo','wall':'Muralha','market':'Mercado','academy':'Academia',
        'statue':'Estátua','hide':'Esconderijo','garage':'Oficina'
    };

    const REQUISITOS_TW = {
        'barracks': { 'main': 3 },
        'smith': { 'main': 5, 'barracks': 1 },
        'market': { 'main': 3, 'storage': 2 },
        'stable': { 'main': 10, 'barracks': 5, 'smith': 5 },
        'garage': { 'main': 10, 'smith': 10 },
        'academy': { 'main': 20, 'smith': 20, 'market': 10 },
        'wall': { 'barracks': 1 },
        'snob': { 'academy': 1 }
    };

    // (humanizar movido para depois da verificação de sono)

    // ========================================================================
    // ========================================================================
    // ESTADO E PAINEL VISUAL
    // (definidos ANTES da verificação de sono para que o painel apareça sempre)
    // ========================================================================
    let _intervalId = null;
    let estadoAtual = {
        status: 'A inicializar...', timer: '--', proximo: 'A calcular...',
        populacao: null, armazem: null, aldeia: null, obraRecente: null, minimizado: false,
        temPremium: false, acoes: parseInt(localStorage.getItem('tw_autobuilder_session_actions') || '0', 10),
        pausado: false,
        recursos: { wood: 0, stone: 0, iron: 0 },
        modoDormir: false,
        historicoAcoes: [],
        sessaoInicio: parseInt(localStorage.getItem('tw_autobuilder_session_start') || Date.now(), 10),
        debugMode: localStorage.getItem('tw_autobuilder_debug_mode') === 'true',
        latencia: 0,
        alertaAtivo: false,
        // NOVO: Estado de ataques
        ataquesDetectados: 0,
        ultimoAtaqueDetectado: null,
        modoDefesaAtivo: false,
        // NOVO: Estatísticas avançadas (inicializado vazio, carregado depois)
        stats: null,
        // NOVO: Histórico de recursos para deteção de estagnação
        historicoRecursos: [],
        // NOVO: Estratégia atual ajustada
        estrategiaAjustada: STRATEGY,
        // NOVO: Previsões calculadas
        previsoes: {
            tempoTotalConstrucao: null,
            tempoAteArmazemCheio: null,
            roiProximaConstrucao: null
        }
    };
    
    // NOVO: Carregar estatísticas após inicialização
    estadoAtual.stats = carregarEstatisticas();

    // Guardar início da sessão no localStorage (se não existir)
    if (!localStorage.getItem('tw_autobuilder_session_start')) {
        localStorage.setItem('tw_autobuilder_session_start', estadoAtual.sessaoInicio);
    }

    // ===================================================================
    // NOVO: Melhorias Técnicas - Funções Auxiliares
    // ===================================================================
    
    // Rate Limiting - Token Bucket
    function checkRateLimit() {
        if (!RATE_LIMIT.enabled) return true;
        
        const now = Date.now();
        const timePassed = now - RATE_LIMIT.lastRefill;
        const tokensToAdd = Math.floor(timePassed / RATE_LIMIT.refillRate);
        
        if (tokensToAdd > 0) {
            RATE_LIMIT.tokens = Math.min(RATE_LIMIT.maxTokens, RATE_LIMIT.tokens + tokensToAdd);
            RATE_LIMIT.lastRefill = now;
        }
        
        if (RATE_LIMIT.tokens > 0) {
            RATE_LIMIT.tokens--;
            return true;
        }
        
        logDebug('RATE-LIMIT', 'Sem tokens disponíveis, aguardando...');
        return false;
    }
    
    // Circuit Breaker
    function checkCircuitBreaker() {
        if (!CIRCUIT_BREAKER.enabled) return true;
        
        const now = Date.now();
        
        if (CIRCUIT_BREAKER.state === 'OPEN') {
            if (now - CIRCUIT_BREAKER.lastFailure > CIRCUIT_BREAKER.timeout) {
                CIRCUIT_BREAKER.state = 'HALF_OPEN';
                logDebug('CIRCUIT', 'Circuit breaker: HALF_OPEN (testando)');
            } else {
                logDebug('CIRCUIT', 'Circuit breaker: OPEN (aguardando)');
                return false;
            }
        }
        
        return true;
    }
    
    function recordSuccess() {
        if (!CIRCUIT_BREAKER.enabled) return;
        
        if (CIRCUIT_BREAKER.state === 'HALF_OPEN') {
            CIRCUIT_BREAKER.state = 'CLOSED';
            CIRCUIT_BREAKER.failures = 0;
            logDebug('CIRCUIT', 'Circuit breaker: CLOSED (sucesso)');
        }
        
        EXPONENTIAL_RETRY.currentRetry = 0;
    }
    
    function recordFailure() {
        if (!CIRCUIT_BREAKER.enabled) return;
        
        CIRCUIT_BREAKER.failures++;
        CIRCUIT_BREAKER.lastFailure = Date.now();
        
        if (CIRCUIT_BREAKER.failures >= CIRCUIT_BREAKER.threshold) {
            CIRCUIT_BREAKER.state = 'OPEN';
            logDebug('CIRCUIT', `Circuit breaker: OPEN após ${CIRCUIT_BREAKER.failures} falhas`);
            sendNotification('Circuit Breaker Ativado', 'Muitas falhas detectadas. Pausando por 5 minutos.', '⚠️');
        }
    }
    
    // Retry Exponencial
    function getRetryDelay() {
        if (!EXPONENTIAL_RETRY.enabled) return 5000;
        
        const delay = Math.min(
            EXPONENTIAL_RETRY.baseDelay * Math.pow(2, EXPONENTIAL_RETRY.currentRetry),
            EXPONENTIAL_RETRY.maxDelay
        );
        
        EXPONENTIAL_RETRY.currentRetry = Math.min(
            EXPONENTIAL_RETRY.currentRetry + 1,
            EXPONENTIAL_RETRY.maxRetries
        );
        
        return delay;
    }
    
    // Memoization
    function memoize(key, fn, ttl = MEMO_TTL) {
        const cached = MEMO_CACHE.get(key);
        if (cached && (Date.now() - cached.time < ttl)) {
            return cached.value;
        }
        
        const result = fn();
        MEMO_CACHE.set(key, { value: result, time: Date.now() });
        return result;
    }
    
    function clearMemoCache() {
        const now = Date.now();
        for (const [key, value] of MEMO_CACHE.entries()) {
            if (now - value.time > MEMO_TTL) {
                MEMO_CACHE.delete(key);
            }
        }
    }
    
    // Debounce para painel
    function debouncedPanelUpdate() {
        if (panelUpdateTimeout) {
            clearTimeout(panelUpdateTimeout);
        }
        panelUpdateTimeout = setTimeout(() => {
            atualizarPainel();
            panelUpdateTimeout = null;
        }, PANEL_DEBOUNCE);
    }

    // ===================================================================
    // NOVO: Funções de Funcionalidades Avançadas
    // ===================================================================
    
    // Sniper Mode - Verificar se está na janela de tempo
    function checkSniperWindow(containerFila) {
        if (!SNIPER_MODE.enabled) return { shouldBuild: true, waitTime: 0 };
        
        const fila = lerFilaConstrucao(containerFila);
        if (fila.length === 0) return { shouldBuild: true, waitTime: 0 };
        
        // Encontrar o edifício que acaba primeiro
        let menorTempo = Infinity;
        for (const item of fila) {
            if (item.segundos !== null && item.segundos < menorTempo) {
                menorTempo = item.segundos;
            }
        }
        
        if (menorTempo <= SNIPER_MODE.windowSeconds) {
            logDebug('SNIPER', `Na janela! Próximo acaba em ${menorTempo}s`);
            return { shouldBuild: true, waitTime: Math.max(0, menorTempo - 2) };
        }
        
        return { shouldBuild: false, waitTime: menorTempo - SNIPER_MODE.windowSeconds };
    }
    
    // Village Rotation - Próxima aldeia na rotação
    function getNextRotationVillage() {
        if (!VILLAGE_ROTATION.enabled) return null;
        
        const villages = game_data?.player?.villages || [];
        if (villages.length <= 1) return null;
        
        let nextIndex;
        
        if (VILLAGE_ROTATION.rotationOrder.length > 0) {
            // Usar ordem definida pelo utilizador
            nextIndex = (VILLAGE_ROTATION.currentIndex + 1) % VILLAGE_ROTATION.rotationOrder.length;
            const targetVillageId = VILLAGE_ROTATION.rotationOrder[nextIndex];
            VILLAGE_ROTATION.currentIndex = nextIndex;
            localStorage.setItem('tw_autobuilder_rotation_index', nextIndex);
            return villages.find(v => v.id === targetVillageId);
        } else if (VILLAGE_ROTATION.priorityByResources) {
            // Priorizar aldeia com mais recursos totais
            const villageResources = villages.map(v => {
                const total = (v.wood || 0) + (v.stone || 0) + (v.iron || 0);
                return { village: v, total };
            });
            villageResources.sort((a, b) => b.total - a.total);
            return villageResources[0]?.village || villages[VILLAGE_ROTATION.currentIndex % villages.length];
        } else {
            // Rotação simples
            nextIndex = (VILLAGE_ROTATION.currentIndex + 1) % villages.length;
            VILLAGE_ROTATION.currentIndex = nextIndex;
            localStorage.setItem('tw_autobuilder_rotation_index', nextIndex);
            return villages[nextIndex];
        }
    }
    
    // Resource Push Detection
    function checkResourcePush(village) {
        if (!RESOURCE_PUSH.enabled || !village) return { detected: false };
        
        // Verificar recursos recebidos recentemente
        const incomingWood = parseInt(village.incoming_wood || 0, 10);
        const incomingStone = parseInt(village.incoming_stone || 0, 10);
        const incomingIron = parseInt(village.incoming_iron || 0, 10);
        const total = incomingWood + incomingStone + incomingIron;
        
        if (total > RESOURCE_PUSH.pushThreshold) {
            logDebug('RESOURCE-PUSH', `Detectado push de ${total} recursos`);
            return {
                detected: true,
                amount: total,
                breakdown: { wood: incomingWood, stone: incomingStone, iron: incomingIron }
            };
        }
        
        return { detected: false };
    }
    
    // Away Mode - Filtrar buildOrder para edifícios longos
    function getAwayModeBuildOrder(originalOrder) {
        if (!AWAY_MODE.enabled) return originalOrder;
        
        const now = Date.now();
        if (AWAY_MODE.until > 0 && now > AWAY_MODE.until) {
            logDebug('AWAY-MODE', 'Período de away terminado');
            localStorage.removeItem('tw_autobuilder_away_mode');
            localStorage.removeItem('tw_autobuilder_away_until');
            return originalOrder;
        }
        
        // Filtrar apenas edifícios que tipicamente demoram mais tempo
        const longBuildings = ['academy', 'snob', 'main', 'garage', 'stable'];
        const filtered = originalOrder.filter(([name, level]) => {
            // Incluir se é um edifício longo ou se nível é alto (>15)
            return longBuildings.includes(name) || level > 15;
        });
        
        logDebug('AWAY-MODE', `Filtrado para ${filtered.length} construções longas`);
        return filtered.length > 0 ? filtered : originalOrder;
    }
    
    // Templates - Obter buildOrder atual
    function getCurrentBuildOrder() {
        const template = TEMPLATES.available[TEMPLATES.current];
        if (template) {
            logDebug('TEMPLATE', `Usando template: ${TEMPLATES.current}`);
            return template;
        }
        return buildOrder;
    }
    
    function setTemplate(templateName) {
        if (TEMPLATES.available[templateName]) {
            TEMPLATES.current = templateName;
            localStorage.setItem('tw_autobuilder_template', templateName);
            logDebug('TEMPLATE', `Template alterado para: ${templateName}`);
            sendNotification('Template Alterado', `A usar template: ${templateName}`, '📋');
            return true;
        }
        return false;
    }
    
    // War Mode - Verificar e ativar
    function checkWarMode() {
        if (!WAR_MODE.enabled || !WAR_MODE.autoActivate) return false;
        
        const statusAtaques = verificarAtaques();
        if (statusAtaques.detectado && statusAtaques.count >= WAR_MODE.attackThreshold) {
            if (!estadoAtual.modoDefesaAtivo) {
                ativarModoDefesa();
                WAR_MODE.lastActivated = Date.now();
                localStorage.setItem('tw_autobuilder_war_last', WAR_MODE.lastActivated);
                
                // Ajustar prioridades
                if (WAR_MODE.pauseExpensive) {
                    logDebug('WAR-MODE', 'Pausando construções caras (academy/snob)');
                }
                
                sendNotification('Modo Guerra Ativado!', `${statusAtaques.count} ataques detectados. Priorizando defesa!`, '⚔️');
                return true;
            }
        }
        return false;
    }
    
    // Efficiency Analysis
    function calculateEfficiency(village, edificio, nivel) {
        if (!EFFICIENCY.enabled) return null;
        
        const custos = obterCustoEstimado(edificio, nivel);
        const beneficio = obterBeneficioEstimado(edificio);
        
        // Calcular RPM (Recursos Por Minuto) ganhos
        let rpm = 0;
        if (['wood', 'stone', 'iron'].includes(edificio)) {
            const prodAtual = obterProducao(village, edificio);
            const prodNovo = prodAtual * 1.163; // Fator típico de aumento
            rpm = (prodNovo - prodAtual) / 60;
        }
        
        // ROI em minutos
        const totalCusto = custos.total;
        const roi = rpm > 0 ? totalCusto / rpm : Infinity;
        
        return {
            rpm,
            roi,
            custo: totalCusto,
            beneficio,
            score: beneficio / Math.max(1, roi)
        };
    }
    
    // Idle Detection
    function checkIdle() {
        if (!IDLE_DETECTION.enabled) return { isIdle: false };
        
        const now = Date.now();
        const lastAction = ANTI_BOT.lastAction || estadoAtual.sessaoInicio;
        const idleTime = now - lastAction;
        
        if (idleTime > IDLE_DETECTION.idleThreshold) {
            logDebug('IDLE', `Detectado idle por ${Math.floor(idleTime/60000)} minutos`);
            
            if (IDLE_DETECTION.notifyOnIdle && !estadoAtual.pausado) {
                sendNotification('Script em Idle', 'Nenhuma ação detectada há 10+ minutos', '💤');
            }
            
            return {
                isIdle: true,
                idleTime,
                shouldReduce: IDLE_DETECTION.reduceRefresh,
                shouldResume: IDLE_DETECTION.autoResume && estadoAtual.pausado
            };
        }
        
        return { isIdle: false };
    }
    
    // Quests System
    function checkQuestBuildings() {
        if (!QUESTS.enabled || !QUESTS.prioritizeQuestBuildings) return [];
        
        // Tentar detetar quests ativas via game_data ou DOM
        try {
            const questBuildings = [];
            
            // Verificar se há quests de construção no game_data
            if (game_data?.quests) {
                for (const quest of Object.values(game_data.quests)) {
                    if (quest.type === 'build' && quest.building && !quest.completed) {
                        questBuildings.push({
                            name: quest.building,
                            targetLevel: quest.target_level || 1,
                            questId: quest.id,
                            priority: 100 // Alta prioridade
                        });
                    }
                }
            }
            
            return questBuildings;
        } catch(e) {
            return [];
        }
    }
    
    // Cost Simulator
    function simulateBuildOrderCost(order, edificiosAtuais) {
        if (!COST_SIMULATOR.enabled) return null;
        
        let total = { wood: 0, stone: 0, iron: 0 };
        let missing = [];
        
        for (const [nome, alvo] of order) {
            const atual = parseInt(edificiosAtuais[nome] || 0, 10);
            if (atual < alvo) {
                for (let n = atual + 1; n <= alvo; n++) {
                    const custo = obterCustoEstimado(nome, n);
                    total.wood += custo.wood;
                    total.stone += custo.stone;
                    total.iron += custo.iron;
                }
            }
        }
        
        const totalRecursos = total.wood + total.stone + total.iron;
        
        return {
            total,
            totalFormatted: totalRecursos.toLocaleString(),
            missing,
            timeEstimate: null // Seria calculado baseado na produção
        };
    }
    
    // Ghost Mode
    function applyGhostMode() {
        if (!GHOST_MODE.enabled) return;
        
        if (GHOST_MODE.silentConsole) {
            // Substituir console.log para não mostrar nada
            const originalLog = console.log;
            window.console.log = function(...args) {
                // Só logar se contém erro ou se debug mode está ativo
                const msg = args.join(' ');
                if (msg.includes('ERRO') || estadoAtual.debugMode) {
                    originalLog.apply(console, args);
                }
            };
        }
        
        if (GHOST_MODE.randomizeName) {
            // Randomizar IDs do painel
            const randomId = 'tw_' + Math.random().toString(36).substr(2, 9);
            const painel = document.getElementById('twBuilderPanel');
            if (painel) {
                painel.id = randomId;
            }
        }
        
        logDebug('GHOST', 'Ghost mode ativado - rastros minimizados');
    }

    // ===================================================================
    // NOVO: Sistema de Notificações Desktop
    // ===================================================================
    function requestNotificationPermission() {
        if (!('Notification' in window)) return;
        if (Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }

    function sendNotification(title, body, icon = '🔔') {
        if (!NOTIFICATIONS.enabled || !('Notification' in window)) return;
        if (Notification.permission === 'granted') {
            try {
                new Notification(`${icon} TW Auto-Builder`, {
                    body: body,
                    icon: 'https://dspt.innogamescdn.com/asset/79b8f862/theme/round/favicon.png',
                    tag: 'tw-autobuilder-' + Date.now()
                });
            } catch(e) {
                logDebug('ERRO', `Notificação falhou: ${e.message}`);
            }
        }
    }

    // ===================================================================
    // NOVO: Sistema de Estatísticas
    // ===================================================================
    function carregarEstatisticas() {
        try {
            const saved = localStorage.getItem('tw_autobuilder_stats');
            if (saved) {
                return JSON.parse(saved);
            }
        } catch(e) {}
        return {
            construcoesCompletadas: 0,
            recursosPerdidosPorArmazemCheio: { wood: 0, stone: 0, iron: 0 },
            tempoMedioEntreConstrucoes: 0,
            ultimasConstrucoes: [],
            recursosGastos: { wood: 0, stone: 0, iron: 0 },
            tempoTotalSessao: 0,
            estrategiasUsadas: { agressivo: 0, economico: 0, hibrido: 0 }
        };
    }

    function salvarEstatisticas() {
        try {
            localStorage.setItem('tw_autobuilder_stats', JSON.stringify(estadoAtual.stats));
        } catch(e) {
            logDebug('ERRO', 'Falha ao salvar estatísticas');
        }
    }

    function atualizarEstatistica(tipo, dados) {
        if (!STATS_CONFIG.enabled) return;
        
        switch(tipo) {
            case 'construcao':
                estadoAtual.stats.construcoesCompletadas++;
                estadoAtual.stats.ultimasConstrucoes.unshift({
                    nome: dados.nome,
                    nivel: dados.nivel,
                    timestamp: Date.now(),
                    recursos: dados.recursos
                });
                if (estadoAtual.stats.ultimasConstrucoes.length > 20) {
                    estadoAtual.stats.ultimasConstrucoes.pop();
                }
                if (dados.recursos) {
                    estadoAtual.stats.recursosGastos.wood += dados.recursos.wood || 0;
                    estadoAtual.stats.recursosGastos.stone += dados.recursos.stone || 0;
                    estadoAtual.stats.recursosGastos.iron += dados.recursos.iron || 0;
                }
                break;
            case 'recursos_perdidos':
                if (dados.recursos) {
                    estadoAtual.stats.recursosPerdidosPorArmazemCheio.wood += dados.recursos.wood || 0;
                    estadoAtual.stats.recursosPerdidosPorArmazemCheio.stone += dados.recursos.stone || 0;
                    estadoAtual.stats.recursosPerdidosPorArmazemCheio.iron += dados.recursos.iron || 0;
                }
                break;
            case 'estrategia':
                if (dados.estrategia && estadoAtual.stats.estrategiasUsadas[dados.estrategia] !== undefined) {
                    estadoAtual.stats.estrategiasUsadas[dados.estrategia]++;
                }
                break;
        }
        salvarEstatisticas();
    }

    // ===================================================================
    // NOVO: Deteção de Ataques
    // ===================================================================
    function verificarAtaques() {
        try {
            // Método 1: game_data.village.attacks
            if (game_data?.village?.attacks && game_data.village.attacks > 0) {
                return { detectado: true, count: game_data.village.attacks };
            }
            
            // Método 2: Elementos no DOM
            const attackIndicators = [
                '.attack-indicator', '.incoming-attacks', '.village-attacks',
                '[class*="attack"]', '[id*="attack"]'
            ];
            for (const sel of attackIndicators) {
                const el = document.querySelector(sel);
                if (el && el.textContent.match(/\d+/)) {
                    const count = parseInt(el.textContent.match(/\d+/)[0], 10);
                    if (count > 0) return { detectado: true, count };
                }
            }
            
            // Método 3: Verificar na barra de informações
            if (game_data?.village?.incoming) {
                const incoming = game_data.village.incoming;
                if (typeof incoming === 'number' && incoming > 0) {
                    return { detectado: true, count: incoming };
                }
                if (typeof incoming === 'object') {
                    const total = Object.values(incoming).reduce((a, b) => a + (parseInt(b) || 0), 0);
                    if (total > 0) return { detectado: true, count: total };
                }
            }
        } catch(e) {
            logDebug('ERRO', `Verificação de ataques: ${e.message}`);
        }
        return { detectado: false, count: 0 };
    }

    function ativarModoDefesa() {
        if (!DEFENSE_MODE.enabled || estadoAtual.modoDefesaAtivo) return;
        
        estadoAtual.modoDefesaAtivo = true;
        logDebug('DEFESA', 'Modo defesa ativado - priorizando muralha e esconderijo');
        setStatus('🛡️ Modo Defesa: Protegendo aldeia!');
        sendNotification('Modo Defesa Ativado', 'Ataque detectado! Priorizando muralha e esconderijo.', '🛡️');
        
        // Ajustar buildOrder temporariamente
        if (DEFENSE_MODE.autoWall) {
            const wallLevel = parseInt(game_data?.village?.buildings?.wall || 0, 10);
            if (wallLevel < 20) {
                logDebug('DEFESA', `Priorizando Muralha (atual: ${wallLevel})`);
            }
        }
        
        if (DEFENSE_MODE.pauseOnAttack) {
            estadoAtual.pausado = true;
            logDebug('DEFESA', 'Script pausado (configuração pauseOnAttack)');
        }
    }

    // ===================================================================
    // NOVO: Sistema de Forecasting/Previsões
    // ===================================================================
    function calcularPrevisoes(village) {
        if (!village) return;
        
        const previsoes = {
            tempoTotalConstrucao: 0,
            tempoAteArmazemCheio: null,
            roiProximaConstrucao: null
        };
        
        // Calcular tempo total estimado para completar buildOrder
        const edificiosAtuais = village.buildings || {};
        let tempoTotal = 0;
        let itensRestantes = 0;
        
        const orderToUse = FARM_MODE.enabled ? FARM_MODE.order : buildOrder;
        
        for (const [nome, alvo] of orderToUse) {
            const atual = parseInt(edificiosAtuais[nome] || 0, 10);
            if (atual < alvo) {
                itensRestantes += (alvo - atual);
                // Estimativa: tempo médio aumenta com nível
                const nivelMedio = (atual + alvo) / 2;
                tempoTotal += (300 + (nivelMedio * 120)); // ~5min base + 2min por nível
            }
        }
        
        previsoes.tempoTotalConstrucao = tempoTotal;
        
        // Calcular tempo até armazém cheio
        const maxStorage = parseInt(village.storage_max, 10) || 1;
        const wood = parseInt(village.wood, 10) || 0;
        const woodProd = obterProducao(village, 'wood');
        
        if (woodProd > 0 && maxStorage > wood) {
            const espacoLivre = maxStorage - wood;
            const minutosAteCheio = Math.floor((espacoLivre / woodProd) * 60);
            previsoes.tempoAteArmazemCheio = minutosAteCheio;
            
            // Notificar se estiver próximo
            if (minutosAteCheio < 30 && NOTIFICATIONS.enabled) {
                sendNotification('Armazém Quase Cheio', 
                    `Madeira cheia em ~${minutosAteCheio}min. Gaste ou expanda o armazém!`, 
                    '⚠️');
            }
        }
        
        // Calcular ROI da próxima construção
        if (orderToUse.length > 0) {
            const proximo = orderToUse[0];
            const custos = obterCustoEstimado(proximo[0], parseInt(edificiosAtuais[proximo[0]] || 0, 10) + 1);
            const beneficio = obterBeneficioEstimado(proximo[0]);
            previsoes.roiProximaConstrucao = beneficio / Math.max(1, custos.total);
        }
        
        estadoAtual.previsoes = previsoes;
        return previsoes;
    }

    function obterCustoEstimado(edificio, nivel) {
        // Custos base aproximados
        const custosBase = {
            wood: { wood: 50, stone: 60, iron: 40 },
            stone: { wood: 65, stone: 55, iron: 50 },
            iron: { wood: 75, stone: 65, iron: 60 },
            main: { wood: 90, stone: 80, iron: 70 },
            barracks: { wood: 200, stone: 170, iron: 90 },
            stable: { wood: 270, stone: 240, iron: 150 },
            wall: { wood: 50, stone: 100, iron: 20 },
            farm: { wood: 45, stone: 40, iron: 30 },
            storage: { wood: 60, stone: 50, iron: 40 },
            hide: { wood: 50, stone: 60, iron: 50 },
            smith: { wood: 220, stone: 180, iron: 240 },
            market: { wood: 100, stone: 100, iron: 80 },
            statue: { wood: 10000, stone: 10000, iron: 10000 },
            garage: { wood: 300, stone: 240, iron: 150 },
            academy: { wood: 15000, stone: 25000, iron: 10000 }
        };
        
        const base = custosBase[edificio] || { wood: 100, stone: 100, iron: 100 };
        const fator = Math.pow(1.26, nivel - 1); // Fator de crescimento típico do TW
        
        return {
            wood: Math.floor(base.wood * fator),
            stone: Math.floor(base.stone * fator),
            iron: Math.floor(base.iron * fator),
            total: Math.floor((base.wood + base.stone + base.iron) * fator)
        };
    }

    function obterBeneficioEstimado(edificio) {
        const beneficios = {
            wood: 30, stone: 30, iron: 30,
            farm: 50, storage: 40, main: 20,
            barracks: 60, stable: 50, wall: 40,
            smith: 45, market: 35, hide: 25
        };
        return beneficios[edificio] || 20;
    }

    // ===================================================================
    // NOVO: Auto-Ajuste de Estratégia
    // ===================================================================
    function verificarAutoAjuste(village) {
        if (!AUTO_ADJUST.enabled || !village) return;
        
        const agora = Date.now();
        const ultimoAjuste = parseInt(localStorage.getItem('tw_autobuilder_last_adjust') || '0', 10);
        const intervaloMs = AUTO_ADJUST.checkInterval * 60 * 1000;
        
        if (agora - ultimoAjuste < intervaloMs) return;
        
        // Guardar histórico de recursos
        const recursosAtuais = {
            wood: parseInt(village.wood, 10) || 0,
            stone: parseInt(village.stone, 10) || 0,
            iron: parseInt(village.iron, 10) || 0,
            timestamp: agora
        };
        
        estadoAtual.historicoRecursos.push(recursosAtuais);
        if (estadoAtual.historicoRecursos.length > AUTO_ADJUST.thresholds.resourceStagnant + 2) {
            estadoAtual.historicoRecursos.shift();
        }
        
        // Verificar se recursos estão estagnados
        if (estadoAtual.historicoRecursos.length >= AUTO_ADJUST.thresholds.resourceStagnant) {
            const ultimos = estadoAtual.historicoRecursos.slice(-AUTO_ADJUST.thresholds.resourceStagnant);
            const estagnado = ultimos.every(r => 
                r.wood === ultimos[0].wood && 
                r.stone === ultimos[0].stone && 
                r.iron === ultimos[0].iron
            );
            
            if (estagnado && estadoAtual.estrategiaAjustada !== 'economico') {
                logDebug('AUTO-ADJUST', 'Recursos estagnados - mudando para económico');
                estadoAtual.estrategiaAjustada = 'economico';
                atualizarEstatistica('estrategia', { estrategia: 'economico' });
                sendNotification('Estratégia Ajustada', 'Recursos estagnados detectados. Modo económico ativado.', '🔄');
            }
        }
        
        // Verificar armazém sempre cheio
        const maxStorage = parseInt(village.storage_max, 10) || 1;
        const woodPct = (recursosAtuais.wood / maxStorage) * 100;
        
        if (woodPct > AUTO_ADJUST.thresholds.storageFull && estadoAtual.estrategiaAjustada !== 'agressivo') {
            logDebug('AUTO-ADJUST', 'Armazém sempre cheio - mudando para agressivo');
            estadoAtual.estrategiaAjustada = 'agressivo';
            atualizarEstatistica('estrategia', { estrategia: 'agressivo' });
            sendNotification('Estratégia Ajustada', 'Armazém sempre cheio. Modo agressivo ativado para gastar recursos.', '⚔️');
        }
        
        localStorage.setItem('tw_autobuilder_last_adjust', agora.toString());
    }

    // ===================================================================
    // NOVO: Ultra-Stealth (ajuste de delays)
    // ===================================================================
    function ajustarStealth() {
        if (!ULTRA_STEALTH.enabled) return 1.0;
        
        const hora = new Date().getHours();
        const isPeakHour = ULTRA_STEALTH.peakHours.includes(hora);
        
        if (isPeakHour) {
            logDebug('STEALTH', 'Horário de pico detectado - reduzindo atividade');
            return ULTRA_STEALTH.reducedActivity;
        }
        return 1.0;
    }

    // ===================================================================
    // NOVO: Smart Retries
    // ===================================================================
    function tentarAlternativa(edificioFalhou, edificiosAtuais, niveisNaFila) {
        // Se falhou num edifício, tentar alternativas úteis
        const alternativas = {
            'main': ['wood', 'stone', 'iron'], // Se falhou Ed. Principal, produzir recursos
            'barracks': ['wood', 'farm'],     // Se falhou Quartel, preparar recursos
            'stable': ['barracks', 'wood'],   // Se falhou Estábulo, focar em quartel
            'smith': ['main', 'barracks'],    // Se falhou Ferreiro, subir requisitos
            'wall': ['barracks'],              // Se falhou Muralha, preparar quartel
            'farm': ['wood', 'stone', 'iron'], // Se falhou Fazenda, produzir recursos
            'storage': ['wood', 'stone', 'iron']
        };
        
        const lista = alternativas[edificioFalhou];
        if (!lista) return null;
        
        for (const alt of lista) {
            const atual = parseInt(edificiosAtuais[alt] || 0, 10);
            const naFila = niveisNaFila[alt] || 0;
            const alvo = (buildOrder.find(([n]) => n === alt)?.[1] || 30);
            
            if (atual + naFila < alvo) {
                logDebug('SMART-RETRY', `Alternativa encontrada: ${nomesPt[alt]} em vez de ${nomesPt[edificioFalhou]}`);
                return { nome: alt, nivel: atual + naFila + 1 };
            }
        }
        return null;
    }

    // ===================================================================
    // NOVO: Export/Import de Configurações
    // ===================================================================
    function exportarConfiguracoes() {
        const configs = {
            estrategia: localStorage.getItem('tw_autobuilder_strategy') || 'hibrido',
            notificacoes: NOTIFICATIONS.enabled,
            defenseMode: DEFENSE_MODE.enabled,
            ultraStealth: ULTRA_STEALTH.enabled,
            farmMode: FARM_MODE.enabled,
            autoAdjust: AUTO_ADJUST.enabled,
            buildOrder: buildOrder,
            stats: estadoAtual.stats,
            versao: VERSION_ATUAL,
            exportadoEm: new Date().toISOString()
        };
        
        const blob = new Blob([JSON.stringify(configs, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `tw-autobuilder-config-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        logDebug('EXPORT', 'Configurações exportadas com sucesso');
        sendNotification('Exportação Completa', 'As configurações foram exportadas para download.', '💾');
    }

    function importarConfiguracoes(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const configs = JSON.parse(e.target.result);
                
                if (configs.estrategia) {
                    localStorage.setItem('tw_autobuilder_strategy', configs.estrategia);
                }
                if (configs.notificacoes !== undefined) {
                    localStorage.setItem('tw_autobuilder_notifications', configs.notificacoes);
                }
                if (configs.defenseMode !== undefined) {
                    localStorage.setItem('tw_autobuilder_defense_mode', configs.defenseMode);
                }
                if (configs.ultraStealth !== undefined) {
                    localStorage.setItem('tw_autobuilder_ultra_stealth', configs.ultraStealth);
                }
                if (configs.farmMode !== undefined) {
                    localStorage.setItem('tw_autobuilder_farm_mode', configs.farmMode);
                }
                if (configs.autoAdjust !== undefined) {
                    localStorage.setItem('tw_autobuilder_auto_adjust', configs.autoAdjust);
                }
                if (configs.stats) {
                    localStorage.setItem('tw_autobuilder_stats', JSON.stringify(configs.stats));
                }
                
                logDebug('IMPORT', 'Configurações importadas com sucesso');
                sendNotification('Importação Completa', 'Configurações carregadas. Recarregando página...', '✅');
                setTimeout(() => location.reload(), 2000);
            } catch(err) {
                logDebug('ERRO', `Falha ao importar: ${err.message}`);
                alert('Erro ao importar configurações. Verifique o arquivo JSON.');
            }
        };
        reader.readAsText(file);
    }

    // ===================================================================
    // NOVO: Hotkeys
    // ===================================================================
    function setupHotkeys() {
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + Shift + P = Pausar/Retomar
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'P') {
                e.preventDefault();
                estadoAtual.pausado = !estadoAtual.pausado;
                setStatus(estadoAtual.pausado ? '⏸️ Pausado (hotkey)' : '▶️ Retomado (hotkey)');
                atualizarPainel();
            }
            // Ctrl/Cmd + Shift + F = Forçar
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'F') {
                e.preventDefault();
                setStatus('⚡ Ação forçada (hotkey)!');
                setTimeout(() => location.reload(), 500);
            }
            // Ctrl/Cmd + Shift + D = Debug
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'D') {
                e.preventDefault();
                estadoAtual.debugMode = !estadoAtual.debugMode;
                localStorage.setItem('tw_autobuilder_debug_mode', estadoAtual.debugMode);
                atualizarPainel();
                atualizarPainelDebug();
            }
            // Ctrl/Cmd + Shift + E = Exportar
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'E') {
                e.preventDefault();
                exportarConfiguracoes();
            }
        });
        logDebug('HOTKEYS', 'Atalhos de teclado registados: Ctrl+Shift+P/F/D/E');
    }

    // ===================================================================
    // NOVO: Integração com outros scripts
    // ===================================================================
    function verificarScriptsExternos() {
        const scriptsDetectados = [];
        
        // Detetar scripts comuns do TW
        if (typeof TWMap !== 'undefined') scriptsDetectados.push('TW Map');
        if (typeof UnitPopup !== 'undefined') scriptsDetectados.push('Unit Popup');
        if (typeof QuickBar !== 'undefined') scriptsDetectados.push('Quick Bar');
        if (typeof PremiumExchange !== 'undefined') scriptsDetectados.push('Premium Exchange');
        if (typeof AttackPlanner !== 'undefined') scriptsDetectados.push('Attack Planner');
        if (typeof FarmingBot !== 'undefined') scriptsDetectados.push('Farming Bot');
        
        // Verificar por variáveis globais de userscripts conhecidos
        if (window.twFarmBot) scriptsDetectados.push('TW Farm Bot');
        if (window.twAttackPlanner) scriptsDetectados.push('TW Attack Planner');
        if (window.twScavenging) scriptsDetectados.push('TW Scavenging');
        
        if (scriptsDetectados.length > 0) {
            logDebug('INTEGRAÇÃO', `Scripts detetados: ${scriptsDetectados.join(', ')}`);
        }
        
        return scriptsDetectados;
    }

    function setupIntegracaoExterna() {
        // Comunicação segura com outros scripts via CustomEvent
        window.addEventListener('tw-autobuilder-request', (e) => {
            if (e.detail && e.detail.action === 'get-status') {
                window.dispatchEvent(new CustomEvent('tw-autobuilder-response', {
                    detail: {
                        pausado: estadoAtual.pausado,
                        modoDormir: estadoAtual.modoDormir,
                        acoes: estadoAtual.acoes,
                        aldeia: estadoAtual.aldeia,
                        status: estadoAtual.status
                    }
                }));
            }
        });
    }

    // Inicializar notificações e hotkeys
    requestNotificationPermission();
    setupHotkeys();
    setupIntegracaoExterna();

    function atualizarPainel() {
        try {
            let p = document.getElementById('twBuilderPanel');
            if (!p) {
                p = document.createElement('div');
                p.id = 'twBuilderPanel';
                Object.assign(p.style, {
                    position:'fixed', bottom:'70px', right:'20px',
                    backgroundColor:'rgba(15,20,30,0.93)', color:'#fff',
                    fontSize:'14px', fontFamily:'Arial,sans-serif',
                    border:'2px solid #3a4a5a', borderRadius:'8px',
                    zIndex:'99999', boxShadow:'0 4px 15px rgba(0,0,0,0.6)',
                    minWidth:'260px'
                });
                if (document.body) {
                    document.body.appendChild(p);
                } else {
                    console.log(`${LOG_PREFIX} ERRO: document.body não disponível`);
                    return;
                }
            }
            
            let popHtml = '', popCritica = false;
        if (estadoAtual.populacao) {
            const { atual, max } = estadoAtual.populacao;
            const pct = Math.min(100, Math.round((atual / max) * 100));
            popCritica = pct >= POPULATION_THRESHOLD;
            const cor = pct >= POPULATION_THRESHOLD ? '#ff6644' : pct >= 70 ? '#ffbb44' : '#88ee88';
            popHtml = `<div style="display:flex;align-items:center;margin-bottom:3px;"><span style="font-size:18px;margin-right:8px;">👥</span> <strong>Pop:</strong> <span style="margin-left:5px;color:${cor}">${atual}/${max} (${pct}%)</span></div><div style="width:100%;background:#333;border-radius:10px;height:8px;margin-bottom:8px;overflow:hidden;"><div style="width:${pct}%;background:${cor};height:100%;transition:width 0.5s ease;"></div></div>`;
        }
        let armHtml = '';
        if (estadoAtual.armazem) {
            const pctA = Math.round(estadoAtual.armazem.pct);
            const cor = pctA >= STORAGE_THRESHOLD ? '#ff6644' : pctA >= 70 ? '#ffbb44' : '#88cc88';
            armHtml = `<div style="display:flex;align-items:center;margin-bottom:3px;"><span style="font-size:18px;margin-right:8px;">📦</span> <strong>Arm:</strong> <span style="margin-left:5px;color:${cor}">${pctA}%</span></div><div style="width:100%;background:#333;border-radius:10px;height:8px;margin-bottom:12px;overflow:hidden;"><div style="width:${pctA}%;background:${cor};height:100%;transition:width 0.5s ease;"></div></div>`;
        }
        let recenteHtml = '';
        if (estadoAtual.obraRecente) {
            const nome = typeof estadoAtual.obraRecente === 'object' ? estadoAtual.obraRecente.nome : estadoAtual.obraRecente;
            const tempo = typeof estadoAtual.obraRecente === 'object' && estadoAtual.obraRecente.tempo ? ` <span style="color:#aaa;">${estadoAtual.obraRecente.tempo}</span>` : '';
            recenteHtml = `<div style="border-top:1px solid #555;padding-top:8px;font-size:12px;color:#ccc;"><strong>Fila recente:</strong> <span style="color:#ffd37a;">${nome}</span>${tempo}</div>`;
        }
        
        // BETA: Recursos na mesma linha
        let recursosHtml = '';
        const { wood, stone, iron } = estadoAtual.recursos;
        if (wood || stone || iron) {
            recursosHtml = `
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;padding:6px 8px;background:rgba(0,0,0,0.2);border-radius:6px;">
                    <div style="display:flex;align-items:center;"><span style="font-size:14px;margin-right:4px;">🌲</span><span style="color:#88ff88;font-weight:bold;">${wood.toLocaleString()}</span></div>
                    <div style="display:flex;align-items:center;"><span style="font-size:14px;margin-right:4px;">🧱</span><span style="color:#ffcc88;font-weight:bold;">${stone.toLocaleString()}</span></div>
                    <div style="display:flex;align-items:center;"><span style="font-size:14px;margin-right:4px;">⚙️</span><span style="color:#88ccff;font-weight:bold;">${iron.toLocaleString()}</span></div>
                </div>
            `;
        }
        
        // BETA: Modo dormir
        let dormirHtml = '';
        if (estadoAtual.modoDormir) {
            dormirHtml = `<div style="background:#444;color:#ffaa00;padding:4px 8px;border-radius:4px;font-size:11px;margin-bottom:8px;text-align:center;">😴 Modo Dormir Ativo</div>`;
        }
        
        // NOVO: Alerta de ataque
        let ataqueHtml = '';
        if (estadoAtual.ataquesDetectados > 0) {
            ataqueHtml = `<div style="background:#a44;color:#fff;padding:4px 8px;border-radius:4px;font-size:11px;margin-bottom:8px;text-align:center;animation:twPulse 1s infinite;">⚠️ ${estadoAtual.ataquesDetectados} ATAQUE(S) A CHEGAR!</div>`;
        }
        
        // NOVO: Modo defesa ativo
        let defesaHtml = '';
        if (estadoAtual.modoDefesaAtivo) {
            defesaHtml = `<div style="background:#448;color:#88f;padding:4px 8px;border-radius:4px;font-size:11px;margin-bottom:8px;text-align:center;">🛡️ Modo Defesa Ativo</div>`;
        }
        
        // NOVO: Modo Farm ativo
        let farmHtml = '';
        if (FARM_MODE.enabled) {
            farmHtml = `<div style="background:#484;color:#8f8;padding:4px 8px;border-radius:4px;font-size:11px;margin-bottom:8px;text-align:center;">🌾 Modo Farm Ativo</div>`;
        }
        
        // NOVO: Ultra Stealth ativo
        let stealthHtml = '';
        if (ULTRA_STEALTH.enabled) {
            const isPeak = ULTRA_STEALTH.peakHours.includes(new Date().getHours());
            stealthHtml = `<div style="background:${isPeak ? '#844' : '#444'};color:${isPeak ? '#f88' : '#aaa'};padding:4px 8px;border-radius:4px;font-size:11px;margin-bottom:8px;text-align:center;">👻 Stealth ${isPeak ? '(Pico - Reduzido)' : '(Ativo)'}</div>`;
        }
        
        // NOVO: Sniper Mode ativo
        let sniperHtml = '';
        if (SNIPER_MODE.enabled) {
            sniperHtml = `<div style="background:#484;color:#8f8;padding:4px 8px;border-radius:4px;font-size:11px;margin-bottom:8px;text-align:center;">🎯 Sniper Mode</div>`;
        }
        
        // NOVO: War Mode ativo
        let warHtml = '';
        if (WAR_MODE.enabled) {
            warHtml = `<div style="background:#844;color:#f88;padding:4px 8px;border-radius:4px;font-size:11px;margin-bottom:8px;text-align:center;">⚔️ Modo Guerra</div>`;
        }
        
        // NOVO: Template atual
        let templateHtml = '';
        if (TEMPLATES.current !== 'default') {
            const templateNames = {
                farm: '🌾 Farm',
                noble: '👑 Snob',
                defense: '🛡️ Defesa',
                economy: '💰 Economia',
                offensive: '⚔️ Ofensiva'
            };
            templateHtml = `<div style="background:#448;color:#88f;padding:4px 8px;border-radius:4px;font-size:11px;margin-bottom:8px;text-align:center;">${templateNames[TEMPLATES.current] || TEMPLATES.current}</div>`;
        }
        
        // NOVO: Village Rotation ativo
        let rotationHtml = '';
        if (VILLAGE_ROTATION.enabled) {
            rotationHtml = `<div style="background:#484;color:#8f8;padding:4px 8px;border-radius:4px;font-size:11px;margin-bottom:8px;text-align:center;">🔄 Rotação: ${VILLAGE_ROTATION.currentIndex + 1}</div>`;
        }
        
        // BETA: Histórico de ações
        let historicoHtml = '';
        if (estadoAtual.historicoAcoes.length > 0) {
            const acoes = estadoAtual.historicoAcoes.slice(0, 3).map(a => `<div style="font-size:10px;color:#888;padding:1px 0;">• ${a}</div>`).join('');
            historicoHtml = `<div style="border-top:1px solid #444;padding-top:6px;margin-top:6px;"><div style="font-size:11px;color:#aaa;margin-bottom:3px;">📜 Últimas ações:</div>${acoes}</div>`;
        }
        
        // NOVO: Estatísticas avançadas
        let statsAvancadasHtml = '';
        try {
            if (STATS_CONFIG.enabled && estadoAtual.stats && estadoAtual.stats.construcoesCompletadas > 0) {
                const { construcoesCompletadas, recursosGastos } = estadoAtual.stats;
                const totalGasto = (recursosGastos?.wood || 0) + (recursosGastos?.stone || 0) + (recursosGastos?.iron || 0);
                statsAvancadasHtml = `
                    <div style="border-top:1px solid #444;padding-top:6px;margin-top:6px;font-size:10px;color:#888;">
                        <div style="display:flex;justify-content:space-between;margin-bottom:2px;">
                            <span>🏗️ Total construído:</span>
                            <span style="color:#8f8;">${construcoesCompletadas}</span>
                        </div>
                        <div style="display:flex;justify-content:space-between;">
                            <span>💰 Recursos gastos:</span>
                            <span style="color:#ff8;">${totalGasto.toLocaleString()}</span>
                        </div>
                    </div>
                `;
            }
        } catch(e) {
            console.log(`${LOG_PREFIX} Erro ao gerar stats:`, e);
        }
        
        // NOVO: Previsões
        let previsoesHtml = '';
        if (estadoAtual.previsoes.tempoAteArmazemCheio !== null && estadoAtual.previsoes.tempoAteArmazemCheio < 60) {
            const minutos = estadoAtual.previsoes.tempoAteArmazemCheio;
            const cor = minutos < 15 ? '#f44' : (minutos < 30 ? '#fa4' : '#8f8');
            previsoesHtml = `<div style="background:#332;color:${cor};padding:3px 8px;border-radius:4px;font-size:10px;margin-top:6px;text-align:center;">⏰ Armazém cheio em ~${minutos}min</div>`;
        }
        
        // BETA: Estatísticas da sessão
        const tempoSessao = Math.floor((Date.now() - estadoAtual.sessaoInicio) / 60000);
        const statsHtml = `<div style="display:flex;justify-content:space-between;font-size:11px;color:#888;margin-top:6px;padding-top:6px;border-top:1px solid #444;"><span>⏱️ ${tempoSessao}min</span><span>✅ ${estadoAtual.acoes} obras</span></div>`;
        
        // BETA: Estilo de alerta
        const alertaStyle = estadoAtual.alertaAtivo || estadoAtual.ataquesDetectados > 0 ? 
            'animation:twPulse 2s infinite;' : '';
        
        p.style.borderColor = estadoAtual.alertaAtivo || estadoAtual.ataquesDetectados > 0 ? '#ff4444' : (popCritica ? '#ff6644' : '#3a4a5a');
        const aldeiaHtml = estadoAtual.aldeia ? `<div style="font-size:11px;color:#999;margin-bottom:4px;">🏠 ${estadoAtual.aldeia}</div>` : '';
        
        if (estadoAtual.minimizado) {
            p.style.padding = '8px 14px';
            p.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;${estadoAtual.pausado ? 'opacity:0.6;' : ''}"><span style="color:#00ff88;font-weight:bold;">🤖 Auto-Builder v${VERSION_ATUAL}</span><button id="twBtnToggle" style="background:none;border:none;color:#aaa;cursor:pointer;padding:0 0 0 12px;font-size:13px;">▲</button></div>`;
        } else {
            p.style.padding = '12px 18px';
            const premiumStatus = estadoAtual.temPremium ? '<span style="color:#00ff88;">Ativa 💎</span>' : '<span style="color:#aaa;">Normal</span>';
            const statusText = estadoAtual.pausado ? `<span style="color:#ffaa00;">⏸️ Pausado</span>` : `<span style="color:#aaddff;">${estadoAtual.status}</span>`;
            const latenciaText = estadoAtual.latencia > 0 ? `<span style="font-size:10px;color:#888;margin-left:8px;">| Ping: ${estadoAtual.latencia}ms</span>` : '';
            
            p.innerHTML = `
                <style>
                    @keyframes twPulse { 0%,100% { opacity:1; } 50% { opacity:0.5; } }
                    @keyframes twPulseBorder { 0%,100% { border-color:#3a4a5a; } 50% { border-color:#ff4444; } }
                </style>
                <div style="${alertaStyle}display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;border-bottom:1px solid #555;padding-bottom:5px;">
                    <span style="font-weight:bold;font-size:16px;color:#00ff88;">🤖 Auto-Builder BETA v${VERSION_ATUAL}</span>
                    <button id="twBtnToggle" style="background:none;border:none;color:#aaa;cursor:pointer;font-size:16px;">▼</button>
                </div>
                ${aldeiaHtml}
                ${ataqueHtml}
                ${defesaHtml}
                ${warHtml}
                ${farmHtml}
                ${templateHtml}
                ${sniperHtml}
                ${rotationHtml}
                ${stealthHtml}
                ${dormirHtml}
                <div style="margin-bottom:5px;display:flex;justify-content:space-between;align-items:center;">
                    <strong>Estratégia:</strong> 
                    <select id="twStrategySelect" style="background:#222;color:#00ff88;border:1px solid #555;border-radius:4px;padding:2px 4px;font-size:12px;cursor:pointer;outline:none;">
                        <option value="agressivo" ${STRATEGY==='agressivo'?'selected':''}>Agressivo ⚔️</option>
                        <option value="economico" ${STRATEGY==='economico'?'selected':''}>Económico 🌾</option>
                        <option value="hibrido" ${STRATEGY==='hibrido'?'selected':''}>Híbrido ⚖️</option>
                    </select>
                </div>
                <div style="margin-bottom:5px;"><strong>Status:</strong> <span id="twStatusText">${statusText}</span>${latenciaText}</div>
                <div style="margin-bottom:5px;"><strong>Ação em:</strong> <span id="twTimerText" style="color:#ff7777;font-weight:bold;">${estadoAtual.timer}</span></div>
                <div style="margin-bottom:5px;"><strong>Próximo:</strong> <span id="twProximoText" style="color:#aaffaa;">${estadoAtual.proximo}</span></div>
                <div style="margin-bottom:5px;display:flex;justify-content:space-between;">
                    <span><strong>Conta:</strong> <span id="twPremiumText">${premiumStatus}</span></span>
                </div>
                <div id="twPopText">${popHtml}</div>
                <div id="twArmText">${armHtml}</div>
                ${recursosHtml}
                <div id="twRecenteText">${recenteHtml}</div>
                ${historicoHtml}
                ${statsAvancadasHtml}
                ${previsoesHtml}
                ${statsHtml}
                
                <!-- BETA: Botões de controlo -->
                <div style="display:flex;gap:6px;margin-top:10px;padding-top:10px;border-top:1px solid #555;">
                    <button id="twBtnPausar" style="flex:1;background:${estadoAtual.pausado ? '#4a7' : '#a74'};color:#fff;border:none;border-radius:4px;padding:6px;font-size:11px;cursor:pointer;">${estadoAtual.pausado ? '▶️ Retomar' : '⏸️ Pausar'}</button>
                    <button id="twBtnForcar" style="flex:1;background:#48c;color:#fff;border:none;border-radius:4px;padding:6px;font-size:11px;cursor:pointer;">⚡ Forçar</button>
                    <button id="twBtnDebug" style="flex:1;background:${estadoAtual.debugMode ? '#4a4' : '#666'};color:#fff;border:none;border-radius:4px;padding:6px;font-size:11px;cursor:pointer;">🔧 Debug</button>
                </div>
                
                <!-- NOVO: Botões adicionais -->
                <div style="display:flex;gap:6px;margin-top:6px;">
                    <button id="twBtnExport" style="flex:1;background:#48a;color:#fff;border:none;border-radius:4px;padding:4px;font-size:10px;cursor:pointer;">💾 Export</button>
                    <button id="twBtnImport" style="flex:1;background:#48a;color:#fff;border:none;border-radius:4px;padding:4px;font-size:10px;cursor:pointer;">📂 Import</button>
                    <input type="file" id="twImportFile" accept=".json" style="display:none;">
                </div>
                
                <!-- NOVO: Template Selector -->
                <div style="margin-top:8px;font-size:11px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                        <strong style="color:#888;">Template:</strong>
                        <select id="twTemplateSelect" style="background:#222;color:#ffcc88;border:1px solid #555;border-radius:4px;padding:2px 4px;font-size:11px;cursor:pointer;flex:1;margin-left:8px;">
                            <option value="default" ${TEMPLATES.current==='default'?'selected':''}>🏗️ Padrão</option>
                            <option value="farm" ${TEMPLATES.current==='farm'?'selected':''}>🌾 Farm</option>
                            <option value="noble" ${TEMPLATES.current==='noble'?'selected':''}>👑 Snob</option>
                            <option value="defense" ${TEMPLATES.current==='defense'?'selected':''}>🛡️ Defesa</option>
                            <option value="economy" ${TEMPLATES.current==='economy'?'selected':''}>💰 Economia</option>
                            <option value="offensive" ${TEMPLATES.current==='offensive'?'selected':''}>⚔️ Ofensiva</option>
                        </select>
                    </div>
                </div>
                
                <!-- BETA: Configurações rápidas -->
                <div style="margin-top:8px;font-size:11px;">
                    <label style="display:flex;align-items:center;cursor:pointer;color:#aaa;margin-bottom:4px;">
                        <input type="checkbox" id="twAutoNextVillage" ${AUTO_NEXT_VILLAGE ? 'checked' : ''} style="margin-right:6px;">
                        Auto-next village
                    </label>
                    <label style="display:flex;align-items:center;cursor:pointer;color:#aaa;margin-bottom:4px;">
                        <input type="checkbox" id="twNotifications" ${NOTIFICATIONS.enabled ? 'checked' : ''} style="margin-right:6px;">
                        🔔 Notificações desktop
                    </label>
                    <label style="display:flex;align-items:center;cursor:pointer;color:#aaa;margin-bottom:4px;">
                        <input type="checkbox" id="twDefenseMode" ${DEFENSE_MODE.enabled ? 'checked' : ''} style="margin-right:6px;">
                        🛡️ Modo defesa
                    </label>
                    <label style="display:flex;align-items:center;cursor:pointer;color:#aaa;margin-bottom:4px;">
                        <input type="checkbox" id="twFarmMode" ${FARM_MODE.enabled ? 'checked' : ''} style="margin-right:6px;">
                        🌾 Modo farm (rápido)
                    </label>
                    <label style="display:flex;align-items:center;cursor:pointer;color:#aaa;margin-bottom:4px;">
                        <input type="checkbox" id="twStealthMode" ${ULTRA_STEALTH.enabled ? 'checked' : ''} style="margin-right:6px;">
                        👻 Ultra-stealth
                    </label>
                    <label style="display:flex;align-items:center;cursor:pointer;color:#aaa;margin-bottom:4px;">
                        <input type="checkbox" id="twAutoAdjust" ${AUTO_ADJUST.enabled ? 'checked' : ''} style="margin-right:6px;">
                        🔄 Auto-ajuste
                    </label>
                </div>
                
                <!-- NOVO: Configurações Avançadas -->
                <div style="margin-top:8px;padding-top:8px;border-top:1px solid #444;font-size:11px;">
                    <div style="color:#666;font-size:10px;margin-bottom:4px;">Avançado:</div>
                    <label style="display:flex;align-items:center;cursor:pointer;color:#aaa;margin-bottom:4px;">
                        <input type="checkbox" id="twSniperMode" ${SNIPER_MODE.enabled ? 'checked' : ''} style="margin-right:6px;">
                        🎯 Sniper Mode
                    </label>
                    <label style="display:flex;align-items:center;cursor:pointer;color:#aaa;margin-bottom:4px;">
                        <input type="checkbox" id="twRotation" ${VILLAGE_ROTATION.enabled ? 'checked' : ''} style="margin-right:6px;">
                        🔄 Village Rotation
                    </label>
                    <label style="display:flex;align-items:center;cursor:pointer;color:#aaa;margin-bottom:4px;">
                        <input type="checkbox" id="twWarMode" ${WAR_MODE.enabled ? 'checked' : ''} style="margin-right:6px;">
                        ⚔️ Modo Guerra
                    </label>
                    <label style="display:flex;align-items:center;cursor:pointer;color:#aaa;margin-bottom:4px;">
                        <input type="checkbox" id="twQuests" ${QUESTS.enabled ? 'checked' : ''} style="margin-right:6px;">
                        🎁 Auto Quests
                    </label>
                    <label style="display:flex;align-items:center;cursor:pointer;color:#aaa;margin-bottom:4px;">
                        <input type="checkbox" id="twGhostMode" ${GHOST_MODE.enabled ? 'checked' : ''} style="margin-right:6px;">
                        👤 Ghost Mode
                    </label>
                </div>
                
                <!-- NOVO: Legendas de hotkeys -->
                <div style="margin-top:8px;padding-top:6px;border-top:1px solid #444;font-size:9px;color:#666;">
                    Hotkeys: Ctrl+Shift+P/F/D/E
                </div>
            `;
        }
        
        const btn = document.getElementById('twBtnToggle');
        if (btn) btn.onclick = () => { estadoAtual.minimizado = !estadoAtual.minimizado; atualizarPainel(); };
        const sel = document.getElementById('twStrategySelect');
        if (sel) {
            sel.onchange = (e) => {
                STRATEGY = e.target.value;
                localStorage.setItem('tw_autobuilder_strategy', STRATEGY);
                CURRENT_STRATEGY = STRATEGIES[STRATEGY];
                STORAGE_THRESHOLD = CURRENT_STRATEGY.STORAGE_THRESHOLD;
                POPULATION_THRESHOLD = CURRENT_STRATEGY.POPULATION_THRESHOLD;
                atualizarPainel();
            };
        }
        
        // BETA: Botão Pausar/Retomar
        const btnPausar = document.getElementById('twBtnPausar');
        if (btnPausar) {
            btnPausar.onclick = () => {
                estadoAtual.pausado = !estadoAtual.pausado;
                setStatus(estadoAtual.pausado ? '⏸️ Pausado pelo utilizador' : '▶️ Retomado');
                atualizarPainel();
            };
        }
        
        // BETA: Botão Forçar
        const btnForcar = document.getElementById('twBtnForcar');
        if (btnForcar) {
            btnForcar.onclick = () => {
                console.log(`${LOG_PREFIX} Forçando ação imediata!`);
                setStatus('⚡ Ação forçada!');
                setTimeout(() => location.reload(), 500);
            };
        }
        
        // BETA: Botão Debug
        const btnDebug = document.getElementById('twBtnDebug');
        if (btnDebug) {
            btnDebug.onclick = () => {
                estadoAtual.debugMode = !estadoAtual.debugMode;
                localStorage.setItem('tw_autobuilder_debug_mode', estadoAtual.debugMode);
                console.log(`${LOG_PREFIX} Debug mode: ${estadoAtual.debugMode ? 'ON' : 'OFF'}`);
                atualizarPainel();
                atualizarPainelDebug();
            };
        }
        
        // BETA: Atualizar painel de debug se estiver ativo
        if (estadoAtual.debugMode) {
            atualizarPainelDebug();
        }
        
        // BETA: Checkbox Auto-next
        const chkAutoNext = document.getElementById('twAutoNextVillage');
        if (chkAutoNext) {
            chkAutoNext.onchange = (e) => {
                AUTO_NEXT_VILLAGE = e.target.checked;
                console.log(`${LOG_PREFIX} Auto-next village: ${AUTO_NEXT_VILLAGE}`);
            };
        }
        
        // NOVO: Checkbox Notificações
        const chkNotif = document.getElementById('twNotifications');
        if (chkNotif) {
            chkNotif.onchange = (e) => {
                NOTIFICATIONS.enabled = e.target.checked;
                localStorage.setItem('tw_autobuilder_notifications', NOTIFICATIONS.enabled);
                if (NOTIFICATIONS.enabled) requestNotificationPermission();
                logDebug('CONFIG', `Notificações: ${NOTIFICATIONS.enabled ? 'ON' : 'OFF'}`);
            };
        }
        
        // NOVO: Checkbox Modo Defesa
        const chkDefense = document.getElementById('twDefenseMode');
        if (chkDefense) {
            chkDefense.onchange = (e) => {
                DEFENSE_MODE.enabled = e.target.checked;
                localStorage.setItem('tw_autobuilder_defense_mode', DEFENSE_MODE.enabled);
                logDebug('CONFIG', `Modo defesa: ${DEFENSE_MODE.enabled ? 'ON' : 'OFF'}`);
                atualizarPainel();
            };
        }
        
        // NOVO: Checkbox Modo Farm
        const chkFarm = document.getElementById('twFarmMode');
        if (chkFarm) {
            chkFarm.onchange = (e) => {
                FARM_MODE.enabled = e.target.checked;
                localStorage.setItem('tw_autobuilder_farm_mode', FARM_MODE.enabled);
                logDebug('CONFIG', `Modo farm: ${FARM_MODE.enabled ? 'ON' : 'OFF'}`);
                atualizarPainel();
            };
        }
        
        // NOVO: Checkbox Stealth
        const chkStealth = document.getElementById('twStealthMode');
        if (chkStealth) {
            chkStealth.onchange = (e) => {
                ULTRA_STEALTH.enabled = e.target.checked;
                localStorage.setItem('tw_autobuilder_ultra_stealth', ULTRA_STEALTH.enabled);
                logDebug('CONFIG', `Ultra-stealth: ${ULTRA_STEALTH.enabled ? 'ON' : 'OFF'}`);
                atualizarPainel();
            };
        }
        
        // NOVO: Checkbox Auto-ajuste
        const chkAutoAdjust = document.getElementById('twAutoAdjust');
        if (chkAutoAdjust) {
            chkAutoAdjust.onchange = (e) => {
                AUTO_ADJUST.enabled = e.target.checked;
                localStorage.setItem('tw_autobuilder_auto_adjust', AUTO_ADJUST.enabled);
                logDebug('CONFIG', `Auto-ajuste: ${AUTO_ADJUST.enabled ? 'ON' : 'OFF'}`);
            };
        }
        
        // NOVO: Template Selector
        const selTemplate = document.getElementById('twTemplateSelect');
        if (selTemplate) {
            selTemplate.onchange = (e) => {
                const template = e.target.value;
                if (setTemplate(template)) {
                    atualizarPainel();
                }
            };
        }
        
        // NOVO: Checkbox Sniper Mode
        const chkSniper = document.getElementById('twSniperMode');
        if (chkSniper) {
            chkSniper.onchange = (e) => {
                SNIPER_MODE.enabled = e.target.checked;
                localStorage.setItem('tw_autobuilder_sniper', SNIPER_MODE.enabled);
                logDebug('CONFIG', `Sniper Mode: ${SNIPER_MODE.enabled ? 'ON' : 'OFF'}`);
                atualizarPainel();
            };
        }
        
        // NOVO: Checkbox Village Rotation
        const chkRotation = document.getElementById('twRotation');
        if (chkRotation) {
            chkRotation.onchange = (e) => {
                VILLAGE_ROTATION.enabled = e.target.checked;
                localStorage.setItem('tw_autobuilder_rotation', VILLAGE_ROTATION.enabled);
                logDebug('CONFIG', `Village Rotation: ${VILLAGE_ROTATION.enabled ? 'ON' : 'OFF'}`);
            };
        }
        
        // NOVO: Checkbox War Mode
        const chkWar = document.getElementById('twWarMode');
        if (chkWar) {
            chkWar.onchange = (e) => {
                WAR_MODE.enabled = e.target.checked;
                localStorage.setItem('tw_autobuilder_war_mode', WAR_MODE.enabled);
                logDebug('CONFIG', `War Mode: ${WAR_MODE.enabled ? 'ON' : 'OFF'}`);
                atualizarPainel();
            };
        }
        
        // NOVO: Checkbox Quests
        const chkQuests = document.getElementById('twQuests');
        if (chkQuests) {
            chkQuests.onchange = (e) => {
                QUESTS.enabled = e.target.checked;
                localStorage.setItem('tw_autobuilder_quests', QUESTS.enabled);
                logDebug('CONFIG', `Auto Quests: ${QUESTS.enabled ? 'ON' : 'OFF'}`);
            };
        }
        
        // NOVO: Checkbox Ghost Mode
        const chkGhost = document.getElementById('twGhostMode');
        if (chkGhost) {
            chkGhost.onchange = (e) => {
                GHOST_MODE.enabled = e.target.checked;
                localStorage.setItem('tw_autobuilder_ghost', GHOST_MODE.enabled);
                logDebug('CONFIG', `Ghost Mode: ${GHOST_MODE.enabled ? 'ON' : 'OFF'}`);
                sendNotification('Ghost Mode', GHOST_MODE.enabled ? 'Ativado - logs minimizados' : 'Desativado', '👤');
            };
        }
        
        // NOVO: Botão Export
        const btnExport = document.getElementById('twBtnExport');
        if (btnExport) {
            btnExport.onclick = exportarConfiguracoes;
        }
        
        // NOVO: Botão Import
        const btnImport = document.getElementById('twBtnImport');
        const fileImport = document.getElementById('twImportFile');
        if (btnImport && fileImport) {
            btnImport.onclick = () => fileImport.click();
            fileImport.onchange = (e) => {
                if (e.target.files.length > 0) {
                    importarConfiguracoes(e.target.files[0]);
                }
            };
        }
        } catch(e) {
            console.error(`${LOG_PREFIX} ERRO em atualizarPainel:`, e);
            console.error(`${LOG_PREFIX} Stack:`, e.stack);
        }
    }

    function setStatus(txt) {
        estadoAtual.status = txt;
        const el = document.getElementById('twStatusText');
        if (el) el.innerText = txt;
        else atualizarPainel();
    }

    function setTimerText(txt) {
        estadoAtual.timer = txt;
        const el = document.getElementById('twTimerText');
        if (el) el.innerText = txt;
        else atualizarPainel();
    }

    function setProximo(txt) {
        estadoAtual.proximo = txt;
        const el = document.getElementById('twProximoText');
        if (el) el.innerText = txt;
        else atualizarPainel();
    }
    
    function setPopulacao(a, m) {
        estadoAtual.populacao = {atual:a, max:m};
        const el = document.getElementById('twPopText');
        if (el) {
            const pct = Math.min(100, Math.round((a / m) * 100));
            const cor = pct > 90 ? '#ff4444' : (pct > 70 ? '#ffaa00' : '#44ff44');
            el.innerHTML = `<div style="display:flex;align-items:center;margin-bottom:3px;"><span style="font-size:18px;margin-right:8px;">👥</span> <strong>Pop:</strong> <span style="margin-left:5px;color:${cor}">${a}/${m} (${pct}%)</span></div><div style="width:100%;background:#333;border-radius:10px;height:8px;margin-bottom:8px;overflow:hidden;"><div style="width:${pct}%;background:${cor};height:100%;transition:width 0.5s ease;"></div></div>`;
        } else atualizarPainel();
    }

    function setArmazem(pct) {
        const pctSeguro = Number.isFinite(Number(pct)) ? Math.max(0, Math.min(100, Number(pct))) : 0;
        const pctVisual = Math.round(pctSeguro);
        estadoAtual.armazem = {pct: pctVisual};
        const el = document.getElementById('twArmText');
        if (el) {
            const cor = pctVisual > 90 ? '#ff4444' : (pctVisual > 75 ? '#ffaa00' : '#88cc88');
            el.innerHTML = `<div style="display:flex;align-items:center;margin-bottom:3px;"><span style="font-size:18px;margin-right:8px;">📦</span> <strong>Arm:</strong> <span style="margin-left:5px;color:${cor}">${pctVisual}%</span></div><div style="width:100%;background:#333;border-radius:10px;height:8px;margin-bottom:12px;overflow:hidden;"><div style="width:${pctVisual}%;background:${cor};height:100%;transition:width 0.5s ease;"></div></div>`;
        } else atualizarPainel();
    }

    function setAldeia(nome) {
        estadoAtual.aldeia = nome;
        atualizarPainel();
    }

    function setObraRecente(obra) {
        estadoAtual.obraRecente = obra;
        const el = document.getElementById('twRecenteText');
        if (el) {
            if (!obra) {
                el.innerHTML = '';
                return;
            }
            const nome = typeof obra === 'object' ? obra.nome : obra;
            const tempo = typeof obra === 'object' && obra.tempo ? ` <span style="color:#aaa;">${obra.tempo}</span>` : '';
            el.innerHTML = `<div style="border-top:1px solid #555;padding-top:8px;font-size:12px;color:#ccc;"><strong>Fila recente:</strong> <span style="color:#ffd37a;">${nome}</span>${tempo}</div>`;
        }
        else atualizarPainel();
    }

    // BETA: Funções auxiliares para novas funcionalidades
    function setRecursos(wood, stone, iron) {
        estadoAtual.recursos = { wood, stone, iron };
        atualizarPainel();
    }

    function setModoDormir(ativo) {
        estadoAtual.modoDormir = ativo;
        if (ativo) atualizarPainel();
    }

    function adicionarHistorico(acao) {
        const timestamp = new Date().toLocaleTimeString('pt-PT', { hour12: false, hour: '2-digit', minute: '2-digit' });
        estadoAtual.historicoAcoes.unshift(`[${timestamp}] ${acao}`);
        if (estadoAtual.historicoAcoes.length > 10) estadoAtual.historicoAcoes.pop();
        atualizarPainel();
    }

    function setLatencia(ms) {
        estadoAtual.latencia = Math.round(ms);
        atualizarPainel();
    }

    function setAlerta(ativo) {
        estadoAtual.alertaAtivo = ativo;
        atualizarPainel();
    }

    // BETA: Medição de latência
    function medirLatencia() {
        const start = performance.now();
        fetch(window.location.href, { method: 'HEAD', cache: 'no-store' })
            .then(() => {
                const latencia = performance.now() - start;
                setLatencia(latencia);
            })
            .catch(() => {
                setLatencia(0);
            });
    }

    // BETA: Sistema de Debug Console estilo Terminal
    let debugLogs = [];
    const MAX_DEBUG_LOGS = 50;

    function logDebug(tipo, mensagem) {
        if (!estadoAtual.debugMode) return;
        const timestamp = new Date().toLocaleTimeString('pt-PT', { hour12: false });
        debugLogs.unshift({ tipo, timestamp, mensagem });
        if (debugLogs.length > MAX_DEBUG_LOGS) debugLogs.pop();
        atualizarPainelDebug();
    }

    // Criar painel de debug (uma vez só)
    let debugPanelGlobal = null;
    let isDraggingDebug = false;

    function criarPainelDebug() {
        if (debugPanelGlobal) return debugPanelGlobal;

        const panel = document.createElement('div');
        panel.id = 'twBuilderDebugPanel';
        const posX = parseInt(localStorage.getItem('tw_debug_pos_x') || '20', 10);
        const posY = parseInt(localStorage.getItem('tw_debug_pos_y') || '420', 10);
        Object.assign(panel.style, {
            position: 'fixed',
            bottom: posY + 'px',
            right: posX + 'px',
            backgroundColor: '#0d0d0d',
            color: '#cccccc',
            fontFamily: 'Consolas, "Courier New", monospace',
            fontSize: '11px',
            border: '2px solid #333',
            borderRadius: '6px',
            zIndex: '99997',
            width: '300px',
            maxHeight: '350px',
            overflow: 'hidden',
            boxShadow: '0 4px 20px rgba(0,0,0,0.9)'
        });

        panel.innerHTML = `
            <div id="twDebugHeader" style="background:#252525;padding:8px 10px;display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #444;cursor:grab;user-select:none;">
                <span style="color:#fff;font-weight:bold;font-size:12px;">🖥️ DEBUG CONSOLE</span>
                <button id="twBtnClearDebug" style="background:#444;color:#fff;border:none;border-radius:3px;padding:3px 10px;font-size:10px;cursor:pointer;">Limpar</button>
            </div>
            <div id="twDebugInfo" style="background:#1a1a1a;padding:8px 10px;border-bottom:2px solid #333;"></div>
            <div id="twDebugLogs" style="max-height:200px;overflow-y:auto;background:#0d0d0d;padding:0;"></div>
        `;

        document.body && document.body.appendChild(panel);
        debugPanelGlobal = panel;

        // Sistema de arrastar (adicionar uma vez só)
        const header = document.getElementById('twDebugHeader');
        let startX, startY, initialRight, initialBottom;

        header.addEventListener('mousedown', (e) => {
            if (e.target.id === 'twBtnClearDebug') return;
            isDraggingDebug = true;
            startX = e.clientX;
            startY = e.clientY;
            const rect = panel.getBoundingClientRect();
            initialRight = window.innerWidth - rect.right;
            initialBottom = window.innerHeight - rect.bottom;
            header.style.cursor = 'grabbing';
            e.preventDefault();
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDraggingDebug) return;
            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;
            const newRight = initialRight - deltaX;
            const newBottom = initialBottom - deltaY;
            panel.style.right = newRight + 'px';
            panel.style.bottom = newBottom + 'px';
        });

        document.addEventListener('mouseup', () => {
            if (isDraggingDebug) {
                isDraggingDebug = false;
                header.style.cursor = 'grab';
                localStorage.setItem('tw_debug_pos_x', panel.style.right.replace('px', ''));
                localStorage.setItem('tw_debug_pos_y', panel.style.bottom.replace('px', ''));
            }
        });

        // Botão limpar
        document.getElementById('twBtnClearDebug').onclick = () => {
            debugLogs = [];
            atualizarPainelDebug();
        };

        return panel;
    }

    function atualizarPainelDebug() {
        if (!estadoAtual.debugMode) {
            if (debugPanelGlobal) {
                debugPanelGlobal.style.display = 'none';
            }
            return;
        }

        const panel = debugPanelGlobal || criarPainelDebug();
        panel.style.display = 'block';

        // Atualizar Info Técnica
        const tempoSessao = Math.floor((Date.now() - estadoAtual.sessaoInicio) / 60000);
        const infoEl = document.getElementById('twDebugInfo');
        if (infoEl) {
            // NOVO: Linhas adicionais para debug
            let ataquesDebug = '';
            if (estadoAtual.ataquesDetectados > 0) {
                ataquesDebug = `<tr><td style="color:#f44;padding:2px 0;">⚠️ Ataques:</td><td style="color:#f44;padding:2px 0;font-weight:bold;">${estadoAtual.ataquesDetectados}</td></tr>`;
            }
            
            let modoDefesaDebug = '';
            if (estadoAtual.modoDefesaAtivo) {
                modoDefesaDebug = `<tr><td style="color:#88f;padding:2px 0;">🛡️ Defesa:</td><td style="color:#88f;padding:2px 0;">Ativo</td></tr>`;
            }
            
            let statsDebug = '';
            if (STATS_CONFIG.enabled) {
                const { construcoesCompletadas } = estadoAtual.stats;
                statsDebug = `<tr><td style="color:#888;padding:2px 0;">🏗️ Construído:</td><td style="color:#8f8;padding:2px 0;">${construcoesCompletadas}</td></tr>`;
            }
            
            let stealthDebug = '';
            if (ULTRA_STEALTH.enabled) {
                const isPeak = ULTRA_STEALTH.peakHours.includes(new Date().getHours());
                stealthDebug = `<tr><td style="color:#888;padding:2px 0;">👻 Stealth:</td><td style="color:${isPeak ? '#f88' : '#8f8'};padding:2px 0;">${isPeak ? 'Pico' : 'Normal'}</td></tr>`;
            }
            
            let templateDebug = '';
            if (TEMPLATES.current !== 'default') {
                templateDebug = `<tr><td style="color:#888;padding:2px 0;">📋 Template:</td><td style="color:#ffcc88;padding:2px 0;">${TEMPLATES.current}</td></tr>`;
            }
            
            let sniperDebug = '';
            if (SNIPER_MODE.enabled) {
                sniperDebug = `<tr><td style="color:#888;padding:2px 0;">🎯 Sniper:</td><td style="color:#8f8;padding:2px 0;">ON</td></tr>`;
            }
            
            let rotationDebug = '';
            if (VILLAGE_ROTATION.enabled) {
                rotationDebug = `<tr><td style="color:#888;padding:2px 0;">🔄 Rotação:</td><td style="color:#8f8;padding:2px 0;">${VILLAGE_ROTATION.currentIndex + 1}</td></tr>`;
            }
            
            let circuitDebug = '';
            if (CIRCUIT_BREAKER.enabled) {
                const stateColors = { CLOSED: '#8f8', OPEN: '#f88', HALF_OPEN: '#fa4' };
                circuitDebug = `<tr><td style="color:#888;padding:2px 0;">🔒 Circuit:</td><td style="color:${stateColors[CIRCUIT_BREAKER.state]};padding:2px 0;">${CIRCUIT_BREAKER.state}</td></tr>`;
            }
            
            infoEl.innerHTML = `
                <div style="color:#00ff88;font-weight:bold;margin-bottom:6px;font-size:11px;">⚙️ INFO TÉCNICA</div>
                <table style="width:100%;font-size:10px;border-collapse:collapse;">
                    <tr><td style="color:#888;padding:2px 0;width:45%;">Estratégia:</td><td style="color:#ffcc00;padding:2px 0;font-weight:bold;">${STRATEGY}</td></tr>
                    <tr><td style="color:#888;padding:2px 0;">Storage TH:</td><td style="color:#ffcc00;padding:2px 0;">${STORAGE_THRESHOLD}%</td></tr>
                    <tr><td style="color:#888;padding:2px 0;">Pop TH:</td><td style="color:#ffcc00;padding:2px 0;">${POPULATION_THRESHOLD}%</td></tr>
                    <tr><td style="color:#888;padding:2px 0;">Sessão:</td><td style="color:#ffcc00;padding:2px 0;">${tempoSessao} min</td></tr>
                    <tr><td style="color:#888;padding:2px 0;">Latência:</td><td style="color:${estadoAtual.latencia > 500 ? '#ff4444' : '#88ff88'};padding:2px 0;">${estadoAtual.latencia}ms</td></tr>
                    <tr><td style="color:#888;padding:2px 0;">Ações:</td><td style="color:#ffcc00;padding:2px 0;">${estadoAtual.acoes}</td></tr>
                    ${ataquesDebug}
                    ${modoDefesaDebug}
                    ${statsDebug}
                    ${stealthDebug}
                    ${templateDebug}
                    ${sniperDebug}
                    ${rotationDebug}
                    ${circuitDebug}
                </table>
            `;
        }

        // Atualizar Logs
        const logsEl = document.getElementById('twDebugLogs');
        if (logsEl) {
            let logsHtml = debugLogs.map(log => {
                const corTipo = log.tipo === 'ERRO' ? '#ff4444' :
                              log.tipo === 'SUCESSO' ? '#00ff88' :
                              log.tipo === 'DECISÃO' ? '#ffcc00' : '#8888ff';
                return `<div style="padding:4px 10px;border-bottom:1px solid #222;line-height:1.4;"><span style="color:#666;font-size:9px;">[${log.timestamp}]</span> <span style="color:${corTipo};font-weight:bold;font-size:10px;">${log.tipo}:</span> <span style="color:#ccc;font-size:10px;">${log.mensagem}</span></div>`;
            }).join('');

            if (debugLogs.length === 0) {
                logsHtml = `<div style="padding:12px;color:#666;text-align:center;font-style:italic;">Aguardando ações...</div>`;
            }
            logsEl.innerHTML = logsHtml;
            // Auto-scroll para o topo (logs mais recentes)
            logsEl.scrollTop = 0;
        }
    }

    // Função para destacar elementos na página (debug)
    function highlightElement(seletor, cor = '#ffcc00', duracao = 2000) {
        if (!estadoAtual.debugMode) return;
        const el = document.querySelector(seletor);
        if (el) {
            const originalOutline = el.style.outline;
            const originalBoxShadow = el.style.boxShadow;
            el.style.outline = `3px solid ${cor}`;
            el.style.boxShadow = `0 0 10px ${cor}`;
            logDebug('HIGHLIGHT', `Elemento destacado: ${seletor}`);
            setTimeout(() => {
                el.style.outline = originalOutline;
                el.style.boxShadow = originalBoxShadow;
            }, duracao);
        }
    }

    function registarHistorico(msg) {
        try {
            const key = 'twAutoBuilder_hist';
            let h = JSON.parse(localStorage.getItem(key) || '[]');
            const d = new Date();
            const ts = `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
            h.unshift(`[${ts}] ${msg}`);
            if (h.length > 20) h = h.slice(0, 20);
            localStorage.setItem(key, JSON.stringify(h));
        } catch(e) {}
    }

    function getTribalWarsUrl(screen) {
        if (typeof TribalWars !== 'undefined' && typeof TribalWars.buildURL === 'function') {
            return TribalWars.buildURL(screen);
        }
        try {
            const url = new URL(window.location.href);
            url.searchParams.set('screen', screen);
            return url.toString();
        } catch(e) {
            return null;
        }
    }

    function irParaScreen(screen, status) {
        const url = getTribalWarsUrl(screen);
        if (!url) {
            setStatus('Nao foi possivel navegar automaticamente.');
            return false;
        }
        if (status) setStatus(status);
        window.location.href = url;
        return true;
    }

    function irParaProximaAldeia(atraso = 0) {
        if (!AUTO_NEXT_VILLAGE || !game_data || !game_data.player || !game_data.player.villages || game_data.player.villages <= 1) return false;
        const navegar = () => {
            const seta = document.querySelector('a.arrowRight[href], .arrowRight a[href]');
            const link = seta?.tagName === 'A' ? seta : seta?.closest('a[href]');
            if (link && link.href) {
                window.location.href = link.href;
                return true;
            }
            console.log(`${LOG_PREFIX} Nao encontrei link valido para a proxima aldeia.`);
            return false;
        };
        if (atraso > 0) {
            setTimeout(navegar, atraso);
            return true;
        }
        return navegar();
    }

    function encontrarContainerFila() {
        const seletoresEstritos = [
            '#buildqueue',
            '#build_queue',
            '#buildings_queue',
            '#buildqueue_wrap',
            '#buildqueue_wrap_inner',
            '.build-queue-wrapper',
            '#build_queue_container',
            '.buildqueue',
            '.build_queue',
            '.build_queue_box',
            '.queue_outer_wrap',
            '#queue',
            '.queue',
            '.construction_queue',
            '.construction_queue_container',
            '.queue-list',
            '.build-queue',
            '.tw-buildqueue'
        ];
        for (const seletor of seletoresEstritos) {
            const el = document.querySelector(seletor);
            if (el) return el;
        }

        const candidatos = Array.from(document.querySelectorAll('[id*="queue"], [class*="queue"], [class*="build-order"], [class*="construction"], [class*="build-queue"]'));
        return candidatos.find(el => {
            const texto = el.textContent || '';
            const temTimer = /\b(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\b/.test(texto);
            const temEdificio = !!el.querySelector('[data-building], img[src*="/buildings/"]');
            const pareceConstrucao = /build|constru|edif|building|fila|queue/i.test(`${el.id} ${el.className} ${texto}`);
            return (temTimer || temEdificio) && pareceConstrucao;
        }) || null;
    }

    function confirmarPopupConstrucao() {
        const candidatos = Array.from(document.querySelectorAll('.btn-confirm-yes, .btn-confirm, .btn-yes, .confirmation-buttons .btn, .popup_box .btn, .confirm-dialog button, .popup button, [data-confirm="yes"], [data-action="confirm"]'));
        const btn = candidatos.find(el => {
            const visivel = el.offsetParent !== null;
            const texto = `${el.textContent || ''} ${el.title || ''}`.toLowerCase();
            return visivel && /(sim|yes|confirm|confirmar|ok)/i.test(texto);
        });
        if (btn) {
            console.log(`${LOG_PREFIX} Popup de confirmacao de construcao detetado.`);
            btn.click();
            return true;
        }
        return false;
    }

    function estaNoEcraMain() {
        try {
            return new URL(window.location.href).searchParams.get('screen') === 'main';
        } catch(e) {
            return window.location.href.includes('screen=main');
        }
    }

    function parseTempoParaSegundos(texto) {
        const match = String(texto || '').match(/\b(?:(\d{1,3}):)?(\d{1,2}):(\d{2})\b/);
        if (!match) return null;
        return (match[1] ? parseInt(match[1], 10) : 0) * 3600 +
            parseInt(match[2], 10) * 60 +
            parseInt(match[3], 10);
    }

    function formatarSegundos(segundos) {
        if (!Number.isFinite(segundos)) return '--';
        const total = Math.max(0, Math.floor(segundos));
        const h = Math.floor(total / 3600);
        const m = Math.floor((total % 3600) / 60);
        const s = total % 60;
        if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
        return `${m}m ${String(s).padStart(2, '0')}s`;
    }

    function lerTempoDeAtributos(el) {
        const agoraMs = Date.now();
        const attrs = ['data-endtime', 'data-end-time', 'data-finish', 'data-time', 'data-duration'];
        for (const attr of attrs) {
            const valor = el.getAttribute && el.getAttribute(attr);
            if (!valor) continue;
            const n = parseFloat(valor);
            if (!Number.isFinite(n)) continue;
            if (n > 100000000000) return Math.max(0, Math.ceil((n - agoraMs) / 1000));
            if (n > 1000000000) return Math.max(0, Math.ceil(n - (agoraMs / 1000)));
            if (n >= 0 && n < 10000000) return Math.ceil(n);
        }
        return null;
    }

    function extrairTempoDeItemFila(item) {
        const candidatos = [item, ...item.querySelectorAll('.timer, .countdown, [id*="timer"], [data-endtime], [data-end-time], [data-finish], [data-time], [data-duration]')];
        for (const el of candidatos) {
            const porAttr = lerTempoDeAtributos(el);
            if (porAttr !== null) return porAttr;
            const porTexto = parseTempoParaSegundos(el.textContent || '');
            if (porTexto !== null) return porTexto;
        }
        return parseTempoParaSegundos(item.textContent || '');
    }

    function extrairEdificioDeItemFila(item) {
        const el = item.querySelector('[data-building]');
        const nomeData = el && el.getAttribute('data-building');
        if (nomeData && nomeData in nomesPt) return nomeData;

        const img = item.querySelector('img[src*="/buildings/"]');
        if (img) {
            const match = img.src.match(/\/buildings\/([a-z_]+)\.png/i);
            if (match && match[1] in nomesPt) return match[1];
        }
        return null;
    }

    function obterItensFila(container) {
        if (!container) return [];
        const linhas = Array.from(container.querySelectorAll('tr')).filter(linha => {
            if (linha.querySelector('th')) return false;
            return !!extrairEdificioDeItemFila(linha) || extrairTempoDeItemFila(linha) !== null;
        });
        if (linhas.length) return linhas;

        const items = Array.from(container.querySelectorAll('li, .queue-item, .buildorder, [id^="buildorder_"], .build-entry, .queue-entry, .construction-entry, .build-item')).filter(el => {
            return !!extrairEdificioDeItemFila(el) || extrairTempoDeItemFila(el) !== null;
        });
        if (items.length) return items;

        const directos = Array.from(container.children || []).filter(el => {
            return !!extrairEdificioDeItemFila(el) || extrairTempoDeItemFila(el) !== null;
        });
        return directos;
    }

    function lerFilaConstrucao(container = encontrarContainerFila()) {
        return obterItensFila(container).map((el, index) => ({
            el,
            index,
            nome: extrairEdificioDeItemFila(el),
            segundos: extrairTempoDeItemFila(el)
        })).filter(item => item.nome || item.segundos !== null);
    }

    function lerConstrucaoMaisRecente(container = encontrarContainerFila()) {
        const fila = lerFilaConstrucao(container);
        for (let i = fila.length - 1; i >= 0; i--) {
            if (fila[i].segundos !== null) return fila[i];
        }
        return fila.length ? fila[fila.length - 1] : null;
    }

    function extrairNumero(texto) {
        return parseInt(String(texto || '').replace(/\D/g, ''), 10) || 0;
    }

    function extrairNumeroTW(valor) {
        if (typeof valor === 'number') return Number.isFinite(valor) ? valor : 0;
        let s = String(valor || '').trim();
        if (!s) return 0;
        
        // Se houver pontos E vírgulas, ou apenas vírgula que parece decimal
        // No TW PT: 1.234 é mil duzentos e trinta e quatro.
        // No TW EN: 1,234 é mil duzentos e trinta e quatro.
        
        // Estratégia robusta: remover separadores de milhar comuns
        // Se houver apenas um '.' e ele estiver na posição de decimal (ex: 0.008), mantemos.
        // Mas recursos no TW são sempre inteiros. Produção pode ser decimal.
        
        if (s.includes('.') && s.includes(',')) {
            // Caso 1.234,56 -> 1234.56
            s = s.replace(/\./g, '').replace(',', '.');
        } else if (s.includes(',')) {
            // Caso 1,234 (pode ser milhar EN ou decimal PT)
            // Se tiver 3 dígitos depois da vírgula e nada antes que impeça, tratamos como milhar.
            // No TW, recursos nunca têm decimais na barra de topo.
            if (/^\d+,\d{3}$/.test(s)) s = s.replace(',', '');
            else s = s.replace(',', '.');
        } else if (s.includes('.')) {
            // Caso 1.234 (milhar PT) ou 1.23 (decimal EN)
            // Só removemos o ponto se for claramente um separador de milhar (3 dígitos depois e valor >= 1)
            if (/^[1-9]\d*\.\d{3}$/.test(s)) s = s.replace(/\./g, '');
        }

        const limpo = s.replace(/[^\d.]/g, '');
        const numero = parseFloat(limpo);
        return Number.isFinite(numero) ? numero : 0;
    }

    function extrairCustoRow(row, seletor) {
        const el = row && row.querySelector(seletor);
        if (!el && seletor === '.cost_pop') {
            const iconPop = row && row.querySelector('[src*="pop.png"]');
            if (iconPop && iconPop.nextElementSibling) {
                const valor = extrairNumero(iconPop.nextElementSibling.textContent);
                console.log(`${LOG_PREFIX} [DEBUG] Custo POP encontrado no ícone: ${valor}`);
                return valor;
            }
        }
        const valor = el ? extrairNumero(el.textContent) : 0;
        if (valor > 0) {
            console.log(`${LOG_PREFIX} [DEBUG] Custo para seletor ${seletor}: ${valor}`);
        }
        return valor;
    }

    function obterRecursoAtual(village, recurso) {
        const el = document.getElementById(recurso);
        const valorDom = el ? extrairNumeroTW(el.textContent || el.innerText) : 0;
        if (valorDom > 0) {
            console.log(`${LOG_PREFIX} [DEBUG] Recurso atual ${recurso}: ${valorDom} (do DOM)`);
            return valorDom;
        }
        const valorVillage = extrairNumeroTW(village && village[recurso]);
        console.log(`${LOG_PREFIX} [DEBUG] Recurso atual ${recurso}: ${valorVillage} (de village)`);
        return valorVillage;
    }

    function obterProducao(village, recurso) {
        const candidatos = [`${recurso}_prod`, `${recurso}_production`, `${recurso}Prod`, `${recurso}Production` ];
        let prodDetectada = 0;

        for (const key of candidatos) {
            const valor = extrairNumeroTW(village && village[key]);
            if (Number.isFinite(valor) && valor > 0) {
                prodDetectada = valor;
                break;
            }
        }

        if (prodDetectada <= 0) {
            try {
                const prodEl = document.querySelector(`#${recurso}_prod, [data-resource="${recurso}"] .production, .res-${recurso} .production`);
                if (prodEl) prodDetectada = extrairNumeroTW(prodEl.textContent);
            } catch(e) {}
        }

        // Sanity Check: No TW, a produção por hora raramente é < 30 (nível 1).
        // Se for um decimal muito pequeno (ex: 0.008), provavelmente é produção por segundo.
        if (prodDetectada > 0 && prodDetectada < 5) {
            console.log(`${LOG_PREFIX} [DEBUG] Producao detectada muito baixa (${prodDetectada}). Assumindo producao por segundo e convertendo para hora.`);
            prodDetectada *= 3600;
        }

        if (prodDetectada >= 5) {
            console.log(`${LOG_PREFIX} [DEBUG] Produção confirmada: ${recurso} = ${prodDetectada}/h`);
            return prodDetectada;
        }

        // Fallback: estimar por nível
        const buildings = village && village.buildings ? village.buildings : {};
        const nivel = parseInt(buildings[recurso] || 0, 10);
        const estimada = Math.floor(30 * Math.pow(1.163118, Math.max(0, nivel - 1)));
        console.log(`${LOG_PREFIX} [DEBUG] Produção usando fallback nível ${nivel}: ${estimada}/h`);
        return estimada;
    }

    function calcularEsperaRecursos(row, village) {
        if (!row || !village) return null;
        const recursos = ['wood', 'stone', 'iron'];
        let maiorEspera = 0;
        for (const recurso of recursos) {
            const custo = extrairCustoRow(row, `.cost_${recurso}`);
            const atual = obterRecursoAtual(village, recurso);
            const falta = custo - atual;
            if (falta <= 0) continue;
            
            const prodHora = obterProducao(village, recurso);
            const espera = Math.ceil((falta / Math.max(5, prodHora)) * 3600);
            maiorEspera = Math.max(maiorEspera, espera);
        }
        return Math.min(maiorEspera, MAX_WAIT_SECONDS);
    }

    // ========================================================================
    // FUNÇÃO AGENDAR REFRESH (definida antes de ser usada)
    // Agenda refresh com variação aleatória e sem memory leak (clearInterval) - v8.0: humanizedDelay
    // v8.2.3: Correção de throttling em abas inativas usando Date.now() para tempo real
    function agendarRefresh(segundosBase) {
        // BETA: Verificar se está pausado
        if (estadoAtual.pausado) {
            setStatus('⏸️ Pausado - A aguardar retoma...');
            return;
        }
        if (_intervalId) { clearInterval(_intervalId); _intervalId = null; }
        // Usar humanizedDelay para variação mais realista
        let tempoTotal = Math.floor(humanizedDelay(segundosBase, 0.3));
        if (tempoTotal > MAX_WAIT_SECONDS) {
            console.warn(`${LOG_PREFIX} Tempo de espera anormal detectado: ${formatarSegundos(tempoTotal)}. Limitando a ${formatarSegundos(MAX_WAIT_SECONDS)}.`);
            tempoTotal = MAX_WAIT_SECONDS;
        }

        const tempoInicio = Date.now();
        const tempoFim = tempoInicio + (tempoTotal * 1000);

        _intervalId = setInterval(() => {
            const agora = Date.now();
            const tempoRestante = Math.max(0, Math.ceil((tempoFim - agora) / 1000));
            
            let min = Math.floor(tempoRestante / 60);
            let seg = tempoRestante % 60;
            setTimerText(`${min}m ${seg < 10 ? '0' : ''}${seg}s`);

            if (agora >= tempoFim) {
                clearInterval(_intervalId);
                _intervalId = null;
                // Mantem o bot no Edificio Principal.
                if (!window.location.href.includes("screen=main")) {
                    setStatus("A voltar ao trabalho...");
                    irParaScreen('main');
                } else {
                    location.reload();
                }
            }
        }, 1000);
    }

    // Painel visível apenas na página do Edifício Principal
    function inicializarPainel() {
        console.log(`${LOG_PREFIX} === INICIALIZAR PAINEL ===`);
        console.log(`${LOG_PREFIX} Verificando página: estaNoEcraMain() = ${estaNoEcraMain()}`);
        if (estaNoEcraMain()) {
            console.log(`${LOG_PREFIX} Página Principal detectada, a criar painel...`);
            if (document.body) {
                try {
                    console.log(`${LOG_PREFIX} A chamar atualizarPainel()...`);
                    atualizarPainel();
                    const painel = document.getElementById('twBuilderPanel');
                    console.log(`${LOG_PREFIX} Painel criado:`, painel ? 'SIM' : 'NÃO');
                    if (painel) {
                        console.log(`${LOG_PREFIX} Painel visível:`, painel.style.display !== 'none' ? 'SIM' : 'NÃO');
                    }
                } catch(e) {
                    console.error(`${LOG_PREFIX} ERRO ao criar painel:`, e);
                    console.error(`${LOG_PREFIX} Stack trace:`, e.stack);
                }
            } else {
                console.log(`${LOG_PREFIX} BODY ainda não disponível, aguardando...`);
                setTimeout(inicializarPainel, 100);
            }
        } else {
            // Remover painel se existir fora da página main
            const painel = document.getElementById('twBuilderPanel');
            if (painel) painel.remove();
            console.log(`${LOG_PREFIX} Fora da página Principal`);
        }
    }
    
    // Aguardar DOM estar pronto
    try {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', inicializarPainel);
        } else {
            inicializarPainel();
        }
    } catch(e) {
        console.error(`${LOG_PREFIX} ERRO CRÍTICO na inicialização:`, e);
    }

    // ========================================================================
    // VERIFICAÇÃO DE PROTOCOLO BIOLÓGICO (Modo Dormir + Insónia)
    // =======================================================================
    const agora = new Date();
    const hora = agora.getHours();
    const min  = agora.getMinutes();
    const seed = agora.getDate();
    const minAcordar      = 30 + (seed % 60);
    const duracaoAcordado = 20 + (seed % 15);

    let estaDormindo = (hora >= HORA_DORMIR && hora < HORA_ACORDAR);
    if (estaDormindo && hora >= 2 && hora <= 4) {
        if (min >= minAcordar && min <= (minAcordar + duracaoAcordado)) {
            estaDormindo = false;
            console.log(`${LOG_PREFIX} 🌙 Insónia: acordei a meio da noite.`);
        }
    }

    if (estaDormindo) {
        setStatus('💤 A dormir... (Protocolo Biológico)');
        setProximo('Nenhum (A dormir)');
        setModoDormir(true);
        console.log(`${LOG_PREFIX} 💤 A dormir. Próximo reload em ~30 min.`);
        agendarRefresh(1800);
        return;
    }

    // ========================================================================
    // HUMANIZAÇÃO — só inicia quando acordado e na página main (melhorado v8.0)
    // ========================================================================
    function humanizar() {
        if (!ANTI_BOT.enabled) return;
        if (!estaNoEcraMain()) return;
        
        // Controle de taxa de ações - evitar padrões
        const agora = Date.now();
        const tempoUltimaAcao = agora - ANTI_BOT.lastAction;
        ANTI_BOT.actionCount++;
        ANTI_BOT.lastAction = agora;
        
        // Scroll aleatório com movimento natural
        if (Math.random() > 0.7) {
            const scrollAmount = randomNormal(50, 150);
            window.scrollBy({ top: scrollAmount, behavior: 'smooth' });
        }
        
        // Movimento de rato simulado (hover em elementos aleatórios)
        if (Math.random() > 0.85) {
            const elementosInterativos = document.querySelectorAll('a, button, .btn, [onclick]');
            if (elementosInterativos.length > 0) {
                const el = elementosInterativos[Math.floor(Math.random() * elementosInterativos.length)];
                if (el && !el.disabled) {
                    el.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
                }
            }
        }
        
        // Pausas aleatórias para quebrar padrões
        if (ANTI_BOT.patternBreak && Math.random() < 0.03) {
            console.log(`${LOG_PREFIX} Pattern break: pausa de ${Math.floor(randomNormal(2000, 1000))}ms`);
        }
    }
    if (estaNoEcraMain()) {
        setInterval(humanizar, humanizedDelay(8000, 0.4));
    }

    // BETA: Atualizar painel de debug periodicamente (sessão, latência, etc.)
    if (estaNoEcraMain()) {
        setInterval(() => {
            if (estadoAtual.debugMode && debugPanelGlobal) {
                atualizarPainelDebug();
            }
        }, 5000); // Atualizar a cada 5 segundos quando em modo debug
    }

    // Atraso inicial (2-5 s) simulando leitura humana (v8.0: humanizedDelay)
    if (estaNoEcraMain()) {
        setTimeout(iniciarGestor, humanizedDelay(3500, 0.3));
    }

    // BETA: Medir latência periodicamente (com variação aleatória para parecer humano)
    if (estaNoEcraMain()) {
        const medirLatenciaComVariacao = () => {
            medirLatencia();
            // Variar entre 2-4 minutos para parecer mais natural
            const proximaMedida = 120000 + Math.random() * 120000;
            setTimeout(medirLatenciaComVariacao, proximaMedida);
        };
        setTimeout(medirLatenciaComVariacao, 30000); // Primeira medição após 30s
    }

    function iniciarGestor() {
        logDebug('INFO', 'iniciarGestor() iniciado');
        
        // NOVO: Verificar Rate Limiting
        if (!checkRateLimit()) {
            setStatus('⏳ Rate limit atingido, aguardando...');
            agendarRefresh(60);
            return;
        }
        
        // NOVO: Verificar Circuit Breaker
        if (!checkCircuitBreaker()) {
            setStatus('🔴 Circuit breaker aberto, aguardando...');
            agendarRefresh(300);
            return;
        }
        
        // NOVO: Aplicar Ghost Mode
        applyGhostMode();
        
        // NOVO: Verificar Idle Detection
        const idleStatus = checkIdle();
        if (idleStatus.isIdle && idleStatus.shouldReduce) {
            logDebug('IDLE', 'Reduzindo frequência de refresh (modo idle)');
        }
        if (idleStatus.isIdle && idleStatus.shouldResume && estadoAtual.pausado) {
            estadoAtual.pausado = false;
            setStatus('▶️ Auto-resume após idle');
        }
        
        // BETA: Ler recursos atuais
        if (game_data && game_data.village) {
            const wood = parseInt(game_data.village.wood || 0, 10);
            const stone = parseInt(game_data.village.stone || 0, 10);
            const iron = parseInt(game_data.village.iron || 0, 10);
            setRecursos(wood, stone, iron);
            logDebug('RECURSOS', `M:${wood} A:${stone} F:${iron}`);
            
            // NOVO: Verificar Resource Push
            const pushStatus = checkResourcePush(game_data.village);
            if (pushStatus.detected && RESOURCE_PUSH.pauseOnPush) {
                logDebug('RESOURCE-PUSH', `Pausando devido a push de ${pushStatus.amount} recursos`);
                // Não pausar completamente, apenas dar mais tempo
            }
        }
        
        // NOVO: Verificar Away Mode
        if (AWAY_MODE.enabled) {
            const now = Date.now();
            if (AWAY_MODE.until > now) {
                logDebug('AWAY-MODE', `Modo away ativo até ${new Date(AWAY_MODE.until).toLocaleString()}`);
            } else if (AWAY_MODE.until > 0 && now > AWAY_MODE.until) {
                logDebug('AWAY-MODE', 'Período de away terminado, desativando...');
                localStorage.removeItem('tw_autobuilder_away_mode');
            }
        }
        
        // NOVO: Verificar War Mode
        checkWarMode();
        
        // NOVO: Verificar Quests
        const questBuildings = checkQuestBuildings();
        if (questBuildings.length > 0) {
            logDebug('QUESTS', `${questBuildings.length} quests de construção pendentes`);
        }
        
        // NOVO: Sniper Mode - verificar janela
        const containerFilaSniper = encontrarContainerFila();
        const sniperStatus = checkSniperWindow(containerFilaSniper);
        if (SNIPER_MODE.enabled && !sniperStatus.shouldBuild && sniperStatus.waitTime > 0) {
            logDebug('SNIPER', `Aguardando janela de sniper (${sniperStatus.waitTime}s)`);
            agendarRefresh(sniperStatus.waitTime);
            return;
        }

        // ==========================================
        // Conclusão Grátis (< 3 minutos) - Múltiplos métodos de deteção
        // ==========================================
        let botaoGratis = null;
        
        // Método 1: Seletor original
        botaoGratis = document.querySelector('.btn-instant-free');
        
        // Método 2: Procurar por texto/content
        if (!botaoGratis) {
            const botoes = document.querySelectorAll('button, a, .btn');
            for (const btn of botoes) {
                const texto = (btn.textContent || btn.innerText || '').toLowerCase();
                const title = (btn.title || '').toLowerCase();
                if ((texto.includes('grátis') || texto.includes('gratis') || texto.includes('free') || 
                     texto.includes('concluir') || texto.includes('terminar')) && 
                    (texto.includes('instant') || texto.includes('agora') || title.includes('gratis'))) {
                    botaoGratis = btn;
                    break;
                }
            }
        }
        
        // Método 3: Procurar na fila de construção por botões de conclusão
        if (!botaoGratis) {
            const containerFilaTemp = encontrarContainerFila();
            if (containerFilaTemp) {
                const btnFila = containerFilaTemp.querySelector('.btn-instant-free, [data-action="instant_finish"], .finish-free, .btn-finish');
                if (btnFila) botaoGratis = btnFila;
            }
        }
        
        if (botaoGratis && botaoGratis.offsetParent !== null) {
            // Verificar se está realmente disponível (não desativado)
            const estaDisponivel = !botaoGratis.classList.contains('btn-disabled') && 
                                   !botaoGratis.classList.contains('disabled') &&
                                   !botaoGratis.disabled &&
                                   botaoGratis.style.display !== 'none';
            
            if (!estaDisponivel) {
                setStatus('Botão grátis a preparar...');
                agendarRefresh(3);
                return;
            }
            
            console.log(`${LOG_PREFIX} Botão grátis encontrado! A clicar...`);
            setStatus('A concluir edifício grátis...');

            
            // Evitar que um alerta nativo prenda apenas esta acao de construcao.
            const confirmOriginal = window.confirm;
            window.confirm = function(msg) {
                const texto = String(msg || '').toLowerCase();
                if (texto.includes('constru') || texto.includes('build') || texto.includes('terminar') || texto.includes('complete')) {
                    return true;
                }
                return confirmOriginal.call(window, msg);
            };

            setTimeout(() => {
                botaoGratis.click();
                
                // O TW muitas vezes abre um popup do jogo a pedir confirmação ("Tens a certeza?")
                // Procuramos e clicamos nesse botão de confirmação 1 segundo depois
                setTimeout(() => {
                    if (confirmarPopupConstrucao()) return;
                    let btnConfirmarPopup = document.querySelector('.btn-confirm-yes, .btn-confirm, .btn-yes, [data-confirm="yes"], [data-action="confirm"], .confirm-dialog button, .popup button');
                    if (btnConfirmarPopup && btnConfirmarPopup.offsetParent !== null) {
                        console.log("[Auto-Builder] Popup de confirmação detetado! A confirmar...");
                        btnConfirmarPopup.click();
                    }
                }, humanizedDelay(1000, 0.2));

                // Reload global depois de tudo processar
                setTimeout(() => {
                    setStatus("A recarregar página...");
                    window.confirm = confirmOriginal;
                    window.location.reload();
                }, humanizedDelay(5000, 0.4));
            }, humanizedDelay(800, 0.3)); 
            
            return; 
        }

        if (typeof game_data === 'undefined') {
            setStatus('Erro: Dados do jogo não encontrados.');
            return;
        }
        // Mostrar nome da aldeia no painel
        setAldeia(game_data?.village?.name || '');

        // ===================================================================
        // NOVO: Verificar ataques e ativar modo defesa se necessário
        // ===================================================================
        const statusAtaques = verificarAtaques();
        if (statusAtaques.detectado) {
            estadoAtual.ataquesDetectados = statusAtaques.count;
            estadoAtual.ultimoAtaqueDetectado = Date.now();
            ativarModoDefesa();
        } else {
            estadoAtual.ataquesDetectados = 0;
        }
        
        // ===================================================================
        // NOVO: Calcular previsões
        // ===================================================================
        calcularPrevisoes(game_data.village);
        
        // ===================================================================
        // NOVO: Verificar auto-ajuste de estratégia
        // ===================================================================
        verificarAutoAjuste(game_data.village);
        
        // ===================================================================
        // NOVO: Verificar scripts externos
        // ===================================================================
        verificarScriptsExternos();

        if (!estaNoEcraMain()) {
            irParaScreen('main', 'A abrir Edificio Principal...');
            return;
        }

        // ===================================================================
        // LEITURA DA FILA DE CONSTRUÇÃO
        // Estratégia: Procurar APENAS dentro do container da fila (build_queue).
        // Nunca procurar na tabela principal para evitar contar botões de build.
        // ===================================================================
        const edificiosAtuais = game_data.village.buildings;
        let niveisNaFila = {};
        let itensNaFila = 0;

        // O TW coloca a fila de construção num elemento com id especifico.
        // Dentro desse container, cada item tem um botão de cancelar com data-building.
        let containerFila = encontrarContainerFila();

        if (containerFila) {
            // Método A: Ler via atributo data-building nos botões de cancelar
            let botoesCancel = containerFila.querySelectorAll('[data-building]');
            botoesCancel.forEach(el => {
                let nome = el.getAttribute('data-building');
                if (nome && nome in nomesPt) {
                    niveisNaFila[nome] = (niveisNaFila[nome] || 0) + 1;
                    itensNaFila++;
                }
            });

            // Método B: Fallback via imagens dentro do container da fila
            if (itensNaFila === 0) {
                containerFila.querySelectorAll('img').forEach(img => {
                    // Regex mais estrita: só letras no nome (sem números) para evitar falsos positivos
                    let match = img.src.match(/\/buildings\/([a-z_]+)\.png/i);
                    if (match && match[1] && match[1] in nomesPt) {
                        niveisNaFila[match[1]] = (niveisNaFila[match[1]] || 0) + 1;
                        itensNaFila++;
                    }
                });
            }

            // Método C: Fallback via texto
            if (itensNaFila === 0) {
                // Contar linhas de dados (tr sem th) como aproximação
                let linhasDados = Array.from(containerFila.querySelectorAll('tr')).filter(linha => !linha.querySelector('th'));
                linhasDados.forEach(linha => {
                    if (linha.textContent.trim().length > 10) {
                        itensNaFila++;
                    }
                });
            }
        }

        const detalhesFila = lerFilaConstrucao(containerFila);
        if (containerFila) {
            niveisNaFila = {};
            detalhesFila.forEach(item => {
                if (item.nome && item.nome in nomesPt) {
                    niveisNaFila[item.nome] = (niveisNaFila[item.nome] || 0) + 1;
                }
            });
            itensNaFila = detalhesFila.length;
        }

        const obraMaisRecente = lerConstrucaoMaisRecente(containerFila);
        if (obraMaisRecente) {
            setObraRecente({
                nome: nomesPt[obraMaisRecente.nome] || obraMaisRecente.nome || 'Construcao',
                tempo: obraMaisRecente.segundos !== null ? formatarSegundos(obraMaisRecente.segundos) : '--'
            });
        } else {
            setObraRecente(null);
        }

        console.log(`${LOG_PREFIX} Fila: ${itensNaFila} itens.`, JSON.stringify(niveisNaFila));

        let edificioAConstruir = null;
        let alvoNivel = null;

        // ===================================================================
        // GESTÃO DE ARMAZÉM (Storage Protection)
        // ===================================================================
        const maxStorageRaw = parseInt(game_data.village.storage_max, 10);
        const maxStorage   = Number.isFinite(maxStorageRaw) && maxStorageRaw > 0 ? maxStorageRaw : 1;
        const woodAtual = parseInt(game_data.village.wood, 10) || 0;
        const stoneAtual = parseInt(game_data.village.stone, 10) || 0;
        const ironAtual = parseInt(game_data.village.iron, 10) || 0;
        const currentWood  = (woodAtual / maxStorage) * 100;
        const currentStone = (stoneAtual / maxStorage) * 100;
        const currentIron  = (ironAtual / maxStorage) * 100;
        const maxPctStorage = Math.max(currentWood, currentStone, currentIron);
        const popAtualGlobal  = parseInt(game_data.village.pop,     10) || 0;
        const popMaximaGlobal = parseInt(game_data.village.pop_max, 10) || 1;

        setArmazem(maxPctStorage);
        setPopulacao(popAtualGlobal, popMaximaGlobal);

        // ===================================================================
        // NOVA LÓGICA V6.0: Injeção de Requisitos e Previsão de Custos
        // ===================================================================
        
        function getAlvoComRequisitos(alvo) {
            let reqs = REQUISITOS_TW[alvo];
            if (reqs) {
                for (let [reqNome, reqNivel] of Object.entries(reqs)) {
                    let nAtual = parseInt(edificiosAtuais[reqNome] || 0, 10);
                    let nFila = niveisNaFila[reqNome] || 0;
                    if ((nAtual + nFila) < reqNivel) {
                        return getAlvoComRequisitos(reqNome); // Resolve recursivamente
                    }
                }
            }
            return alvo;
        }

        // 1. Detetar se estamos na janela de Obras Noturnas (1.5 horas antes de dormir)
        let janelaNoturna = false;
        let horaAtualDecimal = new Date().getHours() + (new Date().getMinutes() / 60);
        let horaDormirDecimal = HORA_DORMIR;
        if (horaDormirDecimal <= horaAtualDecimal) horaDormirDecimal += 24; // Lida com a meia-noite
        let horasAteDormir = horaDormirDecimal - horaAtualDecimal;
        
        if (horasAteDormir > 0 && horasAteDormir <= 1.5) {
            janelaNoturna = true;
        }

        // 2. Encontrar Candidatos Válidos
        // NOVO: Usar getCurrentBuildOrder() que inclui templates e away mode
        let orderToUse = getCurrentBuildOrder();
        
        // NOVO: Aplicar Away Mode filter
        orderToUse = getAwayModeBuildOrder(orderToUse);
        
        // NOVO: Cost Simulator - calcular custo total
        if (COST_SIMULATOR.enabled) {
            const costSim = simulateBuildOrderCost(orderToUse, edificiosAtuais);
            if (costSim) {
                logDebug('COST-SIM', `Custo total restante: ${costSim.totalFormatted} recursos`);
            }
        }
        
        // NOVO: Smart Queue - verificar se deve reservar slot
        if (SMART_QUEUE.enabled && SMART_QUEUE.reserveSlot && maxPctStorage > SMART_QUEUE.slotThreshold) {
            logDebug('SMART-QUEUE', 'Reservando 1 slot na fila (armazém quase cheio)');
            // Ajustar limite de fila para deixar 1 slot livre
        }
        
        if (FARM_MODE.enabled) {
            logDebug('FARM-MODE', 'Usando template de construção rápida para farm');
        }
        
        // NOVO: Adicionar quests de construção aos candidatos
        let candidatos = [];
        // Usar questBuildings já declarado anteriormente
        for (const quest of questBuildings) {
            const atual = parseInt(edificiosAtuais[quest.name] || 0, 10);
            const naFila = niveisNaFila[quest.name] || 0;
            if (atual + naFila < quest.targetLevel) {
                candidatos.push({
                    nome: quest.name,
                    alvo: quest.targetLevel,
                    original: quest.name,
                    score: quest.priority || 100,
                    isQuest: true
                });
            }
        }
        
        for (let [nome, alvo] of orderToUse) {
            let nivelAtual = parseInt(edificiosAtuais[nome] || 0, 10);
            let naFila = niveisNaFila[nome] || 0;
            if ((nivelAtual + naFila) < alvo) {
                let alvoReal = getAlvoComRequisitos(nome);
                
                // === NOVIDADE V7.0: OTIMIZAÇÃO DO EDIFÍCIO PRINCIPAL ===
                // No modo farm, ignorar esta otimização
                if (!FARM_MODE.enabled && alvoReal !== 'main') {
                    let nMain = parseInt(edificiosAtuais['main'] || 0, 10) + (niveisNaFila['main'] || 0);
                    if (alvo >= 20 && nMain < 20) {
                        alvoReal = 'main';
                        console.log(`${LOG_PREFIX} Otimizacao de Tempo: Obra pesada (Nivel ${alvo}). Forcar Ed. Principal para 20.`);
                    } else if (alvo >= 15 && nMain < 15) {
                        alvoReal = 'main';
                        console.log(`${LOG_PREFIX} Otimizacao de Tempo: Obra pesada (Nivel ${alvo}). Forcar Ed. Principal para 15.`);
                    }
                }

                let nRealAtual = parseInt(edificiosAtuais[alvoReal] || 0, 10);
                let nRealFila = niveisNaFila[alvoReal] || 0;
                let nRealAlvo = nRealAtual + nRealFila + 1;
                if (candidatos.some(c => c.nome === alvoReal)) continue;

                let prioridadeBonus = 0;

                // Estratégia agressiva → militar
                if (CURRENT_STRATEGY.FOCO === 'militar') {
                    if (['barracks','stable','smith','garage','wall'].includes(alvoReal)) {
                        prioridadeBonus += 50;
                    }
                }

                // Estratégia económica → recursos
                if (CURRENT_STRATEGY.FOCO === 'recursos') {
                    if (['wood','stone','iron','storage'].includes(alvoReal)) {
                        prioridadeBonus += 50;
                    }
                }

                // Estratégia híbrida → equilíbrio
                if (CURRENT_STRATEGY.FOCO === 'equilibrado') {
                    if (['wood','stone','iron'].includes(alvoReal)) prioridadeBonus += 20;
                    if (['barracks','stable'].includes(alvoReal)) prioridadeBonus += 20;
                }

                // NOVO: Calcular eficiência se ativado
                let effData = null;
                if (EFFICIENCY.enabled) {
                    effData = calculateEfficiency(game_data.village, alvoReal, nRealAlvo);
                    if (effData && effData.score > 0) {
                        prioridadeBonus += Math.floor(effData.score / 10); // Adicionar bónus baseado em eficiência
                    }
                }
                
                candidatos.push({
                    nome: alvoReal,
                    alvo: nRealAlvo,
                    original: nome,
                    score: prioridadeBonus,
                    efficiency: effData
                });
                
                // Juntar até 3 candidatos para Otimização Noturna ou Equilíbrio de Silo
                if (candidatos.length >= 3) break;
            }
        }

        // NOVIDADE V7.0: CÁLCULO DE ASSIMETRIA DO ARMAZÉM
        let minPctStorage = Math.min(currentWood, currentStone, currentIron);
        let assimetria = maxPctStorage - minPctStorage;
        let modoEquilibrio = (assimetria > 40 && maxPctStorage > 50);

        if (candidatos.length > 0) {
            let extrairCusto = (row, seletor) => {
                let el = row.querySelector(seletor);
                if (!el && seletor === '.cost_pop') {
                    // Fallback para apanhar pop nalguns temas antigos
                    let iconPop = row.querySelector('[src*="pop.png"]');
                    if (iconPop && iconPop.nextElementSibling) return parseInt(iconPop.nextElementSibling.textContent.replace(/\D/g, ''), 10) || 0;
                }
                return el ? parseInt(el.textContent.replace(/\D/g, ''), 10) : 0;
            };

            // 3. Otimização da Fila Noturna ou Equilíbrio de Silo
            if (janelaNoturna && candidatos.length > 1) {
                let melhorCandidato = candidatos[0];
                let maiorTempo = -1;
                candidatos.forEach(c => {
                    let row = document.getElementById('main_buildrow_' + c.nome);
                    if (row) {
                        let tEl = row.querySelector('.build_time');
                        if (tEl) {
                            let m = tEl.textContent.trim().match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})$/);
                            if (m) {
                                let t = (m[1]?parseInt(m[1],10):0)*3600 + parseInt(m[2],10)*60 + parseInt(m[3],10);
                                if (t > maiorTempo) {
                                    maiorTempo = t;
                                    melhorCandidato = c;
                                }
                            }
                        }
                    }
                });
                edificioAConstruir = melhorCandidato.nome;
                alvoNivel = melhorCandidato.alvo;
                if (melhorCandidato.nome !== candidatos[0].nome) {
                    console.log(`${LOG_PREFIX} Obras Noturnas: Escolhido ${edificioAConstruir} pelo maior tempo de construção.`);
                }
            } else if (modoEquilibrio && candidatos.length > 1) {
                // NOVIDADE V7.0: EQUILÍBRIO DE SILO
                let melhorCandidato = candidatos[0];
                let maiorScore = -Infinity;
                candidatos.forEach(c => {
                    let row = document.getElementById('main_buildrow_' + c.nome);
                    if (row) {
                        let cW = extrairCusto(row, '.cost_wood');
                        let cS = extrairCusto(row, '.cost_stone');
                        let cI = extrairCusto(row, '.cost_iron');
                        let score = (cW * currentWood) + (cS * currentStone) + (cI * currentIron);
                        if (score > maiorScore) {
                            maiorScore = score;
                            melhorCandidato = c;
                        }
                    }
                });
                edificioAConstruir = melhorCandidato.nome;
                alvoNivel = melhorCandidato.alvo;
                if (melhorCandidato.nome !== candidatos[0].nome) {
                    console.log(`${LOG_PREFIX} Silo Protection: Escolhido ${edificioAConstruir} para equilibrar recursos (Diferença ${assimetria.toFixed(0)}%).`);
                }
            } else {
                candidatos.sort((a, b) => (b.score || 0) - (a.score || 0));
                edificioAConstruir = candidatos[0].nome;
                alvoNivel = candidatos[0].alvo;
                logDebug('DECISÃO', `Escolhido: ${nomesPt[edificioAConstruir]} (N${alvoNivel}) Score: ${candidatos[0].score}`);
            }

            // 4. Previsão de Custo e População Futura
            let row = document.getElementById('main_buildrow_' + edificioAConstruir);
            if (row) {
                let costWood = extrairCusto(row, '.cost_wood');
                let costStone = extrairCusto(row, '.cost_stone');
                let costIron = extrairCusto(row, '.cost_iron');
                let costPop = extrairCusto(row, '.cost_pop');
                let maxCustoRes = Math.max(costWood, costStone, costIron);
                
                let popEstimadaFila = itensNaFila * 5; 
                let popNecessaria = popAtualGlobal + popEstimadaFila + costPop;
                
                if (maxCustoRes > maxStorage && maxStorage > 0) {
                    let nArmazem = parseInt(edificiosAtuais['storage'] || 0, 10);
                    let nFilaArmazem = niveisNaFila['storage'] || 0;
                    if (nArmazem < 30) {
                        console.log(`${LOG_PREFIX} Previsão: Custo (${maxCustoRes}) excede Armazém. Injetando Armazém!`);
                        edificioAConstruir = 'storage';
                        alvoNivel = nArmazem + nFilaArmazem + 1;
                    }
                } else if (popNecessaria > popMaximaGlobal && popMaximaGlobal > 1) {
                    let nFazenda = parseInt(edificiosAtuais['farm'] || 0, 10);
                    let nFilaFazenda = niveisNaFila['farm'] || 0;
                    if (nFazenda < 30) {
                        console.log(`${LOG_PREFIX} Previsão PopFutura: ${popNecessaria}/${popMaximaGlobal}. Injetando Fazenda!`);
                        edificioAConstruir = 'farm';
                        alvoNivel = nFazenda + nFilaFazenda + 1;
                    }
                }
            }
        }

        // ===================================================================
        // Barreiras de Segurança Originais (Thresholds)
        // ===================================================================
        // Prioridade Absoluta ao Armazém se estiver quase a transbordar (> THRESHOLD)
        if (maxPctStorage > STORAGE_THRESHOLD) {
            let nivelArmazem  = parseInt(edificiosAtuais['storage'] || 0, 10);
            let naFilaArmazem = parseInt(niveisNaFila['storage']    || 0, 10);
            if (naFilaArmazem === 0 && nivelArmazem < 30) {
                console.log(`${LOG_PREFIX} Armazém em ${maxPctStorage.toFixed(0)}%. Priorizando Armazém!`);
                edificioAConstruir = 'storage';
                alvoNivel = nivelArmazem + 1;
            }
        }

        // Prioridade à Fazenda se estiver muito cheia (> THRESHOLD)
        const percentPop = (popAtualGlobal / popMaximaGlobal) * 100;
        if (percentPop >= POPULATION_THRESHOLD) {
            let nivelFazenda  = parseInt(edificiosAtuais['farm'] || 0, 10);
            let naFilaFazenda = parseInt(niveisNaFila['farm']    || 0, 10);
            if (naFilaFazenda === 0 && nivelFazenda < 30) {
                console.log(`${LOG_PREFIX} ⚠️ Pop. ${popAtualGlobal}/${popMaximaGlobal} (${percentPop.toFixed(1)}%). Priorizando Fazenda!`);
                setStatus(`⚠️ Pop. alta (${percentPop.toFixed(0)}%) – Priorizando Fazenda!`);
                edificioAConstruir = 'farm';
                alvoNivel = nivelFazenda + 1;
            }
        }

        // Micro-break (15% de chance) - v8.0: humanizedDelay
        if (edificioAConstruir && Math.random() < CHANCE_MICRO_BREAK) {
            setStatus('☕ Pausa rápida... (humanização)');
            agendarRefresh(600);
            return;
        }

        // NOVO: Smart Retries - tentar alternativas se não encontrou edifício principal
        if (!edificioAConstruir && FARM_MODE.enabled) {
            // No modo farm, tentar pelo menos subir recursos básicos
            const alternativa = tentarAlternativa('main', edificiosAtuais, niveisNaFila);
            if (alternativa) {
                edificioAConstruir = alternativa.nome;
                alvoNivel = alternativa.nivel;
                logDebug('SMART-RETRY', `Modo farm: usando alternativa ${nomesPt[edificioAConstruir]}`);
            }
        }
        
        if (!edificioAConstruir) {
            setStatus('Todas as construções terminadas!');
            setProximo('Nenhum');
            logDebug('SUCESSO', 'Todas as construções terminadas nesta aldeia!');
            
            // NOVO: Notificação de conclusão
            if (NOTIFICATIONS.constructionComplete) {
                sendNotification('Construções Completas', `Todas as construções da aldeia ${estadoAtual.aldeia || ''} foram concluídas!`, '🏗️');
            }
            
            // NOVO: Village Rotation
            if (VILLAGE_ROTATION.enabled && game_data && game_data.player && game_data.player.villages > 1) {
                const nextVillage = getNextRotationVillage();
                if (nextVillage) {
                    setStatus(`Rotação: Indo para ${nextVillage.name || 'próxima aldeia'}...`);
                    logDebug('ROTATION', `Mudando para aldeia: ${nextVillage.name || nextVillage.id}`);
                    // Navegar para a próxima aldeia na rotação
                    const villageUrl = `/game.php?village=${nextVillage.id}&screen=main`;
                    setTimeout(() => {
                        window.location.href = villageUrl;
                    }, humanizedDelay(4000, 0.3));
                    return;
                }
            }
            
            if (AUTO_NEXT_VILLAGE && game_data && game_data.player && game_data.player.villages > 1) {
                setStatus('Todas as construções terminadas! A passar para próxima aldeia...');
                logDebug('DECISÃO', 'Mudando para próxima aldeia');
                irParaProximaAldeia(humanizedDelay(6000, 0.3));
            }
            return;
        }

        let nomeVisual = nomesPt[edificioAConstruir] || edificioAConstruir;
        let nivelA = parseInt(edificiosAtuais[edificioAConstruir] || 0, 10);
        let nivelF = niveisNaFila[edificioAConstruir] || 0;
        
        // NOVO: Mostrar dados de eficiência se disponíveis
        let effText = '';
        const selectedCandidate = candidatos.find(c => c.nome === edificioAConstruir && c.alvo === alvoNivel);
        if (EFFICIENCY.enabled && selectedCandidate?.efficiency) {
            const eff = selectedCandidate.efficiency;
            if (eff.roi !== Infinity) {
                effText = ` | ROI: ${Math.floor(eff.roi/60)}h`;
            }
        }
        
        setProximo(`${nomeVisual} (Alvo: ${alvoNivel} | Atual: ${nivelA}+${nivelF})${effText}`);

        // Deteção inteligente de Conta Premium (múltiplos métodos)
        let temPremium = false;
        if (typeof game_data !== 'undefined') {
            // Método 1: game_data.premium (Booleano direto em muitas versões)
            if (game_data.premium) temPremium = true;
            
            // Método 2: game_data.player.premium
            if (game_data.player && game_data.player.premium) temPremium = true;

            // Método 3: game_data.features
            if (game_data.features) {
                const f = game_data.features;
                if ((f.Premium && f.Premium.active) || (f.premium && f.premium.active)) temPremium = true;
                if (f.AccountBenefits || f.account_benefits || f.Account_benefits) temPremium = true;
            }
        }
        
        // Método 4: DOM
        if (!temPremium) {
            const selectors = '.premium-indicator, .premium-active, .account-status-premium, .premium-label, #premium_account_status, .icon.header.premium';
            if (document.querySelector(selectors)) temPremium = true;
        }

        // Método 5: Tabela de construção (se houver mais de 2 itens, é porque tem premium ou pagou)
        if (!temPremium && itensNaFila > 2) temPremium = true;
        let limiteFila = temPremium ? 5 : 2;
        estadoAtual.temPremium = temPremium;
        atualizarPainel();

        if (itensNaFila >= limiteFila) {
            let s = lerMenorTimer(containerFila);
            setStatus(`Fila cheia (${itensNaFila}/${limiteFila}). Próxima vaga em ${formatarSegundos(s)}.`);
            logDebug('FILA', `Fila cheia ${itensNaFila}/${limiteFila} | Próxima vaga: ${formatarSegundos(s)} | Premium: ${temPremium}`);
            if (s < 30) s = 30;
            agendarRefresh(s + 15);
            return;
        }

        // ===================================================================
        // ENCONTRAR O BOTÃO DE BUILD NA TABELA PRINCIPAL
        // Procuramos especificamente o botão de upgrade ATIVO, não elementos da fila.
        // A tabela principal tem a class 'main-table' ou os botões têm href com 'action=build'
        // ===================================================================
        
        // Procurar botão de build: procurar em múltiplos seletores possíveis
        let botaoBuild = null;
        
        // Método 1: Procurar na linha específica do edifício
        const buildRow = document.getElementById('main_buildrow_' + edificioAConstruir);
        if (buildRow) {
            // Procurar botão ativo na linha
            const btnAtivo = buildRow.querySelector('.btn-build:not(.disabled):not(.inactive):not([disabled]), .btn-build-confirm, a[href*="action=build"]:not(.disabled)');
            if (btnAtivo && (!containerFila || !containerFila.contains(btnAtivo))) {
                botaoBuild = btnAtivo;
            }
            
            // Se não encontrou ativo, procurar qualquer botão (mesmo inativo) para verificar estado
            if (!botaoBuild) {
                const btnQualquer = buildRow.querySelector('.btn-build, .btn-build-confirm, a[href*="action=build"], button[onclick*="build"], a[onclick*="build"]');
                if (btnQualquer && (!containerFila || !containerFila.contains(btnQualquer))) {
                    botaoBuild = btnQualquer;
                }
            }
        }
        
        // Método 2: Procurar globalmente se não encontrou na linha
        if (!botaoBuild) {
            let todosBotoes = document.querySelectorAll(`a[data-building="${edificioAConstruir}"], button[data-building="${edificioAConstruir}"], #main_buildrow_${edificioAConstruir} a, #main_buildrow_${edificioAConstruir} button`);
            todosBotoes.forEach(btn => {
                let dentroFila = containerFila && containerFila.contains(btn);
                let temHrefBuild = btn.href && btn.href.includes('action=build');
                let temOnclickBuild = btn.getAttribute('onclick') && btn.getAttribute('onclick').includes('build');
                let eBotaoBuild = btn.classList.contains('btn-build') || btn.classList.contains('btn-build-confirm') || btn.classList.contains('btn-build-inactive');
                
                if (!dentroFila && (temHrefBuild || temOnclickBuild || eBotaoBuild)) {
                    botaoBuild = btn;
                }
            });
        }
        
        // Método 3: Procurar por texto na tabela
        if (!botaoBuild) {
            const tabela = document.querySelector('.main-table, .buildings-table, #buildings_table');
            if (tabela) {
                const linhas = tabela.querySelectorAll('tr');
                for (const linha of linhas) {
                    const nomeEl = linha.querySelector('.building-name, .build_label, td:first-child');
                    if (nomeEl && nomeEl.textContent.toLowerCase().includes(nomeVisual.toLowerCase())) {
                        const btn = linha.querySelector('.btn-build, .btn-build-confirm, a[href*="action=build"], button');
                        if (btn && (!containerFila || !containerFila.contains(btn))) {
                            botaoBuild = btn;
                            break;
                        }
                    }
                }
            }
        }

        if (botaoBuild) {
            // Verificar se está inativo por falta de recursos
            let estaInativo = botaoBuild.classList.contains('inactive') || 
                              botaoBuild.classList.contains('btn-build-inactive') ||
                              botaoBuild.classList.contains('btn-disabled') ||
                              botaoBuild.classList.contains('disabled') ||
                              botaoBuild.getAttribute('aria-disabled') === 'true' ||
                              botaoBuild.disabled ||
                              botaoBuild.style.display === 'none' ||
                              botaoBuild.style.visibility === 'hidden';

            if (estaInativo) {
                // PASSO CRÍTICO: distinguir "fila cheia" de "falta de recursos".
                // Se houver 2 ou mais itens na fila, a fila está cheia (limite padrão sem CP).
                // Se houver 1 item e o botão estiver inativo, pode ser falta de recursos.
                
                let timersNaPagina = document.querySelectorAll('.timer, .countdown, [id*="timer"]');
                let temTimer = Array.from(timersNaPagina).some(t => /\d:\d{2}/.test(t.textContent.trim()));
                
                // Procurar por textos de erro comuns no botão ou perto dele
                let textoErro = (botaoBuild.title || botaoBuild.innerText || "").toLowerCase();
                let msgFilaCheia = textoErro.includes("cheia") || textoErro.includes("full");
                let msgRecursos = textoErro.includes("recursos") || textoErro.includes("resources") || textoErro.includes("disponíveis");

                // Decisão inteligente:
                let filaRealmenteCheia = (itensNaFila >= limiteFila) || (temTimer && msgFilaCheia);
                let faltaRecursosReal = msgRecursos || (!filaRealmenteCheia && !temTimer);

                if (filaRealmenteCheia) {
                    let s = lerMenorTimer(containerFila);
                    setStatus(`Fila cheia (${itensNaFila} itens). Próxima vaga em ${formatarSegundos(s)}.`);
                    if (s < 30) s = 30;
                    agendarRefresh(s + 15);
                } else if (faltaRecursosReal) {
                    setStatus(`Sem recursos para ${nomeVisual}.`);
                    const rowSelecionada = document.getElementById('main_buildrow_' + edificioAConstruir);
                    console.log(`${LOG_PREFIX} [DEBUG MAIN] Calculando espera para ${nomeVisual}...`);
                    console.log(`${LOG_PREFIX} [DEBUG MAIN] rowSelecionada:`, rowSelecionada);
                    console.log(`${LOG_PREFIX} [DEBUG MAIN] game_data.village:`, game_data && game_data.village);
                    let esperaRecursos = calcularEsperaRecursos(rowSelecionada, game_data.village);
                    console.log(`${LOG_PREFIX} [DEBUG MAIN] esperaRecursos retornou:`, esperaRecursos);
                    if (AUTO_NEXT_VILLAGE && game_data && game_data.player && game_data.player.villages > 1) {
                        setStatus(`Sem recursos. A saltar para a próxima aldeia...`);
                        irParaProximaAldeia(humanizedDelay(4000, 0.3));
                    } else if (Number.isFinite(esperaRecursos) && esperaRecursos > 0) {
                        if (esperaRecursos > MAX_WAIT_SECONDS) {
                            console.warn(`${LOG_PREFIX} Espera de recursos anormal detectada: ${formatarSegundos(esperaRecursos)}. Limitando a ${formatarSegundos(MAX_WAIT_SECONDS)}.`);
                            esperaRecursos = MAX_WAIT_SECONDS;
                        }
                        setStatus(`Sem recursos para ${nomeVisual}. A aguardar ${formatarSegundos(esperaRecursos)}.`);
                        agendarRefresh(Math.max(60, esperaRecursos + 70));
                    } else {
                        // esperaRecursos é null, 0, ou inválido
                        console.warn(`${LOG_PREFIX} Erro ao calcular espera de recursos. Tentando novamente em 20 min.`);
                        agendarRefresh(20 * 60);
                    }
                } else {
                    // Requisitos não cumpridos (edifício dependente em falta)
                    setStatus(`Requisitos em falta para ${nomeVisual}.`);
                    
                    // NOVO: Registrar falha no Circuit Breaker
                    recordFailure();
                    
                    agendarRefresh(10 * 60);
                }
            } else {
                setStatus(`A construir ${nomeVisual}...`);
                registarHistorico(`${nomeVisual} → nível ${alvoNivel}`);
                adicionarHistorico(`${nomeVisual} N${alvoNivel}`);
                logDebug('SUCESSO', `Iniciando: ${nomeVisual} Nível ${alvoNivel}`);
                
                // NOVO: Registrar sucesso no Circuit Breaker
                recordSuccess();
                
                highlightElement('#main_buildrow_' + edificioAConstruir, '#00ff88', 3000);
                
                // NOVO: Atualizar estatísticas
                const rowStats = document.getElementById('main_buildrow_' + edificioAConstruir);
                if (rowStats) {
                    const recursosUsados = {
                        wood: extrairCustoRow(rowStats, '.cost_wood'),
                        stone: extrairCustoRow(rowStats, '.cost_stone'),
                        iron: extrairCustoRow(rowStats, '.cost_iron')
                    };
                    atualizarEstatistica('construcao', {
                        nome: nomeVisual,
                        nivel: alvoNivel,
                        recursos: recursosUsados
                    });
                }
                
                // Incrementar contador de sessao persistente
                let nAcoes = parseInt(localStorage.getItem('tw_autobuilder_session_actions') || '0', 10) + 1;
                localStorage.setItem('tw_autobuilder_session_actions', nAcoes);
                estadoAtual.acoes = nAcoes;
                const elAcoes = document.getElementById('twAcoesText');
                if (elAcoes) elAcoes.innerText = `${nAcoes} obras`;
                else atualizarPainel();
                
                // NOVO: Notificação de construção iniciada
                if (NOTIFICATIONS.constructionComplete) {
                    sendNotification('Construção Iniciada', `${nomeVisual} nível ${alvoNivel} em ${estadoAtual.aldeia || 'aldeia'}`, '🚧');
                }

                console.log(`${LOG_PREFIX} Construir ${nomeVisual} → nível ${alvoNivel}`);
                
                // NOVO: Aplicar fator stealth ao delay
                const stealthFactor = ajustarStealth();
                let tempoAteClicar = Math.floor(humanizedDelay(3000, 0.4) / stealthFactor);
                if (stealthFactor < 1) {
                    logDebug('STEALTH', `Delay ajustado: ${tempoAteClicar}ms (fator: ${stealthFactor})`);
                }

                setTimeout(() => {
                    if (botaoBuild.href && botaoBuild.href.includes('action=build')) {
                        window.location.href = botaoBuild.href; 
                    } else {
                        botaoBuild.click();
                        // Humanização: após clicar, não recarregar logo, esperar um pouco
                        setTimeout(() => {
                            if (AUTO_NEXT_VILLAGE && game_data && game_data.player && game_data.player.villages > 1 && itensNaFila >= 1) {
                                irParaProximaAldeia();
                            } else {
                                location.reload();
                            }
                        }, humanizedDelay(3500, 0.5)); 
                    }
                }, tempoAteClicar);
            }
        } else {
            setStatus(`Tudo construído ou requisitos em falta.`);
            logDebug('INFO', 'Nada para construir - requisitos em falta ou tudo completo');
            if (AUTO_NEXT_VILLAGE && game_data && game_data.player && game_data.player.villages > 1) {
                logDebug('DECISÃO', 'Mudando para próxima aldeia');
                irParaProximaAldeia(humanizedDelay(6000, 0.3));
            }
        }
    }

    function lerMenorTimer(container = encontrarContainerFila()) {
        try {
            const fila = lerFilaConstrucao(container);
            if (fila.length > 0) {
                // Tenta apanhar o tempo do primeiro item da fila (o que acaba primeiro)
                for (let item of fila) {
                    if (Number.isFinite(item.segundos) && item.segundos >= 5) {
                        console.log(`${LOG_PREFIX} Timer encontrado na fila: ${formatarSegundos(item.segundos)}`);
                        return item.segundos;
                    }
                }
            }
        } catch(e) {
            console.log(`${LOG_PREFIX} Erro ao ler timer da fila:`, e);
        }

        let menor = Infinity;
        try {
            const queueContainers = [
                document.getElementById('buildqueue'), document.getElementById('build_queue'),
                document.getElementById('queue'), document.querySelector('#buildings_queue'),
                document.querySelector('.build-queue-wrapper'), document.querySelector('.queue'),
                document.querySelector('.build-queue'), document.querySelector('.tw-buildqueue')
            ].filter(Boolean);
            
            queueContainers.forEach(container => {
                let matches = container.innerText.match(/\b(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\b/g);
                if (matches) {
                    matches.forEach(tempoTxt => {
                        let partes = tempoTxt.match(/(?:(\d{1,2}):)?(\d{1,2}):(\d{2})/);
                        if (partes) {
                            let total = (partes[1] ? parseInt(partes[1],10) : 0)*3600 + parseInt(partes[2],10)*60 + parseInt(partes[3],10);
                            if (total >= 5 && total <= MAX_PURGE_MATCH_SECONDS && total < menor) menor = total;
                        }
                    });
                }
            });
        } catch(e) { console.log(`${LOG_PREFIX} Erro fallback timer:`, e); }
        
        if (menor === Infinity || menor < 5) {
            console.warn(`${LOG_PREFIX} Nenhum timer válido encontrado. Usando padrão de 5 min.`);
            return 5 * 60;
        }
        return menor;
    }

})();
