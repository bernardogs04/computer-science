// API_URL e as funções de usuário (getUsuarioAtual, ehAdm) vêm do script.js
const form = document.getElementById("form-produto");
const campoCategoria = document.getElementById("campo-categoria");
const mensagem = document.getElementById("form-mensagem");

function mostrarMensagem(texto, erro = false) {
  mensagem.textContent = texto;
  mensagem.classList.toggle("form-mensagem--erro", erro);
}

// Preenche o select com as categorias do JSON Server
async function carregarCategorias() {
  try {
    const resposta = await fetch(`${API_URL}/categorias`);
    if (!resposta.ok) throw new Error(`Erro ${resposta.status}`);
    const categorias = await resposta.json();
    categorias.forEach(c => {
      const opcao = document.createElement("option");
      opcao.value = c.nome;
      opcao.textContent = c.nome;
      campoCategoria.appendChild(opcao);
    });
  } catch (erro) {
    console.error(erro);
    mostrarMensagem("Não foi possível carregar as categorias. Verifique se o JSON Server está rodando.", true);
  }
}

form.addEventListener("submit", async evento => {
  evento.preventDefault();
  const dados = new FormData(form);

  const produto = {
    nome: dados.get("nome").trim(),
    descricaoCurta: dados.get("descricaoCurta").trim(),
    descricaoCompleta: dados.get("descricaoCompleta").trim(),
    imagem: dados.get("imagem").trim(),
    categoria: dados.get("categoria"),
    preco: Number(dados.get("preco")),
    tags: dados.get("tags").split(",").map(t => t.trim()).filter(Boolean),
    destaque: dados.get("destaque") === "on",
    emEstoque: dados.get("emEstoque") === "on",
    vendas: 0,
    ingredientes: [],
    removiveis: [],
    extras: []
  };

  try {
    const resposta = await fetch(`${API_URL}/produtos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(produto)
    });
    if (!resposta.ok) throw new Error(`Erro ${resposta.status}`);
    const criado = await resposta.json();
    mostrarMensagem(`Produto “${criado.nome}” cadastrado com sucesso (id ${criado.id}).`);
    form.reset();
  } catch (erro) {
    console.error(erro);
    mostrarMensagem("Não foi possível cadastrar o produto. Verifique se o JSON Server está rodando.", true);
  }
});

// Só o ADM pode usar esta página
async function iniciarCadastro() {
  const status = document.getElementById("acesso-status");
  const usuario = await getUsuarioAtual();

  if (!ehAdm(usuario)) {
    status.className = "mensagem-erro";
    status.setAttribute("role", "alert");
    const titulo = document.createElement("h2");
    titulo.textContent = "Acesso restrito";
    const texto = document.createElement("p");
    texto.textContent = "Apenas o administrador pode cadastrar produtos no cardápio.";
    status.replaceChildren(titulo, texto);
    return;
  }

  status.hidden = true;
  document.getElementById("form-titulo").hidden = false;
  form.hidden = false;
  carregarCategorias();
}

iniciarCadastro();
