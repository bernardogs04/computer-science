// Página de cadastro de produto (só para o ADM)

const form = document.getElementById("form-produto");
const mensagem = document.getElementById("form-mensagem");

function mostrarMensagem(texto, ehErro) {
  mensagem.textContent = texto;
  mensagem.classList.toggle("form-mensagem--erro", ehErro === true);
}

// Preenche o campo "Categoria" com as categorias do servidor
async function carregarCategorias() {
  try {
    const categorias = await buscarJSON(`${API_URL}/categorias`);
    document.getElementById("campo-categoria").innerHTML = categorias
      .map(categoria => `<option value="${categoria.nome}">${categoria.nome}</option>`)
      .join("");
  } catch (erro) {
    console.error(erro);
    mostrarMensagem("Não foi possível carregar as categorias. Verifique se o JSON Server está rodando.", true);
  }
}

async function cadastrarProduto(evento) {
  evento.preventDefault(); // não recarrega a página

  const dados = new FormData(form);

  const produto = {
    nome: dados.get("nome").trim(),
    descricaoCurta: dados.get("descricaoCurta").trim(),
    descricaoCompleta: dados.get("descricaoCompleta").trim(),
    imagem: dados.get("imagem").trim(),
    categoria: dados.get("categoria"),
    preco: Number(dados.get("preco")),
    tags: dados.get("tags").split(",").map(tag => tag.trim()).filter(tag => tag !== ""),
    destaque: dados.get("destaque") === "on",
    emEstoque: dados.get("emEstoque") === "on",
    vendas: 0,
    ingredientes: [],
    removiveis: [],
    extras: []
  };

  try {
    const criado = await enviarJSON(`${API_URL}/produtos`, "POST", produto);
    mostrarMensagem(`Produto “${criado.nome}” cadastrado com sucesso (id ${criado.id}).`);
    form.reset();
  } catch (erro) {
    console.error(erro);
    mostrarMensagem("Não foi possível cadastrar o produto. Verifique se o JSON Server está rodando.", true);
  }
}

function iniciar() {
  if (!ehAdmin()) {
    mostrarAcessoRestrito("Apenas o administrador pode cadastrar produtos no cardápio.");
    return;
  }

  document.getElementById("acesso-status").hidden = true;
  document.getElementById("form-titulo").hidden = false;
  form.hidden = false;
  carregarCategorias();
}

form.addEventListener("submit", cadastrarProduto);
iniciar();
