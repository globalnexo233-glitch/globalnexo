// ==UserScript==
// @name         TW Auto-Buscas (Scavenge)
// @namespace    Violentmonkey Scripts
// @version      2.1
// @description  Coleta com todas as unidades selecionadas, mediante tempo limite para cada busca
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/game.php?*mode=scavenge*
// @grant        none
// ==/UserScript==

// ALTERAR AQUI O TEMPO DE MUDANÇA DE ALDEIA E/OU TEMPO LIMITE DE CADA BUSCA
var tempo = 40000; // Tempo em milissegundos para mudar de aldeia em aldeia
var limittemp = '03:30:00'; // Tempo máximo em HH:MM:SS permitido para cada busca

// ESCOLHER AQUI AS UNIDADES QUE QUEREM UTILIZAR
var usalanca = 1;      // 0 não usa lança e 1 usa lança
var usaespada = 1;     // 0 não usa espadachim e 1 usa espadachim
var usapesada = 1;     // 0 não usa CP e 1 usa CP
var usaviking = 1;     // 0 não usa viking e 1 usa viking
var usaleve = 0;       // 0 não usa CL e 1 usa CL
var usaarqueiro = 1;   // 0 não usa arqueiro e 1 usa arqueiro
var usaarqcavalo = 1;  // 0 não usa arqueiro a cavalo e 1 usa arqueiro a cavalo

(function () {
    'use strict';

    function arrancar() {
        if (typeof TribalWars === 'undefined') return;

        var turbinatorTW = TribalWars.getGameData();
        var tag = turbinatorTW.world + '_' + turbinatorTW.player.name + '_' + turbinatorTW.screen + '_' + turbinatorTW.mode;
        var nLoop = 5;
        var recs = [["25", "30", "25"], ["250", "300", "250"], ["1000", "1200", "1000"], ["10000", "12000", "10000"]];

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
                console.log("[Auto-Buscas] A dormir... Zzz...");
                setTimeout(() => location.reload(), 30 * 60 * 1000);
                return;
            }
        }

        iniciar();
        loop(nLoop);
        recarregar(60);

        function iniciar() {
            var btns = buscarObjeto("a.btn.btn-default.free_send_button:not(.btn-disabled)");
            if (btns !== undefined) {
                if ($("#scavenge_screen > div.scavenge-screen-main-widget > div.options-container > div:nth-child(" + (btns.length + 1) + ") > div.status-specific > div > div.action-container > a.btn.btn-default").hasClass("unlock-button")) {
                    unlock(btns.length);
                }
            }
            logica();
        }

        function aleatorio(menor, maior) {
            var intervalo = Math.round(maior - menor);
            return Math.floor(Math.random() * intervalo) + menor;
        }

        function loop(segundos) {
            setInterval(function () {
                setTimeout(function () {
                    iniciar();
                }, aleatorio(segundos * 1000 * 0.01, segundos * 1000 * 0.10));
            }, segundos * 1000);
        }

        function recarregar(minutos) {
            setInterval(function () {
                setTimeout(function () {
                    window.location.reload();
                }, aleatorio(minutos * 60000 * 0.01, minutos * 60000 * 0.10));
            }, minutos * 60000);
        }

        function buscarObjeto(sObj) {
            var objeto = document.querySelectorAll(sObj);
            if (objeto !== undefined && objeto[0] !== undefined) {
                return objeto;
            }
            return undefined;
        }

        function retornarInteiro(txt, divisor) {
            var retInt = 0;
            var valor = parseInt(txt.replace('(', '').replace(')', '').replace(/[.\s]/g, ''));
            if (valor > 0 && divisor > 0) {
                retInt = Math.trunc(valor / divisor);
            }
            return retInt;
        }

        function selecionarTropas(divisor) {
            if (divisor <= 0) return;

            var units = {
                'spear': usalanca, 'sword': usaespada, 'heavy': usapesada,
                'axe': usaviking, 'light': usaleve, 'archer': usaarqueiro, 'marcher': usaarqcavalo
            };

            if (divisor == 1) {
                Object.keys(units).forEach(u => {
                    if (units[u]) {
                        var el = $("a.units-entry-all[data-unit='" + u + "']")[0];
                        if (el) el.click();
                    }
                });
            } else {
                Object.keys(units).forEach(u => {
                    if (units[u]) {
                        var el = $("a.units-entry-all[data-unit='" + u + "']")[0];
                        var input = document.getElementsByName(u)[0];
                        if (el && input) {
                            input.value = retornarInteiro(el.innerText, divisor);
                            input.dispatchEvent(new Event('input', { bubbles: true }));
                            input.dispatchEvent(new Event('change', { bubbles: true }));
                        }
                    }
                });
            }

            var temposelect = $('.duration').last().html();
            if (temposelect) {
                var texto = temposelect.replace(/:/g, '');
                var texto2 = limittemp.replace(/:/g, '');
                if (parseInt(texto) > parseInt(texto2)) {
                    selecionarTropas(divisor + 0.4);
                }
            }
        }

        function logica() {
            var btns = buscarObjeto("a.btn.btn-default.free_send_button:not(.btn-disabled)");
            if (btns !== undefined) {
                var btn = btns[0];
                var totalDisp = btns.length;
                if (totalDisp > 0) {
                    selecionarTropas(totalDisp);
                    setTimeout(function () {
                        btn.click();
                    }, aleatorio(800, 1600));
                }
            }
        }

        function unlock(i) {
            var wood = parseInt($("#wood").text());
            var stone = parseInt($("#stone").text());
            var iron = parseInt($("#iron").text());
            if (wood > recs[i][0] && stone > recs[i][1] && iron > recs[i][2]) {
                $("#scavenge_screen > div > div.options-container > div:nth-child(" + (i + 1) + ") > div.status-specific > div > div.action-container > a").click();
                $("#popup_box_unlock-option-" + (i + 1) + " > div > div > a").click();
            }
        }

        function altAldeia() {
            var btnNext = $('.arrowRight') || $('.groupRight');
            if (btnNext) btnNext.click();
        }

        setInterval(altAldeia, aleatorio(tempo, tempo + 5000));
    }

    // Esperar pelo jogo
    if (document.readyState === 'complete') arrancar();
    else window.addEventListener('load', arrancar);

})();
