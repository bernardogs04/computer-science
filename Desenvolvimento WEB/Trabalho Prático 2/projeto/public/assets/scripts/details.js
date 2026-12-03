// página de detalhes de um produto (o endereço é details.html?id=3, o 3 é o id do produto)

const container = document.getElementById("detalhes");

// mostra uma mensagem de erro na página, com um botão pra voltar pro cardápio
function mostrarErro(titulo, mensagem) {
  container.innerHTML = `
    <div class="mensagem-erro" role="alert">
      <h2>${titulo}</h2>
      <p>${mensagem}</p>
      <a class="btn btn-voltar" href="index.html">Voltar ao cardápio</a>
    </div>`;
}

// monta a página com todas as informações do produto
function mostrarProduto(produto) {
  document.title = `${produto.nome} — Trio Parada Dura`;

  // ingredientes só aparecem se o produto tiver
  let ingredientes = "";
  if (produto.ingredientes && produto.ingredientes.length > 0) {
    ingredientes = `
      <h2 class="detalhes-card__subtitulo">Ingredientes</h2>
      <p class="detalhes-card__texto">${produto.ingredientes.join(", ")}</p>`;
  }

  // as tags também só aparecem se tiver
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

// essa função roda quando a página abre: pega o id da URL, busca o produto e mostra
async function iniciar() {
  // pega o número que está depois do "?id=" no endereço
  const id = new URLSearchParams(window.location.search).get("id");

  if (!id) {
    mostrarErro("Nenhum item selecionado", "Volte ao cardápio e clique em “Ver detalhes”.");
    return;
  }

  try {
    const resposta = await fetch(API_URL + "/produtos/" + id);

    // 404 quer dizer que não existe produto com esse id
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
