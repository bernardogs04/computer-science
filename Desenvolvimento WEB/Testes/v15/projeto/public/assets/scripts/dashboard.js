// Dashboard de vendas (só para o ADM). Usa a biblioteca Chart.js para os gráficos.

const CORES = ["#E4572E", "#F0A93A", "#FF7A4D", "#B7A891", "#8C5A3C", "#D98E04", "#C1440E", "#F4E9D8", "#6E4B3A"];

// ---------- Variáveis ----------
let produtos = [];
let pedidos = [];
let categorias = [];

// O que o usuário escolheu na tela
let modo = "geral";      // "geral" ou "item"
let tipo = "pie";        // "pie" (pizza) ou "bar" (barras)
let categoria = "";      // "" = todas as categorias
let produtoId = null;    // produto escolhido no modo "item"

// ---------- Início ----------
async function iniciar() {
  if (!ehAdmin()) {
    mostrarAcessoRestrito("Apenas o administrador pode ver o dashboard de vendas.");
    return;
  }

  document.getElementById("acesso-status").hidden = true;
  document.getElementById("dashboard").hidden = false;

  // Cores dos gráficos combinando com o tema escuro
  Chart.defaults.color = "#B7A891";
  Chart.defaults.borderColor = "rgba(244, 233, 216, 0.09)";

  try {
    produtos = await buscarJSON(`${API_URL}/produtos`);
    pedidos = await buscarJSON(`${API_URL}/pedidos`);
    categorias = await buscarJSON(`${API_URL}/categorias`);
  } catch (erro) {
    console.error(erro);
    const mensagem = document.getElementById("dash-mensagem");
    mensagem.textContent = "Não foi possível carregar os dados. Verifique se o JSON Server está rodando.";
    mensagem.classList.add("form-mensagem--erro");
    return;
  }

  atualizarTela();
}

// ---------- Botões ----------
function escolherModo(novoModo) {
  modo = novoModo;
  atualizarTela();
}

function escolherTipo(novoTipo) {
  tipo = novoTipo;
  atualizarTela();
}

function escolherCategoria(novaCategoria) {
  categoria = novaCategoria;
  atualizarTela();
}

function escolherProduto(id) {
  produtoId = id;
  atualizarTela();
}

// Deixa "apertado" só o botão do valor atual (o CSS usa aria-pressed)
function marcarBotoes(idDoGrupo, atributo, valorAtual) {
  document.querySelectorAll(`#${idDoGrupo} button`).forEach(botao => {
    botao.setAttribute("aria-pressed", botao.dataset[atributo] === valorAtual);
  });
}

function criarBotaoCategoria(valor, icone, texto) {
  return `
    <button type="button" class="pill" aria-pressed="${valor === categoria}" onclick="escolherCategoria('${valor}')">
      <span class="pill__icone">${icone}</span>${texto}
    </button>`;
}

// ---------- Tela ----------
function atualizarTela() {
  let botoesCategoria = criarBotaoCategoria("", "🍴", "Todas");
  categorias.forEach(c => {
    botoesCategoria += criarBotaoCategoria(c.nome, c.icone, c.nome);
  });
  document.getElementById("filtro-categoria").innerHTML = botoesCategoria;

  marcarBotoes("tipo-grafico", "tipo", tipo);
  marcarBotoes("modo-visualizacao", "modo", modo);

  document.getElementById("vista-geral").hidden = modo !== "geral";
  document.getElementById("vista-item").hidden = modo !== "item";

  if (modo === "geral") {
    mostrarGeral();
  } else {
    mostrarItem();
  }
}

// ---------- Funções de cálculo ----------

// Soma "valor" de cada elemento da lista, agrupando pelo "nome".
// Ex.: somar({}, "Picanha", 2) e depois somar({}, "Picanha", 1) -> { Picanha: 3 }
function somar(totais, nome, valor) {
  totais[nome] = Number(((totais[nome] || 0) + valor).toFixed(2));
}

// Lista de todos os itens vendidos (de todos os pedidos), só da categoria escolhida
function itensVendidos() {
  const itens = [];
  pedidos.forEach(pedido => {
    pedido.itens.forEach(item => {
      if (categoria === "" || item.categoria === categoria) {
        item.pedidoId = pedido.id;
        item.data = pedido.data;
        itens.push(item);
      }
    });
  });
  return itens;
}

// Só os produtos da categoria escolhida
function produtosDaCategoria() {
  return produtos.filter(produto => categoria === "" || produto.categoria === categoria);
}

// ---------- Gráfico ----------
// "totais" é um objeto como { Picanha: 3, Burger: 2 }: o nome vira o rótulo e o número vira o valor
function desenharGrafico(idDoCanvas, tipoDoGrafico, totais, nomeDaSerie) {
  // Apaga o gráfico antigo (se existir) antes de desenhar outro no mesmo canvas
  const graficoAntigo = Chart.getChart(idDoCanvas);
  if (graficoAntigo) graficoAntigo.destroy();

  const ehLinha = tipoDoGrafico === "line";

  new Chart(document.getElementById(idDoCanvas), {
    type: tipoDoGrafico,
    data: {
      labels: Object.keys(totais),
      datasets: [{
        label: nomeDaSerie,
        data: Object.values(totais),
        backgroundColor: ehLinha ? "rgba(228, 87, 46, 0.2)" : CORES,
        borderColor: ehLinha ? "#E4572E" : "#221B16",
        fill: true
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: tipoDoGrafico === "bar" ? "y" : "x", // barras na horizontal
      plugins: {
        legend: { display: tipoDoGrafico === "pie" }
      }
    }
  });
}

// ---------- Visão geral ----------
function mostrarGeral() {
  const itens = itensVendidos();
  const produtosFiltrados = produtosDaCategoria();

  // Indicadores
  let totalVendas = 0;
  produtosFiltrados.forEach(produto => {
    totalVendas += produto.vendas || 0;
  });

  let faturamento = 0;
  const idsDosPedidos = [];
  itens.forEach(item => {
    faturamento += item.subtotal;
    if (!idsDosPedidos.includes(item.pedidoId)) {
      idsDosPedidos.push(item.pedidoId);
    }
  });
  const qtdPedidos = idsDosPedidos.length;
  const ticketMedio = qtdPedidos > 0 ? faturamento / qtdPedidos : 0;

  document.getElementById("kpi-vendas").textContent = totalVendas;
  document.getElementById("kpi-faturamento").textContent = formatarPreco(faturamento);
  document.getElementById("kpi-pedidos").textContent = qtdPedidos;
  document.getElementById("kpi-ticket").textContent = formatarPreco(ticketMedio);

  // Sem vendas: mostra só o aviso
  const semVendas = totalVendas === 0;
  document.getElementById("dash-vazio").hidden = !semVendas;
  document.getElementById("dash-graficos").hidden = semVendas;
  if (semVendas) return;

  // Ranking: produtos com vendas, do mais vendido para o menos vendido
  const faturamentoPorProduto = {};
  itens.forEach(item => somar(faturamentoPorProduto, item.id, item.subtotal));

  const ranking = produtosFiltrados
    .filter(produto => produto.vendas > 0)
    .sort((a, b) => b.vendas - a.vendas);

  // Gráfico 1: produtos mais vendidos
  const vendasPorProduto = {};
  ranking.forEach(produto => {
    vendasPorProduto[produto.nome] = produto.vendas;
  });
  document.getElementById("titulo-grafico-produtos").textContent =
    categoria === "" ? "Produtos mais vendidos" : `Produtos mais vendidos — ${categoria}`;
  desenharGrafico("grafico-produtos", tipo, vendasPorProduto, "Unidades vendidas");

  // Gráfico 2: faturamento por categoria
  const faturamentoPorCategoria = {};
  itens.forEach(item => somar(faturamentoPorCategoria, item.categoria, item.subtotal));
  desenharGrafico("grafico-categorias", "bar", faturamentoPorCategoria, "Faturamento (R$)");

  // Gráfico 3: faturamento por dia
  const faturamentoPorDia = {};
  itens.forEach(item => {
    const dia = new Date(item.data).toLocaleDateString("pt-BR");
    somar(faturamentoPorDia, dia, item.subtotal);
  });
  desenharGrafico("grafico-dias", "line", faturamentoPorDia, "Faturamento (R$)");

  // Tabela do ranking
  let linhas = "";
  ranking.forEach((produto, posicao) => {
    linhas += `
      <tr>
        <td>${posicao + 1}</td>
        <td>${produto.nome}</td>
        <td>${produto.categoria}</td>
        <td class="num">${produto.vendas}</td>
        <td class="num">${formatarPreco(faturamentoPorProduto[produto.id] || 0)}</td>
      </tr>`;
  });
  document.getElementById("dash-ranking").innerHTML = linhas;
}

// ---------- Por item ----------

// Desenha um gráfico do item. Se não tiver dados, esconde o card inteiro.
function mostrarGraficoDoItem(nome, totais, nomeDaSerie) {
  const temDados = Object.keys(totais).length > 0;
  document.getElementById("card-item-" + nome).hidden = !temDados;
  if (temDados) {
    desenharGrafico("grafico-item-" + nome, tipo, totais, nomeDaSerie);
  }
}

function mostrarItem() {
  const lista = produtosDaCategoria();
  const temProdutos = lista.length > 0;

  document.getElementById("item-vazio").hidden = temProdutos;
  document.getElementById("item-painel").hidden = !temProdutos;
  if (!temProdutos) {
    document.getElementById("seletor-item").innerHTML = "";
    return;
  }

  // Se o produto escolhido não está na lista (ex.: mudou a categoria), usa o primeiro
  let produto = lista.find(p => p.id === produtoId);
  if (!produto) {
    produto = lista[0];
    produtoId = produto.id;
  }

  // Botões para escolher o produto
  document.getElementById("seletor-item").innerHTML = lista.map(p => `
    <button type="button" class="pill pill--item" aria-pressed="${p.id === produtoId}" onclick="escolherProduto(${p.id})">
      ${p.nome}<span class="pill__badge">${p.vendas || 0}</span>
    </button>`).join("");

  // Linhas de pedido que têm este produto
  const linhas = itensVendidos().filter(item => item.id === produto.id);

  // Conta quantas vezes cada opção, remoção e extra foi pedido
  const opcoes = {};
  const removidos = {};
  const extras = {};
  let faturamento = 0;
  const idsDosPedidos = [];

  linhas.forEach(linha => {
    faturamento += linha.subtotal;
    if (!idsDosPedidos.includes(linha.pedidoId)) {
      idsDosPedidos.push(linha.pedidoId);
    }
    if (linha.opcoesProduto) {
      somar(opcoes, linha.opcoesProduto, linha.quantidade);
    }
    linha.removidos.forEach(nome => somar(removidos, nome, linha.quantidade));
    linha.extras.forEach(extra => somar(extras, extra.nome, linha.quantidade));
  });

  document.getElementById("item-titulo").textContent = produto.nome;
  document.getElementById("item-categoria").textContent = produto.categoria;
  document.getElementById("kpi-item-vendas").textContent = produto.vendas || 0;
  document.getElementById("kpi-item-faturamento").textContent = formatarPreco(faturamento);
  document.getElementById("kpi-item-pedidos").textContent = idsDosPedidos.length;
  document.getElementById("item-sem-vendas").hidden = linhas.length > 0 || produto.vendas > 0;

  mostrarGraficoDoItem("opcoes", opcoes, "Pedidos");
  mostrarGraficoDoItem("removidos", removidos, "Remoções");
  mostrarGraficoDoItem("extras", extras, "Adições");
}

iniciar();
