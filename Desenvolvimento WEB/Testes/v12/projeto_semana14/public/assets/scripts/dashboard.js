// API_URL, COLECAO, criarElemento e as funções de usuário (getUsuarioAtual, ehAdm) vêm do script.js
// Chart.js vem do CDN (variável global "Chart")

// Tudo dentro de uma IIFE: evita conflito com nomes globais do script.js (produtos, renderizar, etc.)
(() => {

const CORES = ["#E4572E", "#F0A93A", "#FF7A4D", "#B7A891", "#8C5A3C", "#D98E04", "#C1440E", "#F4E9D8", "#6E4B3A"];
const MAX_FATIAS = 8; // produtos exibidos individualmente; o restante vira "Outros"

const formatoMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const formatoNumero = new Intl.NumberFormat("pt-BR");

// Dados vindos do JSON Server
let produtos = [];
let pedidos = [];

// Instâncias do Chart.js (para destruir/recriar ao filtrar)
const graficos = {};

const elFiltroCategoria = document.getElementById("filtro-categoria");
const elTipoGrafico = document.getElementById("tipo-grafico");
const elMensagem = document.getElementById("dash-mensagem");

function mostrarMensagem(texto, erro = false) {
  elMensagem.textContent = texto;
  elMensagem.classList.toggle("form-mensagem--erro", erro);
}

/* =====================================================================
   DADOS (JSON Server)
   ===================================================================== */

async function buscarColecao(colecao) {
  const resposta = await fetch(`${API_URL}/${colecao}`);
  if (!resposta.ok) throw new Error(`Erro ${resposta.status} ao buscar ${colecao}`);
  return resposta.json();
}

async function carregarDados() {
  [produtos, pedidos] = await Promise.all([buscarColecao("produtos"), buscarColecao("pedidos")]);
}

async function carregarCategorias() {
  const categorias = await buscarColecao("categorias");
  categorias.forEach(c => {
    const opcao = document.createElement("option");
    opcao.value = c.nome;
    opcao.textContent = c.nome;
    elFiltroCategoria.appendChild(opcao);
  });
}

/* =====================================================================
   PROCESSAMENTO DOS DADOS
   ===================================================================== */

// Achata os pedidos em uma lista de itens vendidos (já com a data do pedido)
function itensVendidos(categoria) {
  return pedidos
    .flatMap(pedido => (pedido.itens || []).map(item => ({ ...item, pedidoId: pedido.id, data: pedido.data })))
    .filter(item => !categoria || item.categoria === categoria);
}

// Soma valores agrupando por uma chave: somarPor(lista, i => i.categoria, i => i.subtotal)
function somarPor(lista, chave, valor) {
  const mapa = new Map();
  lista.forEach(item => mapa.set(chave(item), (mapa.get(chave(item)) || 0) + valor(item)));
  return mapa;
}

// Data local no formato AAAA-MM-DD (ordenável)
function chaveDia(iso) {
  const d = new Date(iso);
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;
}

function rotuloDia(chave) {
  const [ano, mes, dia] = chave.split("-");
  return `${dia}/${mes}/${ano}`;
}

function calcularResumo(categoria) {
  const itens = itensVendidos(categoria);
  const produtosFiltrados = produtos.filter(p => !categoria || p.categoria === categoria);

  const totalVendas = produtosFiltrados.reduce((soma, p) => soma + (Number(p.vendas) || 0), 0);
  const faturamento = itens.reduce((soma, i) => soma + i.subtotal, 0);
  const qtdPedidos = new Set(itens.map(i => i.pedidoId)).size;

  const faturamentoPorProduto = somarPor(itens, i => i.id, i => i.subtotal);

  const ranking = produtosFiltrados
    .map(p => ({
      id: p.id,
      nome: p.nome,
      categoria: p.categoria,
      vendas: Number(p.vendas) || 0,
      faturamento: faturamentoPorProduto.get(p.id) || 0
    }))
    .sort((a, b) => b.vendas - a.vendas || b.faturamento - a.faturamento);

  return {
    itens,
    ranking,
    totalVendas,
    faturamento,
    qtdPedidos,
    ticketMedio: qtdPedidos > 0 ? faturamento / qtdPedidos : 0
  };
}

/* =====================================================================
   INDICADORES E TABELA
   ===================================================================== */

function atualizarIndicadores(resumo) {
  document.getElementById("kpi-vendas").textContent = formatoNumero.format(resumo.totalVendas);
  document.getElementById("kpi-faturamento").textContent = formatoMoeda.format(resumo.faturamento);
  document.getElementById("kpi-pedidos").textContent = formatoNumero.format(resumo.qtdPedidos);
  document.getElementById("kpi-ticket").textContent = formatoMoeda.format(resumo.ticketMedio);
}

function atualizarRanking(ranking) {
  const corpo = document.getElementById("dash-ranking");
  const linhas = ranking.filter(r => r.vendas > 0).map((r, indice) => {
    const tr = document.createElement("tr");
    tr.append(
      criarElemento("td", "", String(indice + 1)),
      criarElemento("td", "", r.nome),
      criarElemento("td", "", r.categoria),
      criarElemento("td", "num", formatoNumero.format(r.vendas)),
      criarElemento("td", "num", formatoMoeda.format(r.faturamento))
    );
    return tr;
  });
  corpo.replaceChildren(...linhas);
}

/* =====================================================================
   GRÁFICOS (Chart.js)
   ===================================================================== */

function configurarEstiloGlobal() {
  Chart.defaults.color = "#B7A891";
  Chart.defaults.borderColor = "rgba(244, 233, 216, 0.09)";
  Chart.defaults.font.family = "'Work Sans', system-ui, sans-serif";
}

// Destrói o gráfico anterior (se existir) e cria um novo no canvas indicado
function desenhar(id, configuracao) {
  if (graficos[id]) graficos[id].destroy();
  graficos[id] = new Chart(document.getElementById(id), configuracao);
}

// Gráfico de produtos mais vendidos: pizza, rosca ou barras (escolhido pelo usuário)
function desenharGraficoProdutos(ranking) {
  const tipo = elTipoGrafico.value;
  const comVendas = ranking.filter(r => r.vendas > 0);

  const principais = comVendas.slice(0, MAX_FATIAS);
  const outros = comVendas.slice(MAX_FATIAS).reduce((soma, r) => soma + r.vendas, 0);
  const rotulos = principais.map(r => r.nome);
  const valores = principais.map(r => r.vendas);
  if (outros > 0) {
    rotulos.push("Outros");
    valores.push(outros);
  }

  const total = valores.reduce((a, b) => a + b, 0);
  const ehBarra = tipo === "bar";

  desenhar("grafico-produtos", {
    type: tipo,
    data: {
      labels: rotulos,
      datasets: [{
        label: "Unidades vendidas",
        data: valores,
        backgroundColor: rotulos.map((_, i) => CORES[i % CORES.length]),
        borderColor: "#221B16",
        borderWidth: ehBarra ? 0 : 2,
        borderRadius: ehBarra ? 6 : 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: ehBarra ? "y" : "x",
      plugins: {
        legend: { display: !ehBarra, position: "right" },
        tooltip: {
          callbacks: {
            label: contexto => {
              const valor = ehBarra ? contexto.parsed.x : contexto.parsed;
              const pct = total > 0 ? ((valor / total) * 100).toFixed(1).replace(".", ",") : "0";
              return ` ${formatoNumero.format(valor)} un. (${pct}%)`;
            }
          }
        }
      },
      scales: ehBarra ? {
        x: { beginAtZero: true, ticks: { precision: 0 } },
        y: { grid: { display: false } }
      } : {}
    }
  });
}

// Faturamento por categoria (barras)
function desenharGraficoCategorias(itens) {
  const porCategoria = somarPor(itens, i => i.categoria, i => i.subtotal);
  const rotulos = [...porCategoria.keys()];

  desenhar("grafico-categorias", {
    type: "bar",
    data: {
      labels: rotulos,
      datasets: [{
        label: "Faturamento (R$)",
        data: rotulos.map(r => Number(porCategoria.get(r).toFixed(2))),
        backgroundColor: rotulos.map((_, i) => CORES[i % CORES.length]),
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: c => ` ${formatoMoeda.format(c.parsed.y)}` } }
      },
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true, ticks: { callback: v => formatoMoeda.format(v) } }
      }
    }
  });
}

// Faturamento por dia (linha)
function desenharGraficoDias(itens) {
  const porDia = somarPor(itens, i => chaveDia(i.data), i => i.subtotal);
  const dias = [...porDia.keys()].sort();

  desenhar("grafico-dias", {
    type: "line",
    data: {
      labels: dias.map(rotuloDia),
      datasets: [{
        label: "Faturamento (R$)",
        data: dias.map(d => Number(porDia.get(d).toFixed(2))),
        borderColor: "#E4572E",
        backgroundColor: "rgba(228, 87, 46, 0.2)",
        pointBackgroundColor: "#F0A93A",
        pointRadius: 5,
        fill: true,
        tension: 0.3
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: c => ` ${formatoMoeda.format(c.parsed.y)}` } }
      },
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true, ticks: { callback: v => formatoMoeda.format(v) } }
      }
    }
  });
}

/* =====================================================================
   RENDERIZAÇÃO
   ===================================================================== */

function renderizar() {
  const categoria = elFiltroCategoria.value;
  const resumo = calcularResumo(categoria);

  atualizarIndicadores(resumo);

  const semVendas = resumo.totalVendas === 0;
  document.getElementById("dash-vazio").hidden = !semVendas;
  document.getElementById("dash-graficos").hidden = semVendas;

  document.getElementById("titulo-grafico-produtos").textContent =
    categoria ? `Produtos mais vendidos — ${categoria}` : "Produtos mais vendidos";

  if (semVendas) {
    Object.values(graficos).forEach(g => g.destroy());
    Object.keys(graficos).forEach(k => delete graficos[k]);
    return;
  }

  desenharGraficoProdutos(resumo.ranking);
  desenharGraficoCategorias(resumo.itens);
  desenharGraficoDias(resumo.itens);
  atualizarRanking(resumo.ranking);
}

async function atualizarDados() {
  const botao = document.getElementById("btn-atualizar");
  botao.disabled = true;
  try {
    await carregarDados();
    mostrarMensagem("");
    renderizar();
    document.getElementById("dash-atualizado").textContent =
      `Atualizado às ${new Date().toLocaleTimeString("pt-BR")}`;
  } catch (erro) {
    console.error(erro);
    mostrarMensagem("Não foi possível carregar os dados. Verifique se o JSON Server está rodando.", true);
  } finally {
    botao.disabled = false;
  }
}

function configurarEventos() {
  elFiltroCategoria.addEventListener("change", renderizar);
  elTipoGrafico.addEventListener("change", renderizar);
  document.getElementById("btn-atualizar").addEventListener("click", atualizarDados);

  // Ao voltar para a aba (ex.: depois de finalizar um pedido em outra aba), busca os dados novamente
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) atualizarDados();
  });
}

/* =====================================================================
   INÍCIO — apenas o ADM pode ver o dashboard
   ===================================================================== */

async function iniciarDashboard() {
  const status = document.getElementById("acesso-status");
  const usuario = await getUsuarioAtual();

  if (!ehAdm(usuario)) {
    status.className = "mensagem-erro";
    status.setAttribute("role", "alert");
    status.replaceChildren(
      criarElemento("h2", "", "Acesso restrito"),
      criarElemento("p", "", "Apenas o administrador pode ver o dashboard de vendas.")
    );
    return;
  }

  if (typeof Chart === "undefined") {
    status.className = "mensagem-erro";
    status.replaceChildren(
      criarElemento("h2", "", "Gráficos indisponíveis"),
      criarElemento("p", "", "Não foi possível carregar a biblioteca Chart.js. Verifique sua conexão com a internet.")
    );
    return;
  }

  status.hidden = true;
  document.getElementById("dashboard").hidden = false;

  configurarEstiloGlobal();
  configurarEventos();

  try {
    await carregarCategorias();
  } catch (erro) {
    console.error(erro);
  }
  await atualizarDados();
}

iniciarDashboard();

})();
