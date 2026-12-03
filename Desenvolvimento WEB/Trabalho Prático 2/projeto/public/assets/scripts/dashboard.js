// dashboard de vendas, só o admin entra aqui
// os gráficos são feitos com a biblioteca Chart.js (carregada no dashboard.html)

// cores usadas nos gráficos
const CORES = ["#E4572E", "#F0A93A", "#FF7A4D", "#B7A891", "#8C5A3C", "#D98E04", "#C1440E", "#F4E9D8", "#6E4B3A"];

// essa função roda quando a página abre: confere se é admin, busca os dados e monta tudo
async function iniciar() {
  if (!ehAdmin()) {
    mostrarAcessoRestrito("Apenas o administrador pode ver o dashboard de vendas.");
    return;
  }

  // esconde o aviso e mostra o dashboard
  document.getElementById("acesso-status").hidden = true;
  document.getElementById("dashboard").hidden = false;

  // deixa o texto dos gráficos claro, porque o fundo do site é escuro
  Chart.defaults.color = "#B7A891";

  try {
    const produtos = await buscarJSON(API_URL + "/produtos");
    const pedidos = await buscarJSON(API_URL + "/pedidos");

    mostrarIndicadores(produtos, pedidos);
    desenharGraficoPizza(produtos);
    desenharGraficoBarras(pedidos);
    mostrarRanking(produtos);
  } catch (erro) {
    console.error(erro);
    document.getElementById("dash-mensagem").textContent = "Não foi possível carregar os dados. Verifique se o JSON Server está rodando.";
  }
}

// essa função calcula os 4 números lá de cima (total de vendas, faturamento, pedidos e ticket médio)
function mostrarIndicadores(produtos, pedidos) {
  // soma as vendas de todos os produtos
  let totalVendas = 0;
  produtos.forEach(produto => {
    totalVendas += produto.vendas;
  });

  // soma o valor total de cada pedido
  let faturamento = 0;
  pedidos.forEach(pedido => {
    faturamento += pedido.vendaTotal;
  });

  // ticket médio = quanto cada pedido rendeu em média
  let ticketMedio = 0;
  if (pedidos.length > 0) {
    ticketMedio = faturamento / pedidos.length;
  }

  document.getElementById("kpi-vendas").textContent = totalVendas;
  document.getElementById("kpi-faturamento").textContent = formatarPreco(faturamento);
  document.getElementById("kpi-pedidos").textContent = pedidos.length;
  document.getElementById("kpi-ticket").textContent = formatarPreco(ticketMedio);
}

// essa função faz o gráfico de pizza com os produtos mais vendidos
function desenharGraficoPizza(produtos) {
  const nomes = [];
  const vendas = [];

  // só entram os produtos que já foram vendidos
  produtos.forEach(produto => {
    if (produto.vendas > 0) {
      nomes.push(produto.nome);
      vendas.push(produto.vendas);
    }
  });

  new Chart(document.getElementById("grafico-pizza"), {
    type: "pie", // tipo do gráfico: pie = pizza
    data: {
      labels: nomes,
      datasets: [{
        label: "Unidades vendidas",
        data: vendas,
        backgroundColor: CORES
      }]
    },
    options: {
      maintainAspectRatio: false
    }
  });
}

// essa função faz o gráfico de barras com o faturamento de cada categoria
function desenharGraficoBarras(pedidos) {
  // guarda quanto cada categoria faturou, ex: { Lanches: 150, Bebidas: 80 }
  const faturamento = {};

  pedidos.forEach(pedido => {
    pedido.itens.forEach(item => {
      // se a categoria ainda não existe, começa com 0
      if (faturamento[item.categoria] === undefined) {
        faturamento[item.categoria] = 0;
      }
      faturamento[item.categoria] += item.subtotal;
    });
  });

  // arredonda pra 2 casas (a soma de decimais às vezes fica com número esquisito)
  for (const categoria in faturamento) {
    faturamento[categoria] = Number(faturamento[categoria].toFixed(2));
  }

  new Chart(document.getElementById("grafico-barras"), {
    type: "bar", // tipo do gráfico: bar = barras
    data: {
      labels: Object.keys(faturamento),    // nomes das categorias
      datasets: [{
        label: "Faturamento (R$)",
        data: Object.values(faturamento),  // valores de cada categoria
        backgroundColor: CORES
      }]
    },
    options: {
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false } // esconde a legenda
      }
    }
  });
}

// essa função preenche a tabela com os produtos do mais vendido pro menos vendido
function mostrarRanking(produtos) {
  // pega só os que já venderam e ordena do maior pro menor
  const vendidos = produtos.filter(produto => produto.vendas > 0);
  vendidos.sort((a, b) => b.vendas - a.vendas);

  let linhas = "";
  vendidos.forEach((produto, posicao) => {
    linhas += `
      <tr>
        <td>${posicao + 1}</td>
        <td>${produto.nome}</td>
        <td>${produto.categoria}</td>
        <td class="num">${produto.vendas}</td>
      </tr>`;
  });

  document.getElementById("dash-ranking").innerHTML = linhas;
}

iniciar();
