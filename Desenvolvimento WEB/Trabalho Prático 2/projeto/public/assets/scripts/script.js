// página inicial (cardápio)

// ---------- variáveis ----------
let produtos = [];       // todos os produtos que vêm do servidor
let comentarios = [];    // todas as avaliações dos clientes
let pedido = JSON.parse(localStorage.getItem("pedido")) || []; // carrinho (fica salvo no navegador)
let categoriaAtiva = "Pratos Principais"; // aba que está aberta
let produtoDoModal = null;  // produto que está aberto no pop-up
let quantidadeDoModal = 1;  // quantidade escolhida no pop-up

let destaques = [];      // produtos que aparecem no carrossel de destaques
let indiceDestaque = 0;  // qual destaque está aparecendo agora
let indiceAvaliacao = 0; // qual avaliação está aparecendo primeiro
let favoritosIds = [];

const listaProdutos = document.getElementById("product-list");
const campoBusca = document.getElementById("search");
const modal = document.getElementById("modal-produto");

// ---------- início ----------

// essa função roda quando a página abre: busca os dados no servidor e monta a tela
async function iniciar() {
  try {
    produtos = await buscarJSON(API_URL + "/produtos");
    comentarios = await buscarJSON(API_URL + "/comentarios");

    document.querySelectorAll("[data-somente-cliente]").forEach(elemento => {
      elemento.hidden = !ehCliente();
    });

    if (ehCliente()) {
      const usuarioId = localStorage.getItem("usuarioId");
      const usuario = await buscarJSON(API_URL + "/usuarios/" + usuarioId);
      favoritosIds = usuario.favoritos || [];
    }
  } catch (erro) {
    listaProdutos.innerHTML = `<p class="vazio erro">Não foi possível carregar o cardápio. Verifique se o JSON Server está rodando em ${API_URL}.</p>`;
    return;
  }

  // os links de cadastrar e dashboard só aparecem pro admin
  document.querySelectorAll("[data-somente-adm]").forEach(elemento => {
    elemento.hidden = !ehAdmin();
  });

  mostrarProdutos();
  mostrarResumo();
  iniciarDestaques();
  iniciarAvaliacoes();
}

// ---------- lista de produtos ----------

// tira acento e deixa minúsculo, pra busca achar "sanduiche" mesmo se estiver "Sanduíche"
function normalizar(texto) {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

// essa função mostra os cards na tela, só os da aba aberta e que batem com a busca
function mostrarProdutos() {
  const busca = normalizar(campoBusca.value.trim());

  const filtrados = produtos.filter(produto => {
    const mesmaCategoria = produto.categoria === categoriaAtiva;
    const achouNaBusca = normalizar(produto.nome).includes(busca) ||
                         normalizar(produto.descricaoCurta).includes(busca);
    return mesmaCategoria && achouNaBusca;
  });

  if (filtrados.length === 0) {
    listaProdutos.innerHTML = `<p class="vazio">Nenhum produto encontrado.</p>`;
    return;
  }

  listaProdutos.innerHTML = filtrados.map(criarCard).join("");
}

// essa função monta o HTML de um card de produto
function criarCard(produto) {
  const favorito = favoritosIds.includes(produto.id);

  // produto esgotado fica mais apagado
  let classeCard = "card";
  if (!produto.emEstoque) classeCard += " card--esgotado";

  return `
    <article class="${classeCard}">
      <div class="card-image">
        <img src="${produto.imagem}" alt="${produto.nome}" loading="lazy">
      </div>
      <div class="card-info">
        <span class="card-category">${produto.categoria}</span>
        <h2 class="card-title">${produto.nome}</h2>
        <p class="desc">${produto.descricaoCurta}</p>
        <p class="price">${formatarPreco(produto.preco)}</p>
        <p class="${produto.emEstoque ? "stock" : "stock stock--out"}">${produto.emEstoque ? "Em estoque" : "Esgotado"}</p>
        <div class="card-purchase-actions">
          <button type="button" class="btn btn-adicionar" onclick="abrirModal(${produto.id})" ${produto.emEstoque ? "" : "disabled"}>Adicionar</button>
          ${ehCliente() ? `<button type="button" class="btn btn-favorito ${favorito ? "btn-favorito--ativo" : ""}" onclick="alternarFavorito(${produto.id})">${favorito ? "★ Favoritado" : "☆ Favorito"}</button>` : ""}
          <a class="btn btn-detalhes" href="details.html?id=${produto.id}">Ver detalhes</a>
        </div>
      </div>
    </article>`;
}

// essa função troca de aba (Pratos, Lanches, Sobremesas, Bebidas)
function trocarCategoria(categoria) {
  categoriaAtiva = categoria;
  campoBusca.value = ""; // limpa a busca

  // marca só a aba clicada como ativa
  document.querySelectorAll(".nav-item[data-categoria]").forEach(aba => {
    const ativa = aba.dataset.categoria === categoria;
    aba.classList.toggle("active", ativa);
    aba.setAttribute("aria-selected", ativa);
  });

  mostrarProdutos();
}

async function alternarFavorito(produtoId) {
  if (!ehCliente()) return;

  const usuarioId = localStorage.getItem("usuarioId");
  const estaFavoritado = favoritosIds.includes(produtoId);
  favoritosIds = estaFavoritado
    ? favoritosIds.filter(id => id !== produtoId)
    : [...favoritosIds, produtoId];

  try {
    await enviarJSON(API_URL + "/usuarios/" + usuarioId, "PATCH", {
      favoritos: favoritosIds
    });
    mostrarProdutos();
  } catch (erro) {
    console.error(erro);
    favoritosIds = estaFavoritado
      ? [...favoritosIds, produtoId]
      : favoritosIds.filter(id => id !== produtoId);
  }
}

// ---------- pedido (carrinho) ----------

// conta quantas unidades de um produto estão no carrinho
function quantidadeNoPedido(id) {
  let total = 0;
  pedido.forEach(item => {
    if (item.id === id) total += item.quantidade;
  });
  return total;
}

// soma a quantidade de itens e o valor total do carrinho
function calcularTotais() {
  let totalItens = 0;
  let vendaTotal = 0;
  pedido.forEach(item => {
    totalItens += item.quantidade;
    vendaTotal += item.subtotal;
  });
  return { totalItens: totalItens, vendaTotal: Number(vendaTotal.toFixed(2)) };
}

// atualiza o resumo lá embaixo (quantos itens e o valor total)
function mostrarResumo() {
  const totais = calcularTotais();
  const palavra = totais.totalItens === 1 ? "item" : "itens";
  document.getElementById("total-itens").textContent = `${totais.totalItens} ${palavra}`;
  document.getElementById("venda-total").textContent = formatarPreco(totais.vendaTotal);
}

// guarda o carrinho no navegador (pra não perder se recarregar a página)
function salvarPedido() {
  localStorage.setItem("pedido", JSON.stringify(pedido));
  mostrarResumo();
}

// mostra uma mensagem embaixo do resumo. se ehErro for true ela fica vermelha
function mostrarMensagemPedido(texto, ehErro) {
  const mensagem = document.getElementById("pedido-mensagem");
  mensagem.textContent = texto;
  mensagem.classList.toggle("pedido-mensagem--erro", ehErro === true);
}

// botão "Limpar": esvazia o carrinho
function limparPedido() {
  pedido = [];
  salvarPedido();
  mostrarProdutos();
  mostrarMensagemPedido("");
}

// botão "Finalizar pedido": atualiza as vendas de cada produto e salva o pedido no servidor
async function finalizarPedido() {
  if (pedido.length === 0) {
    mostrarMensagemPedido("Adicione pelo menos um item ao pedido antes de finalizar.", true);
    return;
  }

  const botao = document.getElementById("btn-finalizar");
  botao.disabled = true; // evita clicar duas vezes
  mostrarMensagemPedido("Finalizando pedido...");

  try {
    // 1) soma a quantidade comprada no campo "vendas" de cada produto
    for (const item of pedido) {
      const produto = await buscarJSON(API_URL + "/produtos/" + item.id);
      await enviarJSON(API_URL + "/produtos/" + item.id, "PATCH", {
        vendas: (produto.vendas || 0) + item.quantidade
      });
    }

    // 2) salva o pedido (o dashboard usa isso pra mostrar o faturamento)
    const totais = calcularTotais();
    await enviarJSON(API_URL + "/pedidos", "POST", {
      itens: pedido,
      totalItens: totais.totalItens,
      vendaTotal: totais.vendaTotal,
      data: new Date().toISOString()
    });

    // 3) esvazia o carrinho
    pedido = [];
    salvarPedido();
    mostrarProdutos();
    mostrarMensagemPedido(`Pedido finalizado! Total: ${formatarPreco(totais.vendaTotal)}. Obrigado!`);
  } catch (erro) {
    console.error(erro);
    mostrarMensagemPedido("Não foi possível finalizar o pedido. Verifique se o JSON Server está rodando.", true);
  }

  botao.disabled = false;
}

// ---------- pop-up do produto ----------

// devolve a lista de extras que estão marcados no pop-up
function extrasMarcados() {
  const extras = [];
  document.querySelectorAll("#modal-extras input:checked").forEach(caixa => {
    extras.push({ nome: caixa.value, preco: Number(caixa.dataset.preco) });
  });
  return extras;
}

// calcula o preço de 1 unidade: preço do produto + extras marcados
function precoUnitarioDoModal() {
  let preco = produtoDoModal.preco;
  extrasMarcados().forEach(extra => {
    preco += extra.preco;
  });
  return Number(preco.toFixed(2));
}

// atualiza a quantidade e o valor que aparecem no botão "Adicionar"
function atualizarModal() {
  const total = precoUnitarioDoModal() * quantidadeDoModal;
  document.getElementById("modal-qtd").textContent = quantidadeDoModal;
  document.getElementById("modal-menos").disabled = quantidadeDoModal <= 1;  // mínimo 1
  document.getElementById("modal-mais").disabled = quantidadeDoModal >= 99;  // máximo 99
  document.getElementById("modal-confirmar").textContent = `Adicionar · ${formatarPreco(total)}`;
}

// abre o pop-up do produto clicado e monta as opções (escolha, retirar ingrediente e extras)
function abrirModal(id) {
  const produto = produtos.find(p => p.id === id);
  produtoDoModal = produto;
  quantidadeDoModal = 1;

  document.getElementById("modal-titulo").textContent = produto.nome;
  document.getElementById("modal-preco").textContent = formatarPreco(produto.preco);
  document.getElementById("modal-descricao").textContent = produto.descricaoCompleta;

  // opções pra escolher só uma (ex: ponto da carne). se o produto não tem, a seção some
  const opcoes = produto.opcoesProduto || [];
  document.getElementById("modal-secao-opcoes-produto").hidden = opcoes.length === 0;
  document.getElementById("modal-opcoes-produto").innerHTML = opcoes.map(opcao => `
    <label class="opcao">
      <input type="radio" name="opcao" value="${opcao}">
      <span class="opcao__nome">${opcao}</span>
    </label>`).join("");

  // ingredientes que o cliente pode tirar
  const removiveis = produto.removiveis || [];
  document.getElementById("modal-secao-removiveis").hidden = removiveis.length === 0;
  document.getElementById("modal-removiveis").innerHTML = removiveis.map(nome => `
    <label class="opcao">
      <input type="checkbox" value="${nome}">
      <span class="opcao__nome">Sem ${nome}</span>
    </label>`).join("");

  // extras que o cliente pode adicionar (cada um tem um preço)
  const extras = produto.extras || [];
  document.getElementById("modal-secao-extras").hidden = extras.length === 0;
  document.getElementById("modal-extras").innerHTML = extras.map(extra => `
    <label class="opcao">
      <input type="checkbox" value="${extra.nome}" data-preco="${extra.preco}">
      <span class="opcao__nome">${extra.nome}</span>
      <span class="opcao__preco">${extra.preco > 0 ? "+ " + formatarPreco(extra.preco) : "Grátis"}</span>
    </label>`).join("");

  atualizarModal();
  modal.hidden = false;
  document.body.classList.add("modal-aberto");
}

// fecha o pop-up
function fecharModal() {
  modal.hidden = true;
  document.body.classList.remove("modal-aberto");
}

// botões + e - do pop-up. recebe 1 pra aumentar ou -1 pra diminuir
function mudarQuantidade(diferenca) {
  quantidadeDoModal += diferenca;
  atualizarModal();
}

// botão "Adicionar" do pop-up: coloca o produto escolhido no carrinho
function confirmarModal() {
  // pega os ingredientes que o cliente marcou pra tirar
  const removidos = [];
  document.querySelectorAll("#modal-removiveis input:checked").forEach(caixa => {
    removidos.push(caixa.value);
  });

  // pega a opção escolhida (se não escolheu nenhuma fica null)
  const opcaoMarcada = document.querySelector("#modal-opcoes-produto input:checked");

  const precoUnitario = precoUnitarioDoModal();

  pedido.push({
    id: produtoDoModal.id,
    nome: produtoDoModal.nome,
    categoria: produtoDoModal.categoria,
    precoBase: produtoDoModal.preco,
    extras: extrasMarcados(),
    removidos: removidos,
    opcoesProduto: opcaoMarcada ? opcaoMarcada.value : null,
    precoUnitario: precoUnitario,
    quantidade: quantidadeDoModal,
    subtotal: Number((precoUnitario * quantidadeDoModal).toFixed(2))
  });

  salvarPedido();
  mostrarMensagemPedido("");
  fecharModal();
  mostrarProdutos();
}

// toda vez que marcar ou desmarcar algo no pop-up, atualiza o valor
modal.addEventListener("change", atualizarModal);

// apertar Esc fecha o pop-up
document.addEventListener("keydown", evento => {
  if (evento.key === "Escape") fecharModal();
});

// ---------- carrossel de itens em destaque ----------

// essa função liga o carrossel de destaques. pra mudar o tempo de troca, altera o 5000 (é em milissegundos, 5000 = 5 segundos)
function iniciarDestaques() {
  destaques = produtos.filter(produto => produto.destaque === true);

  // se não tem nenhum destaque, esconde a seção
  if (destaques.length === 0) {
    document.querySelector(".destaques").hidden = true;
    return;
  }

  mostrarDestaque();

  // com só 1 destaque não precisa de botões nem de troca automática
  if (destaques.length === 1) {
    document.querySelector(".destaques__controles").hidden = true;
    return;
  }

  setInterval(proximoDestaque, 5000);
}

// mostra na tela o destaque que está no índice atual
function mostrarDestaque() {
  const produto = destaques[indiceDestaque];

  document.getElementById("destaques-lista").innerHTML = `
    <article class="destaque-card">
      <div class="destaque-card__imagem">
        <img src="${produto.imagem}" alt="${produto.nome}">
      </div>
      <div class="destaque-card__info">
        <span class="card-category">${produto.categoria}</span>
        <h3>${produto.nome}</h3>
        <p>${produto.descricaoCurta}</p>
      </div>
    </article>`;

  document.getElementById("destaques-posicao").textContent = `${indiceDestaque + 1} / ${destaques.length}`;
}

// vai pro próximo destaque (quando chega no último, volta pro primeiro)
function proximoDestaque() {
  indiceDestaque = (indiceDestaque + 1) % destaques.length;
  mostrarDestaque();
}

// volta pro destaque anterior (do primeiro vai pro último)
function destaqueAnterior() {
  indiceDestaque = (indiceDestaque - 1 + destaques.length) % destaques.length;
  mostrarDestaque();
}

// ---------- carrossel de avaliações ----------

// essa função faz o carrossel de avaliações rodar, altera o índice e troca os comentários que aparecem.
// pra mudar o tempo de rotação, altera o 5000 (é em milissegundos, 5000 = 5 segundos)
function iniciarAvaliacoes() {
  // se não tem avaliação nenhuma, esconde a seção
  if (comentarios.length === 0) {
    document.getElementById("avaliacoes").hidden = true;
    return;
  }

  mostrarAvaliacoes();

  setInterval(() => {
    indiceAvaliacao = (indiceAvaliacao + 1) % comentarios.length;
    mostrarAvaliacoes();
  }, 5000);
}

// mostra até 3 avaliações, começando pela que está no índice atual
function mostrarAvaliacoes() {
  const quantidade = Math.min(3, comentarios.length);
  let html = "";

  for (let i = 0; i < quantidade; i++) {
    // o "%" faz voltar pro começo da lista quando passa da última avaliação
    const comentario = comentarios[(indiceAvaliacao + i) % comentarios.length];

    html += `
      <figure class="avaliacao">
        <div class="avaliacao__estrelas" role="img" aria-label="${comentario.estrelas} de 5 estrelas">
          <span>${"★".repeat(comentario.estrelas)}</span><span class="avaliacao__estrelas-vazias">${"★".repeat(5 - comentario.estrelas)}</span>
        </div>
        <blockquote class="avaliacao__texto">${comentario.comentario}</blockquote>
        <figcaption class="avaliacao__cliente">— ${comentario.cliente}</figcaption>
      </figure>`;
  }

  document.getElementById("avaliacoes-trilho").innerHTML = html;
}

iniciar();
