// ==UserScript==
// @name FarmGood Automatico PT
// @namespace Violentmonkey Scripts
// @include https://pt*.tribalwars.com.pt/**am_farm**
// @grant none
// ==/UserScript==

(function() {
    // URL do script
    var scriptURL = 'https://higamy.github.io/TW/Scripts/Approved/FarmGodCopy.js';

    // Tempo em minutos para a atualização e execução do script
    var tempoAtualizacao = 15; // Atualizado para 15 minutos conforme pedido

    // Variável para parar o loop se for necessário
    var isLooping = true;

    // Função para carregar e executar o script externo
    function loadScript(url, callback) {
        var script = document.createElement('script');
        script.type = 'text/javascript';
        script.src = url;

        // Quando o script terminar de carregar, executa o callback
        script.onload = function() {
            if (callback) callback();
        };

        // Adiciona o script ao documento (head ou body)
        document.head.appendChild(script);
    }

    // Função para simular o pressionar de "Enter" várias vezes com intervalos aleatórios
    function pressionarEnter() {
        if (!isLooping) return;

        var event = new KeyboardEvent('keydown', {
            key: 'Enter',
            code: 'Enter',
            keyCode: 13,
            which: 13,
            bubbles: true,
            cancelable: true
        });

        // Gera um atraso aleatório pequeno (150ms a 400ms)
        var randomDelay = 150 + Math.random() * 250;
        
        // 2% de chance de ter uma pausa maior como se tivesse hesitado ou mexido o rato
        if (Math.random() < 0.02) {
            randomDelay += 1000 + Math.random() * 2000;
        }

        setTimeout(function() {
            document.dispatchEvent(event);
            pressionarEnter(); // Continua a pressionar Enter recursivamente
        }, randomDelay);
    }

    // Função para simular cliques aleatórios para esperar o carregamento das opções
    function esperarEClicarBotaoPlanFarms() {
        // Pausa aleatória entre 1 a 3 segundos antes de procurar o botão
        var randomWait = 1000 + Math.random() * 2000;

        setTimeout(function() {
            var botaoPlanFarms = document.querySelector("#popup_box_FarmGod > div > div > input");
            if (botaoPlanFarms) {
                botaoPlanFarms.click();
                pressionarEnter(); // Inicia o ciclo de simulação de pressionar "Enter"
            }
        }, randomWait); 
    }

    // Função para criar e atualizar um timer visual na tela
    function iniciarTimerVisual(duracaoEmMinutos) {
        var tempoRestante = Math.floor(duracaoEmMinutos * 60); // converter para segundos

        // Criar o elemento do timer na interface
        var timerDiv = document.createElement('div');
        timerDiv.id = 'twFarmTimer';
        timerDiv.style.position = 'fixed';
        timerDiv.style.bottom = '20px';
        timerDiv.style.right = '20px';
        timerDiv.style.padding = '10px 15px';
        timerDiv.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
        timerDiv.style.color = '#fff';
        timerDiv.style.fontSize = '18px';
        timerDiv.style.fontWeight = 'bold';
        timerDiv.style.borderRadius = '5px';
        timerDiv.style.zIndex = '99999';
        timerDiv.style.pointerEvents = 'none';
        timerDiv.style.boxShadow = '0 0 10px rgba(0,0,0,0.5)';
        document.body.appendChild(timerDiv);

        function atualizarTexto() {
            var min = Math.floor(tempoRestante / 60);
            var seg = tempoRestante % 60;
            timerDiv.innerText = 'Próximo Farm: ' + min + 'm ' + (seg < 10 ? '0' : '') + seg + 's';
        }

        atualizarTexto();

        var intervalo = setInterval(function() {
            tempoRestante--;
            if (tempoRestante <= 0) {
                clearInterval(intervalo);
                timerDiv.innerText = 'A atualizar...';
            } else {
                atualizarTexto();
            }
        }, 1000);
    }

    // Função para atualizar a página e executar o script complementar
    function atualizarPagina() {
        location.reload();
    }

    // Função para executar o ciclo de atualização e execução do script
    function executarCiclo() {
        // MODO SONO E INSÓNIA
        const CONFIG = {
            DORMIR: {
                inicio: 2,
                fim: 7,
                janelasInsonia: [
                    { startMin: 210, endMin: 220, duracaoMin: 8 }, // 03:30 - 03:40
                    { startMin: 345, endMin: 355, duracaoMin: 12 } // 05:45 - 05:55
                ]
            }
        };

        function obterJanelaInsonia() {
            const agora = new Date();
            const minutosAgora = (agora.getHours() * 60) + agora.getMinutes();
            return CONFIG.DORMIR.janelasInsonia.find(j => minutosAgora >= j.startMin && minutosAgora <= j.endMin);
        }

        const h = new Date().getHours();
        if (h >= CONFIG.DORMIR.inicio && h < CONFIG.DORMIR.fim) {
            if (!obterJanelaInsonia()) {
                console.log("[Auto-FarmGod] A dormir... Zzz...");
                iniciarTimerVisual(30); // 30 minutos de pausa
                setTimeout(atualizarPagina, 30 * 60 * 1000);
                return;
            }
        }

        loadScript(scriptURL, function() {
            esperarEClicarBotaoPlanFarms();
        });

        // Em vez de exatamente 15 minutos, variamos o tempo em até +/- 2 minutos (para parecer mais humano)
        var variacao = (Math.random() * 4) - 2; // entre -2 e +2 minutos
        var tempoReal = tempoAtualizacao + variacao;

        // Inicia o timer visual na tela com o tempo aleatório calculado
        iniciarTimerVisual(tempoReal);

        // Define o timeout real de espera antes de atualizar a página
        setTimeout(function() {
            atualizarPagina();
        }, Math.floor(tempoReal * 60 * 1000)); // arredonda o valor em ms
    }

    // Inicia o processo
    executarCiclo();
})();