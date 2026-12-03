let produtosFavoritos = [];
let produtoDoModal = null;
let quantidadeDoModal = 1;
let pedido = JSON.parse(localStorage.getItem("pedido")) || [];
const modal = document.getElementById("modal-produto");

async function iniciarFavoritos() {
  const status = document.getElementById("acesso-status");
  const lista = document.getElementById("lista-favoritos");

  if (!ehCliente()) {
    status.className = "mensagem-erro";
    status.innerHTML = "<h2>Acesso restrito</h2><p>Somente clientes podem acessar os favoritos.</p>";
    return;
  }

  status.textContent = "";

  try {
    const usuarioId = localStorage.getItem("usuarioId");
    const usuario = await buscarJSON(API_URL + "/usuarios/" + usuarioId);
    const produtos = await buscarJSON(API_URL + "/produtos");
    const ids = usuario.favoritos || [];
    const favoritos = produtos.filter(produto => ids.includes(produto.id));
    produtosFavoritos = favoritos;

    if (favoritos.length === 0) {
      lista.innerHTML = '<p class="vazio">Você ainda não favoritou nenhum produto.</p>';
      return;
    }

    lista.innerHTML = favoritos.map(produto => `
      <article class="card">
        <div class="card-image">
          <img src="${produto.imagem}" alt="${produto.nome}">
        </div>
        <div class="card-info">
          <span class="card-category">${produto.categoria}</span>
          <h2 class="card-title">${produto.nome}</h2>
          <p class="desc">${produto.descricaoCurta}</p>
          <p class="price">${formatarPreco(produto.preco)}</p>
          <div class="card-purchase-actions">
            <button type="button" class="btn btn-adicionar" onclick="abrirModal(${produto.id})" ${produto.emEstoque ? "" : "disabled"}>Adicionar</button>
            <a class="btn btn-detalhes" href="details.html?id=${produto.id}">Ver detalhes</a>
          </div>
        </div>
      </article>`).join("");
  } catch (erro) {
    console.error(erro);
    status.className = "mensagem-erro";
    status.textContent = "Não foi possível carregar seus favoritos.";
  }
}

iniciarFavoritos();

function extrasMarcados() {
  const extras = [];
  document.querySelectorAll("#modal-extras input:checked").forEach(caixa => {
    extras.push({ nome: caixa.value, preco: Number(caixa.dataset.preco) });
  });
  return extras;
}

function precoUnitarioDoModal() {
  let preco = produtoDoModal.preco;
  extrasMarcados().forEach(extra => {
    preco += extra.preco;
  });
  return Number(preco.toFixed(2));
}

function atualizarModal() {
  const total = precoUnitarioDoModal() * quantidadeDoModal;
  document.getElementById("modal-qtd").textContent = quantidadeDoModal;
  document.getElementById("modal-menos").disabled = quantidadeDoModal <= 1;
  document.getElementById("modal-mais").disabled = quantidadeDoModal >= 99;
  document.getElementById("modal-confirmar").textContent = `Adicionar · ${formatarPreco(total)}`;
}

function abrirModal(id) {
  const produto = produtosFavoritos.find(item => item.id === id);
  if (!produto || !produto.emEstoque) return;

  produtoDoModal = produto;
  quantidadeDoModal = 1;

  document.getElementById("modal-titulo").textContent = produto.nome;
  document.getElementById("modal-preco").textContent = formatarPreco(produto.preco);
  document.getElementById("modal-descricao").textContent = produto.descricaoCompleta;

  const opcoes = produto.opcoesProduto || [];
  document.getElementById("modal-secao-opcoes-produto").hidden = opcoes.length === 0;
  document.getElementById("modal-opcoes-produto").innerHTML = opcoes.map(opcao => `
    <label class="opcao">
      <input type="radio" name="opcao" value="${opcao}">
      <span class="opcao__nome">${opcao}</span>
    </label>`).join("");

  const removiveis = produto.removiveis || [];
  document.getElementById("modal-secao-removiveis").hidden = removiveis.length === 0;
  document.getElementById("modal-removiveis").innerHTML = removiveis.map(nome => `
    <label class="opcao">
      <input type="checkbox" value="${nome}">
      <span class="opcao__nome">Sem ${nome}</span>
    </label>`).join("");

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
  const removidos = [];
  document.querySelectorAll("#modal-removiveis input:checked").forEach(caixa => {
    removidos.push(caixa.value);
  });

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

  localStorage.setItem("pedido", JSON.stringify(pedido));
  fecharModal();
  document.getElementById("acesso-status").textContent =
    `${produtoDoModal.nome} foi adicionado ao carrinho.`;
  document.getElementById("acesso-status").className = "form-mensagem";
}

modal.addEventListener("change", atualizarModal);

document.addEventListener("keydown", evento => {
  if (evento.key === "Escape") fecharModal();
});
