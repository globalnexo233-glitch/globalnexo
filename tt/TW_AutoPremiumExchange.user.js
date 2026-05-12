// ==UserScript==
// @name         TW Auto-Premium Exchange
// @namespace    Violentmonkey Scripts
// @version      2.0 (Relentless Trader)
// @description  Vende/Compra recursos automaticamente na Troca Premium (Arbitragem)
// @author       quesalhas
// @match        *://*.tribalwars.com.pt/game.php?*screen=market*mode=exchange*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // ========================================================================
    // CONFIGURAÇÕES DE TRADER IMPLACÁVEL
    // ========================================================================
    const TAXA_MAXIMA_VENDA = 400; // Vender recursos por PPs se a taxa for <= 400 (Dás <400 e ganhas 1 PP)
    const TAXA_MINIMA_COMPRA = 800; // Comprar recursos com PPs se a taxa for >= 800 (Dás 1 PP e ganhas >800)
    const PP_POR_COMPRA = 4;       // Máximo de PPs a gastar por ciclo de compra (gasta 3-4 PPs de cada vez)
    
    const REFRESH_MINUTOS = 5; // Refresh a cada 5 minutos
    const TEMPO_REFRESH_SEGUNDOS = REFRESH_MINUTOS * 60; 

    // Segurança para garantir que estamos na página correta
    if (!window.location.href.includes("mode=exchange")) return;

    let estadoAtual = {
        status: "A ler mercado...",
        timer: "--",
        acao: "Aguardar",
        lucro: "--"
    };

    function atualizarPainel() {
        let painelVisual = document.getElementById('twExchangePanel');
        if (!painelVisual) {
            painelVisual = document.createElement('div');
            painelVisual.id = 'twExchangePanel';
            painelVisual.style.position = 'fixed';
            painelVisual.style.bottom = '180px';
            painelVisual.style.right = '20px';
            painelVisual.style.padding = '12px 18px';
            painelVisual.style.backgroundColor = 'rgba(20, 30, 15, 0.95)';
            painelVisual.style.color = '#fff';
            painelVisual.style.fontSize = '14px';
            painelVisual.style.fontFamily = 'Arial, sans-serif';
            painelVisual.style.border = '2px solid #55ff55';
            painelVisual.style.borderRadius = '8px';
            painelVisual.style.zIndex = '99999';
            painelVisual.style.boxShadow = '0 4px 15px rgba(0,0,0,0.8)';
            painelVisual.style.minWidth = '280px';
            document.body.appendChild(painelVisual);
        }
        
        let m = lerMercadoDOM();

        painelVisual.innerHTML = `
            <div style="font-weight: bold; font-size: 16px; margin-bottom: 8px; color: #55ff55; border-bottom: 1px solid #555; padding-bottom: 5px;">📈 Relentless Trader v2.0</div>
            <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 5px; margin-bottom: 10px; text-align: center; font-size: 11px;">
                <div style="color: #ffaa77;">🪵 Mad<br><b style="font-size: 14px;">${m.wood.rate}</b><br><span style="font-size: 10px; color: #888;">${m.wood.stock}</span></div>
                <div style="color: #ffbb77;">🧱 Arg<br><b style="font-size: 14px;">${m.stone.rate}</b><br><span style="font-size: 10px; color: #888;">${m.stone.stock}</span></div>
                <div style="color: #ccccff;">🪨 Fer<br><b style="font-size: 14px;">${m.iron.rate}</b><br><span style="font-size: 10px; color: #888;">${m.iron.stock}</span></div>
            </div>
            <div style="margin-bottom: 5px;"><strong>Status:</strong> <span style="color: #aaddff;">${estadoAtual.status}</span></div>
            <div style="margin-bottom: 5px;"><strong>Próximo Scan:</strong> <span style="color: #ff7777; font-weight: bold;">${estadoAtual.timer}</span></div>
            <div style="font-size: 10px; color: #777; margin-top: 5px; cursor: pointer; text-decoration: underline;" onclick="window.location.reload()">Forçar Refresh Agora</div>
        `;
    }

    function setStatus(status) {
        estadoAtual.status = status;
        atualizarPainel();
    }

    function setTimerText(texto) {
        estadoAtual.timer = texto;
        atualizarPainel();
    }

    // ========================================================================
    // MOTOR DE MERCADO
    // ========================================================================

    function extrairNumeroTexto(texto) {
        if (!texto) return 0;
        let m = texto.replace(/\./g, '').match(/\d+/);
        return m ? parseInt(m[0]) : 0;
    }

    function lerMercadoDOM() {
        let mercado = {
            wood:  { stock: 0, capacity: 0, rate: 0 },
            stone: { stock: 0, capacity: 0, rate: 0 },
            iron:  { stock: 0, capacity: 0, rate: 0 }
        };

        try {
            // Tentar ler por IDs padrão do TW (mais fiável se existirem)
            ['wood', 'stone', 'iron'].forEach(res => {
                mercado[res].stock = extrairNumeroTexto(document.getElementById(`premium_exchange_stock_${res}`)?.textContent);
                mercado[res].capacity = extrairNumeroTexto(document.getElementById(`premium_exchange_capacity_${res}`)?.textContent);
                mercado[res].rate = extrairNumeroTexto(document.getElementById(`premium_exchange_rate_${res}`)?.textContent);
            });

            // Se falhou, tentar por varredura de tabela
            if (mercado.wood.rate === 0) {
                let tabela = document.getElementById('premium_exchange') || document.querySelector('.premium_exchange_table');
                if (tabela) {
                    let linhas = tabela.querySelectorAll('tr');
                    linhas.forEach(linha => {
                        let txt = linha.textContent;
                        let cells = linha.querySelectorAll('td');
                        if (cells.length >= 4) {
                            if (txt.includes('Stock')) {
                                mercado.wood.stock = extrairNumeroTexto(cells[1].textContent);
                                mercado.stone.stock = extrairNumeroTexto(cells[2].textContent);
                                mercado.iron.stock = extrairNumeroTexto(cells[3].textContent);
                            } else if (txt.includes('Classificar') || txt.includes('Taxa') || txt.includes('rate')) {
                                mercado.wood.rate = extrairNumeroTexto(cells[1].textContent);
                                mercado.stone.rate = extrairNumeroTexto(cells[2].textContent);
                                mercado.iron.rate = extrairNumeroTexto(cells[3].textContent);
                            }
                        }
                    });
                }
            }
        } catch (e) { console.log("[Trader] Erro leitura:", e); }
        return mercado;
    }

    function preencherInput(inputEl, valor) {
        if (!inputEl) return false;
        try {
            console.log(`[Trader] A preencher valor ${valor} no elemento:`, inputEl);
            
            // Simular interação humana completa
            inputEl.focus();
            inputEl.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
            inputEl.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
            inputEl.click();

            // Atribuição direta (igual ao Buscas)
            inputEl.value = valor;
            
            // Disparar eventos para o jogo notar
            inputEl.dispatchEvent(new Event('input', { bubbles: true }));
            inputEl.dispatchEvent(new Event('change', { bubbles: true }));
            
            // Fallback via jQuery se disponível
            if (window.$) {
                window.$(inputEl).val(valor).trigger('change');
            }
            
            return true;
        } catch (e) {
            console.log("[Trader] Falha no preenchimento:", e);
            return false;
        }
    }

    // Atraso inicial para simular ação humana
    setTimeout(iniciarGestor, 2000 + Math.random() * 1500);

    function agendarRefresh(segundosBase) {
        let tempoRestante = segundosBase;
        setInterval(() => {
            tempoRestante--;
            let min = Math.floor(tempoRestante / 60);
            let seg = tempoRestante % 60;
            setTimerText(`${min}m ${seg < 10 ? '0' : ''}${seg}s`);
            if (tempoRestante <= 0) location.reload();
        }, 1000);
    }

    function clicarHumano(elemento, callback) {
        if (!elemento) return;
        elemento.click(); 
        if (callback) callback();
    }

    function iniciarGestor() {
        atualizarPainel();
        let botaoConfirmar = document.querySelector('.btn-premium-exchange-buy');
        if (botaoConfirmar && botaoConfirmar.offsetParent !== null) {
            verificarEConfirmarTransacao(botaoConfirmar);
            return;
        }
        analisarEPreencherMercado();
    }

    function analisarEPreencherMercado() {
        let m = lerMercadoDOM();
        let temAlgo = false;
        ['wood', 'stone', 'iron'].forEach(res => {
            if (m[res].rate > 0 && m[res].rate <= TAXA_MAXIMA_VENDA) temAlgo = true;
            if (m[res].rate >= TAXA_MINIMA_COMPRA && m[res].stock > 0) temAlgo = true;
        });

        if (!temAlgo) {
            setStatus("Mercado desfavorável.");
            agendarRefresh(TEMPO_REFRESH_SEGUNDOS);
            return;
        }

        setStatus("A preparar transação...");
        executarPreenchimento(m);
    }

    function executarPreenchimento(m) {
        let $botao = $('.btn-premium-exchange');
        if (!$botao.length) return agendarRefresh(TEMPO_REFRESH_SEGUNDOS);

        function encontrarInput(tipo, res) {
            let n = `${tipo}_${res}`;
            let id = `premium_exchange_${tipo}_${res}`;
            return document.getElementsByName(n)[0] || document.getElementById(id) || document.querySelector(`.premium-exchange-input[name*="${tipo}"][name*="${res}"]`);
        }

        let algum = false;
        ['wood', 'stone', 'iron'].forEach(res => {
            // Venda
            if (m[res].rate > 0 && m[res].rate <= TAXA_MAXIMA_VENDA) {
                let input = encontrarInput('sell', res);
                if (preencherInput(input, Math.max(100, m[res].rate))) algum = true;
            }
            // Compra
            if (m[res].rate >= TAXA_MINIMA_COMPRA && m[res].stock > 0) {
                let input = encontrarInput('buy', res);
                let qtd = Math.min(m[res].stock, PP_POR_COMPRA * m[res].rate);
                if (preencherInput(input, Math.floor(qtd))) algum = true;
            }
        });

        if (algum) {
            setTimeout(() => {
                setStatus("A calcular...");
                $botao.click();
                setTimeout(iniciarGestor, 2000);
            }, 1000);
        } else {
            agendarRefresh(TEMPO_REFRESH_SEGUNDOS);
        }
    }

    function verificarEConfirmarTransacao(botaoConfirmar) {
        let containerConfirmacao = botaoConfirmar.closest('.popup_box') || document.body;
        
        let totalPPRendidos = extrairPPs(containerConfirmacao, 'Recebes');
        let totalPPCustos = extrairPPs(containerConfirmacao, 'Custos');
        
        // Tentar perceber pelo popup se a taxa global final compensou
        // Esta validação é mais complexa porque podemos ter comprado e vendido ao mesmo tempo.
        // Vamos confiar que a lógica pré-calculada `analisarEPreencherMercado` foi correta,
        // mas vamos cancelar se os PP ganhos forem 0 num cenário puramente de venda.
        
        // Deteção se é puramente venda e rendeu 0
        let inputsSell = document.querySelectorAll('input[name="sell_wood"], input[name="sell_stone"], input[name="sell_iron"]');
        let tentouVender = Array.from(inputsSell).some(el => parseInt(el.value) > 0);
        
        let inputsBuy = document.querySelectorAll('input[name="buy_wood"], input[name="buy_stone"], input[name="buy_iron"]');
        let tentouComprar = Array.from(inputsBuy).some(el => parseInt(el.value) > 0);

        if (tentouVender && !tentouComprar && totalPPRendidos <= 0) {
            setStatus("A oferta rende 0 PP. Cancelado.");
            cancelarOferta();
            return;
        }

        if (tentouComprar && !tentouVender && totalPPCustos <= 0) {
            // Em tese não gasta PP, cancela por segurança (erro do jogo)
            setStatus("Erro na compra. Cancelado.");
            cancelarOferta();
            return;
        }

        setStatus(`A confirmar transação...`);
        setTimeout(() => {
            clicarHumano(botaoConfirmar, () => {
                setTimeout(() => {
                    setStatus("Transação de Arbitragem Concluída!");
                    agendarRefresh(TEMPO_REFRESH_SEGUNDOS);
                }, 2000);
            });
        }, 1000 + Math.random() * 1500);
    }

    function extrairPPs(container, palavraChave) {
        // Função avançada para ler a quantidade de PPs na tela de confirmação
        let textoCompleto = container.textContent || "";
        // Regex procura por "Recebes ... X Pontos Premium" ou "Custos ... X PP"
        let regex = new RegExp(`${palavraChave}[\\s\\S]*?(\\d+)\\s*(?:Pontos? Premium|PP)`, 'i');
        let match = textoCompleto.match(regex);
        if (match && parseInt(match[1]) > 0) return parseInt(match[1]);
        
        // Fallback: Tentar ler o último ícone premium
        let icones = container.querySelectorAll('.icon.premium');
        let val = 0;
        icones.forEach(i => {
            let n = parseInt((i.parentElement.textContent||"").match(/\d+/)?.[0] || 0);
            if (n > val) val = n;
        });
        return val;
    }

    function cancelarOferta() {
        let botaoCancelar = document.querySelector('a.btn-premium-exchange-cancel') || document.querySelector('button.btn-premium-exchange-cancel');
        if (botaoCancelar) {
            setTimeout(() => {
                clicarHumano(botaoCancelar, () => agendarRefresh(TEMPO_REFRESH_SEGUNDOS));
            }, 1000);
        } else {
            agendarRefresh(TEMPO_REFRESH_SEGUNDOS);
        }
    }

})();
