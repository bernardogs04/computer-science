// Página de detalhes de um produto (details.html?id=3)

const container = document.getElementById("detalhes");

function mostrarErro(titulo, mensagem) {
  container.innerHTML = `
    <div class="mensagem-erro" role="alert">
      <h2>${titulo}</h2>
      <p>${mensagem}</p>
      <a class="btn btn-voltar" href="index.html">Voltar ao cardápio</a>
    </div>`;
}

function mostrarProduto(produto) {
  document.title = `${produto.nome} — Trio Parada Dura`;

  // Ingredientes e tags só aparecem se o produto tiver
  let ingredientes = "";
  if (produto.ingredientes && produto.ingredientes.length > 0) {
    ingredientes = `
      <h2 class="detalhes-card__subtitulo">Ingredientes</h2>
      <p class="detalhes-card__texto">${produto.ingredientes.join(", ")}</p>`;
  }

  let tags = "";
  if (produto.tags && produto.tags.length > 0) {
    const chips = produto.tags.map(tag => `<li class="chip">${tag}</li>`).join("");
    tags = `
      <h2 class="detalhes-card__subtitulo">Tags</h2>
      <ul class="chips">${chips}</ul>`;
  }

  container.innerHTML = `
    <article class="detalhes-card">
      <div class="detalhes-card__imagem">
        <img src="${produto.imagem}" alt="${produto.nome}">
      </div>
      <div class="detalhes-card__info">
        <span class="card-category">${produto.categoria}</span>
        <h1>${produto.nome}</h1>
        <p class="price">${formatarPreco(produto.preco)}</p>
        <p class="${produto.emEstoque ? "stock" : "stock stock--out"}">${produto.emEstoque ? "Em estoque" : "Esgotado"}</p>
        <h2 class="detalhes-card__subtitulo">Descrição</h2>
        <p class="detalhes-card__texto">${produto.descricaoCompleta}</p>
        ${ingredientes}
        ${tags}
      </div>
    </article>`;
}

async function iniciar() {
  // Pega o id da URL (details.html?id=3)
  const id = new URLSearchParams(window.location.search).get("id");

  if (!id) {
    mostrarErro("Nenhum item selecionado", "Volte ao cardápio e clique em “Ver detalhes”.");
    return;
  }

  try {
    const resposta = await fetch(`${API_URL}/produtos/${id}`);

    if (resposta.status === 404) {
      mostrarErro("Item não encontrado", `Não existe nenhum item com o id “${id}”.`);
      return;
    }

    const produto = await resposta.json();
    mostrarProduto(produto);
  } catch (erro) {
    console.error(erro);
    mostrarErro("Erro ao carregar o item", `Não foi possível se comunicar com o servidor. Verifique se o JSON Server está rodando em ${API_URL}.`);
  }
}

iniciar();
