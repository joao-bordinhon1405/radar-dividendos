// =========================================================================
// 1. CONFIGURAÇÃO DA API REAL (BRAPI) + DADOS DE DIVIDENDOS
// =========================================================================
function obterTokenBrapi() {
    // 1. Tenta pegar do arquivo config.js (ambiente local)
    if (typeof CONFIG !== "undefined" && CONFIG.BRAPI_TOKEN && CONFIG.BRAPI_TOKEN !== "SEU_TOKEN_DA_BRAPI_AQUI") {
        return CONFIG.BRAPI_TOKEN;
    }

    // 2. Tenta pegar do localStorage (caso esteja rodando no GitHub Pages sem o config.js)
    let tokenSalvo = localStorage.getItem("BRAPI_TOKEN");
    if (!tokenSalvo) {
        tokenSalvo = prompt("Insira seu Token gratuito da API Brapi (ele ficará salvo apenas no seu navegador):");
        if (tokenSalvo) {
            localStorage.setItem("BRAPI_TOKEN", tokenSalvo.trim());
        }
    }
    return tokenSalvo;
}

const BRAPI_TOKEN = obterTokenBrapi();


const historicoDividendosLocal = {
  MXRF11: { ultimoDividendo: 0.10, frequenciaMensal: true, proximaDataCom: "2026-12-30" },
  HGLG11: { ultimoDividendo: 1.10, frequenciaMensal: true, proximaDataCom: "2026-12-30" },
  XPML11: { ultimoDividendo: 0.92, frequenciaMensal: true, proximaDataCom: "2026-12-18" },
  BBAS3:  { ultimoDividendo: 0.45, frequenciaMensal: false, proximaDataCom: "2026-12-11" },
  TAEE11: { ultimoDividendo: 1.10, frequenciaMensal: false, proximaDataCom: "2026-12-06" },
  ITSA4:  { ultimoDividendo: 0.22, frequenciaMensal: false, proximaDataCom: "2026-12-18" },
  PETR4:  { ultimoDividendo: 1.05, frequenciaMensal: false, proximaDataCom: "2026-12-21" },
  VALE3:  { ultimoDividendo: 2.10, frequenciaMensal: false, proximaDataCom: "2026-12-12" }
};

let simulacaoAtual = null;
let carteira = JSON.parse(localStorage.getItem("minhaCarteiraDividendos")) || [];

// =========================================================================
// 2. FUNÇÕES AUXILIARES (Formatação, Datas e Google Agenda)
// =========================================================================
function formatarMoeda(valor) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function calcularDiasParaDataCom(dataString) {
  if (!dataString) return -1;
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const dataCom = new Date(dataString + "T00:00:00");
  const diferencaTempo = dataCom - hoje;
  return Math.ceil(diferencaTempo / (1000 * 60 * 60 * 24));
}

function gerarLinkGoogleAgenda(ticker, dataComISO, valorDividendo) {
  const dataFormatada = dataComISO.replace(/-/g, "");
  const titulo = encodeURIComponent(`🚨 Data Com: ${ticker} (Radar de Dividendos)`);
  const divTexto = valorDividendo ? ` estimado de ${formatarMoeda(valorDividendo)}/cota` : "";
  const detalhes = encodeURIComponent(
    `Último dia para comprar cotas de ${ticker} e garantir o próximo dividendo${divTexto}.\n\nGerado pelo Radar de Dividendos.`
  );
  return `https://google.com{titulo}&dates=${dataFormatada}/${dataFormatada}&details=${detalhes}`;
}

// =========================================================================
// 3. AUTOCOMPLETE DE TODOS OS ATIVOS DA B3
// =========================================================================
async function carregarListaAtivosB3() {
  const CACHE_KEY = "listaTickersB3";
  const CACHE_TIME_KEY = "listaTickersB3Timestamp";
  const SETE_DIAS_MS = 7 * 24 * 60 * 60 * 1000;

  let tickers = JSON.parse(localStorage.getItem(CACHE_KEY));
  const ultimoUpdate = localStorage.getItem(CACHE_TIME_KEY);

  if (!tickers || !ultimoUpdate || (Date.now() - Number(ultimoUpdate) > SETE_DIAS_MS)) {
    try {
      const resp = await fetch("https://brapi.dev/api/available", {
        method: "GET",
        headers: { "Authorization": `Bearer ${BRAPI_TOKEN}` }
      });
      const dados = await resp.json();
      tickers = dados.stocks || Object.keys(historicoDividendosLocal);
      localStorage.setItem(CACHE_KEY, JSON.stringify(tickers));
      localStorage.setItem(CACHE_TIME_KEY, Date.now().toString());
    } catch (erro) {
      console.error("Erro ao carregar lista de ativos da Brapi:", erro);
      tickers = Object.keys(historicoDividendosLocal);
    }
  }

  const datalist = document.getElementById("listaAtivosB3");
  if (datalist) {
    datalist.innerHTML = tickers.map(t => `<option value="${t}">`).join("");
  }
}

// =========================================================================
// 4. BUSCA NA API REAL DA BRAPI
// =========================================================================
async function buscarDadosAtivoNaAPI(ticker) {
  const url = "https://brapi.dev/api/quote/" + ticker;

  const resposta = await fetch(url, {
    method: "GET",
    headers: { "Authorization": `Bearer ${BRAPI_TOKEN}` }
  });

  if (!resposta.ok) {
    throw new Error(`Erro ${resposta.status} na API.`);
  }

  const dados = await resposta.json();

  if (!dados.results || dados.results.length === 0) {
    throw new Error("Ticker não encontrado na B3.");
  }

  const resultado = dados.results[0];
  const infoDiv = historicoDividendosLocal[ticker] || {
    ultimoDividendo: 0,
    frequenciaMensal: ticker.endsWith("11"),
    proximaDataCom: ""
  };

  return {
    preco: resultado.regularMarketPrice,
    ultimoDividendo: infoDiv.ultimoDividendo,
    frequenciaMensal: infoDiv.frequenciaMensal,
    proximaDataCom: infoDiv.proximaDataCom
  };
}

// =========================================================================
// 5. USER STORY 3: CALCULADORA DE METAS
// =========================================================================
const formCalculadora = document.getElementById("form-calculadora");

formCalculadora.addEventListener("submit", async function (evento) {
  evento.preventDefault();

  const tickerDigitado = document.getElementById("ticker").value.trim().toUpperCase();
  const metaMensal = parseFloat(document.getElementById("metaMensal").value);
  const botaoSubmit = formCalculadora.querySelector("button[type='submit']");

  const textoOriginal = botaoSubmit.innerHTML;
  botaoSubmit.disabled = true;
  botaoSubmit.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>Buscando na B3...`;

  try {
    const ativo = await buscarDadosAtivoNaAPI(tickerDigitado);

    if (ativo.ultimoDividendo === 0) {
      const valorDigitado = prompt(
        "O ativo " + tickerDigitado + " foi encontrado (Cotação: " + formatarMoeda(ativo.preco) + "), mas não está na lista automática.\n\nDigite o último dividendo por cota (ex: 0.08):"
      );

      if (!valorDigitado) return;
      const dividendoConvertido = parseFloat(valorDigitado.replace(",", "."));
      if (isNaN(dividendoConvertido) || dividendoConvertido <= 0) {
        alert("Valor de dividendo inválido.");
        return;
      }

      ativo.ultimoDividendo = dividendoConvertido;
      ativo.frequenciaMensal = confirm(
        "O ativo " + tickerDigitado + " paga dividendos TODOS OS MESES?\n\nOK = Sim (FIIs)\nCancelar = Não (Ações)"
      );
    }

    const dividendoMensalEstimado = ativo.frequenciaMensal
      ? ativo.ultimoDividendo
      : (ativo.ultimoDividendo * 4) / 12;

    const cotasNecessarias = Math.ceil(metaMensal / dividendoMensalEstimado);
    const investimentoTotal = cotasNecessarias * ativo.preco;

    document.getElementById("res-cotas").textContent = `${cotasNecessarias.toLocaleString("pt-BR")} cotas`;
    document.getElementById("res-ultimo-div").textContent = `Último div: ${formatarMoeda(ativo.ultimoDividendo)}/cota`;
    document.getElementById("res-investimento").textContent = formatarMoeda(investimentoTotal);
    document.getElementById("res-cotacao").textContent = `Cotação atual: ${formatarMoeda(ativo.preco)}`;

    simulacaoAtual = {
      ticker: tickerDigitado,
      cotas: cotasNecessarias,
      ultimoDividendo: ativo.ultimoDividendo,
      mediaMensal: cotasNecessarias * dividendoMensalEstimado,
      previsaoAnual: cotasNecessarias * dividendoMensalEstimado * 12,
      proximaDataCom: ativo.proximaDataCom
    };

  } catch (erro) {
    alert(`Não foi possível consultar "${tickerDigitado}". Verifique o código e tente novamente.`);
    console.error(erro);
  } finally {
    botaoSubmit.disabled = false;
    botaoSubmit.innerHTML = textoOriginal;
  }
});

// =========================================================================
// 6. USER STORY 2: CARTEIRA E PREVISÃO FUTURA
// =========================================================================
document.getElementById("btn-salvar-carteira").addEventListener("click", function () {
  if (!simulacaoAtual) {
    alert("Primeiro faça uma simulação na calculadora antes de salvar!");
    return;
  }

  const indexExistente = carteira.findIndex(item => item.ticker === simulacaoAtual.ticker);
  if (indexExistente >= 0) {
    carteira[indexExistente] = simulacaoAtual;
  } else {
    carteira.push(simulacaoAtual);
  }

  salvarEAtualizarTela();
});

function removerAtivo(index) {
  carteira.splice(index, 1);
  salvarEAtualizarTela();
}

function salvarEAtualizarTela() {
  localStorage.setItem("minhaCarteiraDividendos", JSON.stringify(carteira));
  renderizarTabela();
  verificarAlertasDataCom();
}

function renderizarTabela() {
  const tbody = document.getElementById("tabela-carteira");
  tbody.innerHTML = "";

  let somaAnualTotal = 0;

  if (carteira.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-4">Nenhum ativo salvo na sua carteira ainda. Simule acima e clique em "Salvar na Carteira".</td></tr>`;
    document.getElementById("total-anual-previsto").textContent = `Total Previsto: R$ 0,00/ano`;
    return;
  }

  carteira.forEach((item, index) => {
    somaAnualTotal += item.previsaoAnual;
    const diasRestantes = calcularDiasParaDataCom(item.proximaDataCom);

    let badgeDataCom = `<span class="badge bg-secondary">A definir</span>`;
    let btnAgendaLinha = "";

    if (item.proximaDataCom) {
      const dataBR = item.proximaDataCom.split("-").reverse().join("/");
      badgeDataCom = (diasRestantes >= 0 && diasRestantes <= 7)
        ? `<span class="badge bg-warning text-dark">Em ${diasRestantes} dia(s)! (${dataBR})</span>`
        : `<span class="badge bg-secondary">${dataBR}</span>`;

      btnAgendaLinha = `
        <a href="${gerarLinkGoogleAgenda(item.ticker, item.proximaDataCom, item.ultimoDividendo)}" 
           target="_blank" 
           class="btn btn-sm btn-outline-success me-1" 
           title="Adicionar Data Com ao Google Agenda">
          📅
        </a>`;
    }

            const linha = `
      <tr>
        <td class="fw-bold">${item.ticker}</td>
        <td>${item.cotas.toLocaleString("pt-BR")}</td>
        <td class="text-success fw-semibold">${formatarMoeda(item.mediaMensal)}</td>
        <td>${formatarMoeda(item.previsaoAnual)}</td>
        <td>${badgeDataCom}</td>
        <td class="text-end">
          ${btnAgendaLinha}
          <button type="button" class="btn btn-sm btn-outline-danger" onclick="removerAtivo(${index})" title="Remover">
            🗑️
          </button>
        </td>
      </tr>
    `;
    tbody.innerHTML += linha;
  });

  document.getElementById("total-anual-previsto").textContent = `Total Previsto: ${formatarMoeda(somaAnualTotal)}/ano`;
}

// =========================================================================
// 7. USER STORY 1: RADAR DE DATA COM + BOTÃO GOOGLE AGENDA
// =========================================================================
function verificarAlertasDataCom() {
  const bannerAlerta = document.querySelector(".alert-warning");
  if (!bannerAlerta) return;

  const ativoProximo = carteira.find(item => {
    const dias = calcularDiasParaDataCom(item.proximaDataCom);
    return dias >= 0 && dias <= 7;
  });

  if (ativoProximo) {
    const dias = calcularDiasParaDataCom(ativoProximo.proximaDataCom);
    const textoPrazo = dias === 0 ? "HOJE" : `em ${dias} dia(s)`;
    const linkAgenda = gerarLinkGoogleAgenda(
      ativoProximo.ticker,
      ativoProximo.proximaDataCom,
      ativoProximo.ultimoDividendo
    );

    bannerAlerta.classList.remove("d-none");
    bannerAlerta.classList.add("d-flex", "justify-content-between");
    bannerAlerta.innerHTML = `
      <div class="d-flex align-items-center">
        <span class="fs-4 me-3">🔔</span>
        <div>
          <strong>Atenção à Data Com!</strong> <strong>${ativoProximo.ticker}</strong> tem data limite <strong>${textoPrazo}</strong> (${ativoProximo.proximaDataCom.split("-").reverse().join("/")}) para garantir o próximo dividendo!
        </div>
      </div>
      <div class="d-flex align-items-center gap-2">
        <a href="${linkAgenda}" target="_blank" class="btn btn-sm btn-dark fw-semibold">
          📅 Adicionar ao Google Agenda
        </a>
        <button type="button" class="btn-close position-static" data-bs-dismiss="alert" aria-label="Fechar"></button>
      </div>
    `;
  } else {
    bannerAlerta.classList.add("d-none");
    bannerAlerta.classList.remove("d-flex");
  }
}

// =========================================================================
// 8. INICIALIZAÇÃO DO SISTEMA
// =========================================================================
carregarListaAtivosB3();
renderizarTabela();
verificarAlertasDataCom();

