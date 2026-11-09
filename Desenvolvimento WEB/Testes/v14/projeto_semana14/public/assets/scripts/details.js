const API_URL = "http://localhost:3000";
const COLECAO = "produtos";

const container = document.getElementById("detalhes");

function formatPrice(preco) {
  return "R$ " + Number(preco).toFixed(2).replace(".", ",");
}

function criarElemento(tag, classes, texto) {
  const el = document.createElement(tag);
  if (classes) el.classList.add(...classes.split(" "));
  if (texto !== undefined) el.textContent = texto;
  return el;
}

// Mostra uma mensagem clara de erro na página
function mostrarErro(titulo, mensagem) {
  const caixa = criarElemento("div", "mensagem-erro");
  caixa.setAttribute("role", "alert");
  const link = criarElemento("a", "btn btn-voltar", "Voltar ao cardápio");
  link.setAttribute("href", "index.html");
  caixa.append(criarElemento("h2", "", titulo), criarElemento("p", "", mensagem), link);
  container.replaceChildren(caixa);
}

// GET http://localhost:3000/produtos/<id>
async function fetchItem(id) {
  const resposta = await fetch(`${API_URL}/${COLECAO}/${encodeURIComponent(id)}`);
  if (resposta.status === 404) return null;
  if (!resposta.ok) throw new Error(`Erro ${resposta.status} ao buscar o item`);
  return resposta.json();
}

function renderItem(item) {
  document.title = `${item.nome} — Trio Parada Dura`;

  const artigo = criarElemento("article", "detalhes-card");

  // Imagem
  const caixaImagem = criarElemento("div", "detalhes-card__imagem");
  const imagem = document.createElement("img");
  imagem.src = item.imagem;
  imagem.alt = item.nome;
  imagem.addEventListener("error", () => {
    imagem.remove();
    caixaImagem.classList.add("detalhes-card__imagem--missing");
    caixaImagem.appendChild(criarElemento("span", "", "Foto não disponível"));
  }, { once: true });
  caixaImagem.appendChild(imagem);

  // Informações
  const info = criarElemento("div", "detalhes-card__info");
  info.append(
    criarElemento("span", "card-category", item.categoria),
    criarElemento("h1", "", item.nome),
    criarElemento("p", "price", formatPrice(item.preco))
  );

  const estoque = criarElemento("p", "stock", item.emEstoque ? "Em estoque" : "Esgotado");
  if (!item.emEstoque) estoque.classList.add("stock--out");
  info.appendChild(estoque);

  info.appendChild(criarElemento("h2", "detalhes-card__subtitulo", "Descrição"));
  info.appendChild(criarElemento("p", "detalhes-card__texto", item.descricaoCompleta));

  if (item.ingredientes && item.ingredientes.length > 0) {
    info.appendChild(criarElemento("h2", "detalhes-card__subtitulo", "Ingredientes"));
    info.appendChild(criarElemento("p", "detalhes-card__texto", item.ingredientes.join(", ")));
  }

  // Tags como chips
  if (item.tags && item.tags.length > 0) {
    info.appendChild(criarElemento("h2", "detalhes-card__subtitulo", "Tags"));
    const chips = criarElemento("ul", "chips");
    item.tags.forEach(tag => chips.appendChild(criarElemento("li", "chip", tag)));
    info.appendChild(chips);
  }

  artigo.append(caixaImagem, info);
  container.replaceChildren(artigo);
}

async function init() {
  // Lê o parâmetro id da URL (details.html?id=3)
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");

  if (!id || id.trim() === "") {
    mostrarErro("Nenhum item selecionado", "Não foi informado o id do item na URL. Volte ao cardápio e clique em “Ver detalhes”.");
    return;
  }

  try {
    const item = await fetchItem(id);
    if (!item) {
      mostrarErro("Item não encontrado", `Não existe nenhum item com o id “${id}”.`);
      return;
    }
    renderItem(item);
  } catch (erro) {
    console.error(erro);
    mostrarErro("Erro ao carregar o item", "Não foi possível se comunicar com o servidor. Verifique se o JSON Server está rodando em " + API_URL + ".");
  }
}

init();
