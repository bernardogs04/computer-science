// Página inicial (cardápio)

// ---------- Variáveis ----------
let produtos = [];
let comentarios = [];
let pedido = JSON.parse(localStorage.getItem("pedido")) || []; // carrinho
let categoriaAtiva = "Pratos Principais";
let produtoDoModal = null; // produto que está aberto no pop-up
let quantidadeDoModal = 1;

let destaques = [];       // produtos do carrossel de destaques
let indiceDestaque = 0;
let indiceAvaliacao = 0;

const listaProdutos = document.getElementById("product-list");
const campoBusca = document.getElementById("search");
const modal = document.getElementById("modal-produto");

// ---------- Início ----------
async function iniciar() {
  try {
    produtos = await buscarJSON(`${API_URL}/produtos`);
    comentarios = await buscarJSON(`${API_URL}/comentarios`);
  } catch (erro) {
    listaProdutos.innerHTML = `<p class="vazio erro">Não foi possível carregar o cardápio. Verifique se o JSON Server está rodando em ${API_URL}.</p>`;
    return;
  }

  // Só o ADM vê os links marcados com data-somente-adm
  document.querySelectorAll("[data-somente-adm]").forEach(elemento => {
    elemento.hidden = !ehAdmin();
  });

  mostrarProdutos();
  mostrarResumo();
  iniciarDestaques();
  iniciarAvaliacoes();
}

// ---------- Lista de produtos ----------

// Tira acentos e deixa minúsculo ("Sanduíche" -> "sanduiche")
function normalizar(texto) {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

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

function criarCard(produto) {
  const quantidade = quantidadeNoPedido(produto.id);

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
          <a class="btn btn-detalhes" href="details.html?id=${produto.id}">Ver detalhes</a>
          ${quantidade > 0 ? `<span class="card-badge">${quantidade} no pedido</span>` : ""}
        </div>
      </div>
    </article>`;
}

function trocarCategoria(categoria) {
  categoriaAtiva = categoria;
  campoBusca.value = "";

  document.querySelectorAll(".nav-item[data-categoria]").forEach(aba => {
    const ativa = aba.dataset.categoria === categoria;
    aba.classList.toggle("active", ativa);
    aba.setAttribute("aria-selected", ativa);
  });

  mostrarProdutos();
}

// ---------- Pedido (carrinho) ----------

function quantidadeNoPedido(id) {
  let total = 0;
  pedido.forEach(item => {
    if (item.id === id) total += item.quantidade;
  });
  return total;
}

function calcularTotais() {
  let totalItens = 0;
  let vendaTotal = 0;
  pedido.forEach(item => {
    totalItens += item.quantidade;
    vendaTotal += item.subtotal;
  });
  return { totalItens, vendaTotal: Number(vendaTotal.toFixed(2)) };
}

function mostrarResumo() {
  const totais = calcularTotais();
  const palavra = totais.totalItens === 1 ? "item" : "itens";
  document.getElementById("total-itens").textContent = `${totais.totalItens} ${palavra}`;
  document.getElementById("venda-total").textContent = formatarPreco(totais.vendaTotal);
}

function salvarPedido() {
  localStorage.setItem("pedido", JSON.stringify(pedido));
  mostrarResumo();
}

function mostrarMensagemPedido(texto, ehErro) {
  const mensagem = document.getElementById("pedido-mensagem");
  mensagem.textContent = texto;
  mensagem.classList.toggle("pedido-mensagem--erro", ehErro === true);
}

function limparPedido() {
  pedido = [];
  salvarPedido();
  mostrarProdutos();
  mostrarMensagemPedido("");
}

async function finalizarPedido() {
  if (pedido.length === 0) {
    mostrarMensagemPedido("Adicione pelo menos um item ao pedido antes de finalizar.", true);
    return;
  }

  const botao = document.getElementById("btn-finalizar");
  botao.disabled = true;
  mostrarMensagemPedido("Finalizando pedido...");

  try {
    // 1) Soma a quantidade vendida no campo "vendas" de cada produto
    for (const item of pedido) {
      const produto = await buscarJSON(`${API_URL}/produtos/${item.id}`);
      await enviarJSON(`${API_URL}/produtos/${item.id}`, "PATCH", {
        vendas: (produto.vendas || 0) + item.quantidade
      });
    }

    // 2) Registra o pedido (o dashboard usa isso)
    const totais = calcularTotais();
    await enviarJSON(`${API_URL}/pedidos`, "POST", {
      itens: pedido,
      totalItens: totais.totalItens,
      vendaTotal: totais.vendaTotal,
      data: new Date().toISOString()
    });

    // 3) Esvazia o carrinho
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

// ---------- Pop-up do produto ----------

// Soma o preço dos extras marcados e devolve o preço de 1 unidade
function precoUnitarioDoModal() {
  let preco = produtoDoModal.preco;
  extrasMarcados().forEach(extra => {
    preco += extra.preco;
  });
  return Number(preco.toFixed(2));
}

function extrasMarcados() {
  const extras = [];
  document.querySelectorAll("#modal-extras input:checked").forEach(caixa => {
    extras.push({ nome: caixa.value, preco: Number(caixa.dataset.preco) });
  });
  return extras;
}

function atualizarModal() {
  const total = precoUnitarioDoModal() * quantidadeDoModal;
  document.getElementById("modal-qtd").textContent = quantidadeDoModal;
  document.getElementById("modal-menos").disabled = quantidadeDoModal <= 1;
  document.getElementById("modal-mais").disabled = quantidadeDoModal >= 99;
  document.getElementById("modal-confirmar").textContent = `Adicionar · ${formatarPreco(total)}`;
}

function abrirModal(id) {
  const produto = produtos.find(p => p.id === id);
  produtoDoModal = produto;
  quantidadeDoModal = 1;

  document.getElementById("modal-titulo").textContent = produto.nome;
  document.getElementById("modal-preco").textContent = formatarPreco(produto.preco);
  document.getElementById("modal-descricao").textContent = produto.descricaoCompleta;

  // Opções (escolhe só uma)
  const opcoes = produto.opcoesProduto || [];
  document.getElementById("modal-secao-opcoes-produto").hidden = opcoes.length === 0;
  document.getElementById("modal-opcoes-produto").innerHTML = opcoes.map(opcao => `
    <label class="opcao">
      <input type="radio" name="opcao" value="${opcao}">
      <span class="opcao__nome">${opcao}</span>
    </label>`).join("");

  // Ingredientes que podem ser retirados
  const removiveis = produto.removiveis || [];
  document.getElementById("modal-secao-removiveis").hidden = removiveis.length === 0;
  document.getElementById("modal-removiveis").innerHTML = removiveis.map(nome => `
    <label class="opcao">
      <input type="checkbox" value="${nome}">
      <span class="opcao__nome">Sem ${nome}</span>
    </label>`).join("");

  // Extras que podem ser adicionados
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

function fecharModal() {
  modal.hidden = true;
  document.body.classList.remove("modal-aberto");
}

function mudarQuantidade(diferenca) {
  quantidadeDoModal += diferenca;
  atualizarModal();
}

function confirmarModal() {
  // Ingredientes removidos
  const removidos = [];
  document.querySelectorAll("#modal-removiveis input:checked").forEach(caixa => {
    removidos.push(caixa.value);
  });

  // Opção escolhida (ou null)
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

// Atualiza o preço sempre que marcar/desmarcar uma opção
modal.addEventListener("change", atualizarModal);

// Fecha o pop-up com a tecla Esc
document.addEventListener("keydown", evento => {
  if (evento.key === "Escape") fecharModal();
});

// ---------- Carrossel de itens em destaque ----------

function iniciarDestaques() {
  destaques = produtos.filter(produto => produto.destaque === true);

  if (destaques.length === 0) {
    document.querySelector(".destaques").hidden = true;
    return;
  }

  mostrarDestaque();

  // Com só 1 destaque não precisa de botões nem de troca automática
  if (destaques.length === 1) {
    document.querySelector(".destaques__controles").hidden = true;
    return;
  }
  setInterval(proximoDestaque, 5000);
}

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

function proximoDestaque() {
  indiceDestaque = (indiceDestaque + 1) % destaques.length;
  mostrarDestaque();
}

function destaqueAnterior() {
  indiceDestaque = (indiceDestaque - 1 + destaques.length) % destaques.length;
  mostrarDestaque();
}

// ---------- Carrossel de avaliações ----------

function iniciarAvaliacoes() {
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

// Mostra até 3 comentários, começando pelo índice atual
function mostrarAvaliacoes() {
  const quantidade = Math.min(3, comentarios.length);
  let html = "";

  for (let i = 0; i < quantidade; i++) {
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
