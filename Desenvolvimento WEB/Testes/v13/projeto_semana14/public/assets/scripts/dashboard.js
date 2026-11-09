// API_URL, criarElemento e as funções de usuário (getUsuarioAtual, ehAdm) vêm do script.js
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
let categorias = [];

// Estado da tela: modo (geral | item), tipo do gráfico (pie | bar), filtro e item escolhido
const estado = { modo: "geral", tipo: "pie", categoria: "", produtoId: null };

// Instâncias do Chart.js (para destruir/recriar ao filtrar)
const graficos = {};

const elFiltroCategoria = document.getElementById("filtro-categoria");
const elTipoGrafico = document.getElementById("tipo-grafico");
const elModo = document.getElementById("modo-visualizacao");
const elSeletorItem = document.getElementById("seletor-item");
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

/* =====================================================================
   PROCESSAMENTO DOS DADOS
   ===================================================================== */

// Achata os pedidos em uma lista de itens vendidos (já com id e data do pedido)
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

// Dados de um único produto: opções pedidas, ingredientes removidos e extras adicionados
// (cada linha do pedido conta pela quantidade comprada)
function calcularItem(produto) {
  const linhas = itensVendidos("").filter(i => i.id === produto.id);

  const opcoes = somarPor(linhas.filter(i => i.opcoesProduto), i => i.opcoesProduto, i => i.quantidade);
  const removidos = somarPor(
    linhas.flatMap(i => (i.removidos || []).map(nome => ({ nome, quantidade: i.quantidade }))),
    r => r.nome, r => r.quantidade
  );
  const extras = somarPor(
    linhas.flatMap(i => (i.extras || []).map(e => ({ nome: e.nome, quantidade: i.quantidade }))),
    e => e.nome, e => e.quantidade
  );

  return {
    opcoes,
    removidos,
    extras,
    vendas: Number(produto.vendas) || 0,
    faturamento: linhas.reduce((soma, i) => soma + i.subtotal, 0),
    qtdPedidos: new Set(linhas.map(i => i.pedidoId)).size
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
   CONTROLES (pílulas de categoria, botões de tipo e de modo)
   ===================================================================== */

function criarPill(valor, icone, texto) {
  const botao = criarElemento("button", "pill");
  botao.type = "button";
  botao.dataset.valor = valor;
  botao.setAttribute("aria-pressed", "false");
  botao.append(criarElemento("span", "pill__icone", icone), texto);
  return botao;
}

function montarFiltroCategorias() {
  const pills = [criarPill("", "🍴", "Todas")];
  categorias.forEach(c => pills.push(criarPill(c.nome, c.icone || "•", c.nome)));
  elFiltroCategoria.replaceChildren(...pills);
}

// Reflete o estado atual nos botões (aria-pressed controla o visual)
function marcarControles() {
  elFiltroCategoria.querySelectorAll(".pill").forEach(b =>
    b.setAttribute("aria-pressed", String(b.dataset.valor === estado.categoria)));
  elTipoGrafico.querySelectorAll("button").forEach(b =>
    b.setAttribute("aria-pressed", String(b.dataset.tipo === estado.tipo)));
  elModo.querySelectorAll("button").forEach(b =>
    b.setAttribute("aria-pressed", String(b.dataset.modo === estado.modo)));

  document.getElementById("vista-geral").hidden = estado.modo !== "geral";
  document.getElementById("vista-item").hidden = estado.modo !== "item";
}

/* =====================================================================
   GRÁFICOS (Chart.js)
   ===================================================================== */

function configurarEstiloGlobal() {
  Chart.defaults.color = "#B7A891";
  Chart.defaults.borderColor = "rgba(244, 233, 216, 0.09)";
  Chart.defaults.font.family = "'Work Sans', system-ui, sans-serif";
}

function destruir(id) {
  if (graficos[id]) {
    graficos[id].destroy();
    delete graficos[id];
  }
}

// Destrói o gráfico anterior (se existir) e cria um novo no canvas indicado
function desenhar(id, configuracao) {
  destruir(id);
  graficos[id] = new Chart(document.getElementById(id), configuracao);
}

// Gráfico de ranking (pizza ou barras horizontais, conforme o botão escolhido)
function desenharRanking(id, rotulos, valores, nomeSerie, unidade) {
  const ehBarra = estado.tipo === "bar";
  const total = valores.reduce((a, b) => a + b, 0);

  desenhar(id, {
    type: estado.tipo,
    data: {
      labels: rotulos,
      datasets: [{
        label: nomeSerie,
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
              return ` ${formatoNumero.format(valor)} ${unidade} (${pct}%)`;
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

// Produtos mais vendidos (top N + "Outros")
function desenharGraficoProdutos(ranking) {
  const comVendas = ranking.filter(r => r.vendas > 0);
  const principais = comVendas.slice(0, MAX_FATIAS);
  const outros = comVendas.slice(MAX_FATIAS).reduce((soma, r) => soma + r.vendas, 0);

  const rotulos = principais.map(r => r.nome);
  const valores = principais.map(r => r.vendas);
  if (outros > 0) {
    rotulos.push("Outros");
    valores.push(outros);
  }
  desenharRanking("grafico-produtos", rotulos, valores, "Unidades vendidas", "un.");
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
   RENDERIZAÇÃO — VISÃO GERAL
   ===================================================================== */

function renderizarGeral() {
  const resumo = calcularResumo(estado.categoria);
  atualizarIndicadores(resumo);

  const semVendas = resumo.totalVendas === 0;
  document.getElementById("dash-vazio").hidden = !semVendas;
  document.getElementById("dash-graficos").hidden = semVendas;

  document.getElementById("titulo-grafico-produtos").textContent =
    estado.categoria ? `Produtos mais vendidos — ${estado.categoria}` : "Produtos mais vendidos";

  if (semVendas) {
    ["grafico-produtos", "grafico-categorias", "grafico-dias"].forEach(destruir);
    return;
  }

  desenharGraficoProdutos(resumo.ranking);
  desenharGraficoCategorias(resumo.itens);
  desenharGraficoDias(resumo.itens);
  atualizarRanking(resumo.ranking);
}

/* =====================================================================
   RENDERIZAÇÃO — POR ITEM
   ===================================================================== */

// Mostra o gráfico de um mapa {nome -> quantidade} ou, se vazio, a mensagem explicativa
function desenharListaDoItem(nome, mapa, textoVazio, nomeSerie, unidade) {
  const id = `grafico-item-${nome}`;
  const caixa = document.getElementById(`wrap-item-${nome}`);
  const vazio = document.getElementById(`vazio-item-${nome}`);
  const entradas = [...mapa].sort((a, b) => b[1] - a[1]);

  if (entradas.length === 0) {
    destruir(id);
    caixa.hidden = true;
    vazio.hidden = false;
    vazio.textContent = textoVazio;
    return;
  }

  caixa.hidden = false;
  vazio.hidden = true;
  desenharRanking(id, entradas.map(e => e[0]), entradas.map(e => e[1]), nomeSerie, unidade);
}

function montarSeletorDeItens(lista) {
  const botoes = lista.map(p => {
    const botao = criarElemento("button", "pill pill--item");
    botao.type = "button";
    botao.dataset.id = p.id;
    botao.setAttribute("aria-pressed", String(p.id === estado.produtoId));
    botao.append(p.nome, criarElemento("span", "pill__badge", formatoNumero.format(Number(p.vendas) || 0)));
    botao.title = `${p.nome} — ${Number(p.vendas) || 0} vendido(s)`;
    return botao;
  });
  elSeletorItem.replaceChildren(...botoes);
}

function renderizarItem() {
  const lista = produtos.filter(p => !estado.categoria || p.categoria === estado.categoria);
  const painel = document.getElementById("item-painel");
  const vazio = document.getElementById("item-vazio");

  vazio.hidden = lista.length > 0;
  painel.hidden = lista.length === 0;

  if (lista.length === 0) {
    elSeletorItem.replaceChildren();
    ["opcoes", "removidos", "extras"].forEach(n => destruir(`grafico-item-${n}`));
    return;
  }

  // Mantém o item escolhido se ainda estiver na lista; senão, usa o mais vendido
  let produto = lista.find(p => p.id === estado.produtoId);
  if (!produto) {
    produto = [...lista].sort((a, b) => (Number(b.vendas) || 0) - (Number(a.vendas) || 0))[0];
    estado.produtoId = produto.id;
  }

  montarSeletorDeItens(lista);

  const dados = calcularItem(produto);
  document.getElementById("item-titulo").textContent = produto.nome;
  document.getElementById("item-categoria").textContent = produto.categoria;
  document.getElementById("kpi-item-vendas").textContent = formatoNumero.format(dados.vendas);
  document.getElementById("kpi-item-faturamento").textContent = formatoMoeda.format(dados.faturamento);
  document.getElementById("kpi-item-pedidos").textContent = formatoNumero.format(dados.qtdPedidos);

  const semVendas = dados.vendas === 0 && dados.qtdPedidos === 0;
  document.getElementById("item-sem-vendas").hidden = !semVendas;
  document.getElementById("item-graficos").hidden = semVendas;

  if (semVendas) {
    ["opcoes", "removidos", "extras"].forEach(n => destruir(`grafico-item-${n}`));
    return;
  }

  const temOpcoes = (produto.opcoesProduto || []).length > 0;
  const temRemoviveis = (produto.removiveis || []).length > 0;
  const temExtras = (produto.extras || []).length > 0;

  desenharListaDoItem("opcoes", dados.opcoes,
    temOpcoes ? "Nenhum pedido com opção escolhida ainda." : "Este item não tem opções para escolher.",
    "Pedidos", "un.");
  desenharListaDoItem("removidos", dados.removidos,
    temRemoviveis ? "Nenhum ingrediente foi removido ainda." : "Este item não tem ingredientes removíveis.",
    "Remoções", "vezes");
  desenharListaDoItem("extras", dados.extras,
    temExtras ? "Nenhum extra foi adicionado ainda." : "Este item não tem extras disponíveis.",
    "Adições", "vezes");
}

/* =====================================================================
   RENDERIZAÇÃO — GERAL
   ===================================================================== */

function renderizar() {
  marcarControles();
  if (estado.modo === "geral") renderizarGeral();
  else renderizarItem();
}

async function atualizarDados() {
  const botao = document.getElementById("btn-atualizar");
  botao.disabled = true;
  try {
    await carregarDados();
    mostrarMensagem("");
    renderizar();
  } catch (erro) {
    console.error(erro);
    mostrarMensagem("Não foi possível carregar os dados. Verifique se o JSON Server está rodando.", true);
  } finally {
    botao.disabled = false;
  }
}

function configurarEventos() {
  // Delegação de eventos: um único listener por grupo de botões
  elFiltroCategoria.addEventListener("click", evento => {
    const botao = evento.target.closest(".pill");
    if (!botao) return;
    estado.categoria = botao.dataset.valor;
    renderizar();
  });

  elTipoGrafico.addEventListener("click", evento => {
    const botao = evento.target.closest("button[data-tipo]");
    if (!botao) return;
    estado.tipo = botao.dataset.tipo;
    renderizar();
  });

  elModo.addEventListener("click", evento => {
    const botao = evento.target.closest("button[data-modo]");
    if (!botao) return;
    estado.modo = botao.dataset.modo;
    renderizar();
  });

  elSeletorItem.addEventListener("click", evento => {
    const botao = evento.target.closest(".pill--item");
    if (!botao) return;
    estado.produtoId = Number(botao.dataset.id);
    renderizar();
  });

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
    categorias = await buscarColecao("categorias");
  } catch (erro) {
    console.error(erro);
    categorias = [];
  }
  montarFiltroCategorias();
  await atualizarDados();
}

iniciarDashboard();

})();
