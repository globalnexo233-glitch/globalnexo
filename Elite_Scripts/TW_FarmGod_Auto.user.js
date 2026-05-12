// ==UserScript==
// @name         TW FarmGod Auto (Elite)
// @namespace    Violentmonkey Scripts
// @version      1.0.1
// @description  FarmGood Automatico PT com simulação humana e timer Elite.
// @author       quesalhas
// @include      https://pt*.tribalwars.com.pt/**am_farm**
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    var scriptURL = 'https://higamy.github.io/TW/Scripts/Approved/FarmGodCopy.js';
    var tempoAtualizacao = 15; 
    var isLooping = true;

    function loadScript(url, callback) {
        var script = document.createElement('script');
        script.type = 'text/javascript';
        script.src = url;
        script.onload = function() { if (callback) callback(); };
        document.head.appendChild(script);
    }

    function pressionarEnter() {
        if (!isLooping) return;
        
        const popup = document.getElementById('popup_box_FarmGod');
        const widget = document.getElementById('am_widget_FarmGod');
        
        if (!popup && !widget) {
            console.log("[Auto-FarmGod] Parando Enter: Interface não encontrada.");
            isLooping = false;
            return;
        }

        var event = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true });
        var randomDelay = 200 + Math.random() * 350;
        
        if (Math.random() < 0.03) randomDelay += 1500 + Math.random() * 3500;

        setTimeout(function() {
            document.dispatchEvent(event);
            pressionarEnter();
        }, randomDelay);
    }

    function esperarEClicarBotaoPlanFarms() {
        var randomWait = 1000 + Math.random() * 2000;
        setTimeout(function() {
            var botaoPlanFarms = document.querySelector("#popup_box_FarmGod > div > div > input");
            if (botaoPlanFarms) {
                botaoPlanFarms.click();
                pressionarEnter();
            }
        }, randomWait); 
    }

    function iniciarTimerVisual(duracaoEmMinutos) {
        var tempoRestante = Math.floor(duracaoEmMinutos * 60);
        var timerDiv = document.createElement('div');
        timerDiv.id = 'twFarmTimer';
        timerDiv.style.cssText = "position:fixed; bottom:20px; right:20px; padding:10px 15px; backgroundColor:rgba(0,0,0,0.8); color:#fff; fontSize:18px; fontWeight:bold; borderRadius:5px; zIndex:99999; pointerEvents:none; boxShadow:0 0 10px rgba(0,0,0,0.5);";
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

    function atualizarPagina() { location.reload(); }

    function executarCiclo() {
        const CONFIG = {
            DORMIR: {
                inicio: 2,
                fim: 7,
                janelasInsonia: [
                    { startMin: 210, endMin: 220, duracaoMin: 8 }, 
                    { startMin: 345, endMin: 355, duracaoMin: 12 } 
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
                iniciarTimerVisual(30);
                setTimeout(atualizarPagina, 30 * 60 * 1000);
                return;
            }
        }

        loadScript(scriptURL, function() { esperarEClicarBotaoPlanFarms(); });
        var variacao = (Math.random() * 4) - 2;
        var tempoReal = tempoAtualizacao + variacao;
        iniciarTimerVisual(tempoReal);
        setTimeout(function() { atualizarPagina(); }, Math.floor(tempoReal * 60 * 1000));
    }

    executarCiclo();
})();
