const API_URL = "http://localhost:3000";
const COLECAO = "produtos";

// Dados vindos do JSON Server (preenchidos em init())
let produtos = [];
let comentarios = [];

const MAX_QUANTIDADE = 99;

const listaProdutos = document.getElementById("product-list");
const elTotalItens = document.getElementById("total-itens");
const elVendaTotal = document.getElementById("venda-total");

const campoBusca = document.querySelector("#search");

const abas = document.querySelectorAll(".nav-item[role='tab']");
const linkCadastroProduto = document.getElementById("link-cadastro-produto");
const secaoCadastroProduto = document.getElementById("cadastro-produto");
const formProduto = document.getElementById("form-produto");
const campoCategoria = document.getElementById("campo-categoria");
const mensagemCadastro = document.getElementById("form-mensagem");

const CATEGORIAS = {
  pratos: "Pratos Principais",
  lanches: "Lanches",
  sobremesas: "Sobremesas",
  bebidas: "Bebidas"
};
let categoriaAtiva = CATEGORIAS.pratos;

const STORAGE_KEY = "trio-parada-dura:vendas";

const destacados = new Set();
const listaDestaques = document.getElementById("destaques-lista");

function formatPrice(preco) {
  return "R$ " + preco.toFixed(2).replace(".", ",");
}

// Remove acentos e deixa minúsculo ("Sanduíche" -> "sanduiche")
function normalizar(texto) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

// Cria um elemento com classes e texto (atalho para createElement)
function criarElemento(tag, classes, texto) {
  const el = document.createElement(tag);
  if (classes) el.classList.add(...classes.split(" "));
  if (texto !== undefined) el.textContent = texto;
  return el;
}

function iconeCategoria(categoria) {
  return {
    "Pratos Principais": "🍽️",
    Lanches: "🍔",
    Sobremesas: "🍰",
    Bebidas: "🥤"
  }[categoria] || "🍴";
}

/* =====================================================================
   PEDIDO
   O pedido é uma lista de "linhas". Cada linha é um produto com uma
   combinação específica de extras/ingredientes removidos e a quantidade.
   Ex.: 2x Burger sem cebola + bacon  e  1x Burger puro = 2 linhas.
   ===================================================================== */

function produtoPorId(id) {
  return produtos.find(p => p.id === id);
}

function extrasDoProduto(produto) {
  return produto.extras || [];
}

function precoDoExtra(produto, nomeExtra) {
  const extra = extrasDoProduto(produto).find(e => e.nome === nomeExtra);
  return extra ? extra.preco : 0;
}

function precoUnitario(produto, extras) {
  const soma = extras.reduce((total, nome) => total + precoDoExtra(produto, nome), 0);
  return Number((produto.preco + soma).toFixed(2));
}

// Identifica linhas iguais (mesmo produto, extras, remoções e ponto da carne)
function chaveLinha(id, extras, removidos, opcoesProduto) {
  return [id, [...extras].sort().join("+"), [...removidos].sort().join("+"), opcoesProduto || ""].join("|");
}

let pedido = [];

function carregarPedido() {
  try {
    const salvo = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const linhas = [];

    (salvo?.itens || []).forEach(item => {
      const produto = produtoPorId(item.id);
      if (!produto || !(item.quantidade > 0)) return;

      const nomesExtras = extrasDoProduto(produto).map(e => e.nome);
      const extras = (item.extras || [])
        .map(e => (typeof e === "string" ? e : e.nome))
        .filter(nome => nomesExtras.includes(nome));
      const removidos = (item.removidos || []).filter(nome => (produto.removiveis || []).includes(nome));
      const opcoesProduto = produto.opcoesProduto?.includes(item.opcoesProduto) ? item.opcoesProduto : null;

      linhas.push({
        chave: chaveLinha(produto.id, extras, removidos, opcoesProduto),
        id: produto.id,
        extras,
        removidos,
        opcoesProduto,
        quantidade: item.quantidade
      });
    });

    return linhas;
  } catch {
    return [];
  }
}

function quantidadeDoProduto(id) {
  return pedido
    .filter(linha => linha.id === id)
    .reduce((soma, linha) => soma + linha.quantidade, 0);
}

function gerarJSONVendas() {
  const itens = pedido.map(linha => {
    const produto = produtoPorId(linha.id);
    const unitario = precoUnitario(produto, linha.extras);
    return {
      id: produto.id,
      nome: produto.nome,
      categoria: produto.categoria,
      precoBase: produto.preco,
      extras: linha.extras.map(nome => ({ nome, preco: precoDoExtra(produto, nome) })),
      removidos: linha.removidos,
      opcoesProduto: linha.opcoesProduto,
      precoUnitario: unitario,
      quantidade: linha.quantidade,
      subtotal: Number((unitario * linha.quantidade).toFixed(2))
    };
  });

  return {
    itens,
    totalItens: itens.reduce((soma, i) => soma + i.quantidade, 0),
    vendaTotal: Number(itens.reduce((soma, i) => soma + i.subtotal, 0).toFixed(2)),
    atualizadoEm: new Date().toISOString()
  };
}

function salvarVendas() {
  const vendas = gerarJSONVendas();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(vendas));
  } catch { /* storage indisponível: segue só em memória */ }
  atualizarResumo(vendas);
}

function atualizarResumo(vendas = gerarJSONVendas()) {
  elTotalItens.textContent = `${vendas.totalItens} ${vendas.totalItens === 1 ? "item" : "itens"}`;
  elVendaTotal.textContent = formatPrice(vendas.vendaTotal);
}

function adicionarAoPedido(produto, quantidade, extras, removidos, opcoesProduto) {
  const chave = chaveLinha(produto.id, extras, removidos, opcoesProduto);
  const existente = pedido.find(linha => linha.chave === chave);

  if (existente) {
    existente.quantidade = Math.min(MAX_QUANTIDADE, existente.quantidade + quantidade);
  } else {
    pedido.push({
      chave,
      id: produto.id,
      extras: [...extras],
      removidos: [...removidos],
      opcoesProduto,
      quantidade
    });
  }

  salvarVendas();
  renderizar();
}

/* =====================================================================
   POP-UP DO PRODUTO (quantidade, extras e remoção de ingredientes)
   ===================================================================== */

const modal = document.getElementById("modal-produto");
const modalCaixa = modal?.querySelector(".modal__caixa");
const modalTitulo = document.getElementById("modal-titulo");
const modalPreco = document.getElementById("modal-preco");
const modalDescricao = document.getElementById("modal-descricao");
const modalSecaoOpcoesProduto = document.getElementById("modal-secao-opcoes-produto");
const modalOpcoesProduto = document.getElementById("modal-opcoes-produto");
const modalSecaoRemoviveis = document.getElementById("modal-secao-removiveis");
const modalSecaoExtras = document.getElementById("modal-secao-extras");
const modalRemoviveis = document.getElementById("modal-removiveis");
const modalExtras = document.getElementById("modal-extras");
const modalMenos = document.getElementById("modal-menos");
const modalMais = document.getElementById("modal-mais");
const modalQtd = document.getElementById("modal-qtd");
const modalConfirmar = document.getElementById("modal-confirmar");

// Estado do pop-up aberto (null = fechado)
let modalEstado = null;

function criarOpcao(texto, textoPreco, aoMudar) {
  const rotulo = criarElemento("label", "opcao");
  const caixa = document.createElement("input");
  caixa.setAttribute("type", "checkbox");
  rotulo.append(caixa, criarElemento("span", "opcao__nome", texto));
  if (textoPreco) rotulo.appendChild(criarElemento("span", "opcao__preco", textoPreco));
  caixa.addEventListener("change", () => aoMudar(caixa.checked));
  return rotulo;
}

function criarOpcaoProduto(texto) {
  const rotulo = criarElemento("label", "opcao");
  const radio = document.createElement("input");
  radio.type = "radio";
  radio.name = "opcoes-produto";
  radio.value = texto;
  radio.addEventListener("change", () => {
    if (radio.checked) modalEstado.opcoesProduto = texto;
  });
  rotulo.append(radio, criarElemento("span", "opcao__nome", texto));
  return rotulo;
}

function atualizarModal() {
  const { produto, quantidade, extras } = modalEstado;
  const total = precoUnitario(produto, [...extras]) * quantidade;

  modalQtd.textContent = String(quantidade);
  modalMenos.disabled = quantidade <= 1;
  modalMais.disabled = quantidade >= MAX_QUANTIDADE;
  modalConfirmar.textContent = `Adicionar · ${formatPrice(total)}`;
}

function abrirModal(produto, gatilho) {
  modalEstado = {
    produto,
    gatilho,
    quantidade: 1,
    extras: new Set(),
    removidos: new Set(),
    opcoesProduto: null
  };

  modalTitulo.textContent = produto.nome;
  modalPreco.textContent = formatPrice(produto.preco);
  modalDescricao.textContent = produto.descricaoCompleta || produto.descricaoCurta;

  // Opções específicas disponíveis para este produto
  const opcoesDisponiveis = produto.opcoesProduto || [];
  modalOpcoesProduto.replaceChildren();
  modalSecaoOpcoesProduto.hidden = opcoesDisponiveis.length === 0;
  opcoesDisponiveis.forEach(opcao => {
    modalOpcoesProduto.appendChild(criarOpcaoProduto(opcao));
  });

  // Ingredientes que podem ser retirados
  modalRemoviveis.replaceChildren();
  const removiveis = produto.removiveis || [];
  modalSecaoRemoviveis.hidden = removiveis.length === 0;
  removiveis.forEach(nome => {
    modalRemoviveis.appendChild(criarOpcao(`Sem ${nome}`, "", marcado => {
      if (marcado) modalEstado.removidos.add(nome);
      else modalEstado.removidos.delete(nome);
    }));
  });

  // Extras que podem ser adicionados
  const extrasDisponiveis = extrasDoProduto(produto);
  modalExtras.replaceChildren();
  modalSecaoExtras.hidden = extrasDisponiveis.length === 0;
  extrasDisponiveis.forEach(extra => {
    const textoPreco = extra.preco > 0 ? `+ ${formatPrice(extra.preco)}` : "Grátis";
    modalExtras.appendChild(criarOpcao(extra.nome, textoPreco, marcado => {
      if (marcado) modalEstado.extras.add(extra.nome);
      else modalEstado.extras.delete(extra.nome);
      atualizarModal();
    }));
  });

  modal.querySelector(".modal__corpo").scrollTop = 0;
  atualizarModal();

  modal.hidden = false;
  document.body.classList.add("modal-aberto");
  document.getElementById("modal-fechar").focus();
}

function fecharModal() {
  if (!modalEstado) return;
  const { gatilho } = modalEstado;
  modal.hidden = true;
  document.body.classList.remove("modal-aberto");
  modalEstado = null;
  if (gatilho && gatilho.isConnected) gatilho.focus();
}

function confirmarModal() {
  if (!modalEstado) return;
  const { produto, quantidade, extras, removidos, opcoesProduto } = modalEstado;

  adicionarAoPedido(produto, quantidade, extras, removidos, opcoesProduto);
  fecharModal();

  // O card foi redesenhado: devolve o foco ao botão do produto adicionado
  const novoBotao = listaProdutos.querySelector(`[data-id="${produto.id}"] .btn-adicionar`);
  if (novoBotao) novoBotao.focus();
}

if (modal) {
  modalMenos.addEventListener("click", () => {
    if (!modalEstado) return;
    modalEstado.quantidade = Math.max(1, modalEstado.quantidade - 1);
    atualizarModal();
  });

  modalMais.addEventListener("click", () => {
    if (!modalEstado) return;
    modalEstado.quantidade = Math.min(MAX_QUANTIDADE, modalEstado.quantidade + 1);
    atualizarModal();
  });

  modalConfirmar.addEventListener("click", confirmarModal);
  document.getElementById("modal-fechar").addEventListener("click", fecharModal);
  document.getElementById("modal-fundo").addEventListener("click", fecharModal);

  document.addEventListener("keydown", evento => {
    if (!modalEstado) return;

    if (evento.key === "Escape") {
      fecharModal();
      return;
    }

    if (evento.key === "Tab") {
      const focaveis = [...modalCaixa.querySelectorAll("button:not(:disabled), input:not(:disabled)")]
        .filter(el => el.offsetParent !== null);
      if (focaveis.length === 0) return;
      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];

      if (evento.shiftKey && document.activeElement === primeiro) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primeiro.focus();
      }
    }
  });
}

/* ===================================================================== */

function filterProducts() {
  const termo = normalizar(campoBusca.value);

  return produtos.filter(produto => {
    const categoriaOk = produto.categoria === categoriaAtiva;
    const textoOk = !termo ||
      normalizar(produto.nome).includes(termo) ||
      normalizar(produto.descricaoCurta).includes(termo);
    return categoriaOk && textoOk;
  });
}

// Cria um card de produto e devolve o elemento pronto
function createCard(produto) {
  const noPedido = quantidadeDoProduto(produto.id);
  const destacado = destacados.has(produto.id);

  // Card
  const card = criarElemento("article", "card");
  card.setAttribute("data-id", produto.id);
  card.setAttribute("data-categoria", produto.categoria);
  if (destacado) card.classList.add("highlight");

  // Ajuste visual via style: faixa lateral muda conforme o estoque
  card.style.borderLeft = `4px solid ${produto.emEstoque ? "var(--fogo)" : "var(--creme-fraca)"}`;
  card.style.transition = "box-shadow 0.2s ease, background-color 0.2s ease";

  const caixaImagem = criarElemento("div", "card-image card-image--missing", iconeCategoria(produto.categoria));
  caixaImagem.setAttribute("aria-hidden", "true");

  // Informações
  const info = criarElemento("div", "card-info");
  const categoria = criarElemento("span", "card-category", produto.categoria);
  const titulo = criarElemento("h2", "card-title", produto.nome);
  const descricao = criarElemento("p", "desc", produto.descricaoCurta);
  const preco = criarElemento("p", "price", formatPrice(produto.preco));
  const estoque = criarElemento("p", "stock", produto.emEstoque ? "Em estoque" : "Esgotado");
  if (!produto.emEstoque) estoque.classList.add("stock--out");

  // Ações do card: adicionar (abre o pop-up), detalhes e destaque
  const acoesCompra = criarElemento("div", "card-purchase-actions");

  const btnAdicionar = criarElemento("button", "btn btn-adicionar", "Adicionar");
  btnAdicionar.setAttribute("type", "button");
  btnAdicionar.setAttribute("aria-label", `Adicionar ${produto.nome} ao pedido`);
  btnAdicionar.setAttribute("aria-haspopup", "dialog");
  if (!produto.emEstoque) btnAdicionar.disabled = true;

  const btnDetalhes = criarElemento("button", "btn btn-detalhes", "Ver detalhes");
  btnDetalhes.setAttribute("type", "button");
  btnDetalhes.setAttribute("aria-label", `Ver detalhes de ${produto.nome}`);
  const detalhes = criarElemento("div", "detalhes__info");
  detalhes.hidden = true;
  detalhes.append(
    criarElemento("h2", "", "Descrição completa"),
    criarElemento("p", "", produto.descricaoCompleta || produto.descricaoCurta)
  );
  if (produto.ingredientes?.length) {
    detalhes.append(
      criarElemento("h2", "", "Ingredientes"),
      criarElemento("p", "", produto.ingredientes.join(", "))
    );
  }
  if (produto.tags?.length) {
    detalhes.append(
      criarElemento("h2", "", "Tags"),
      criarElemento("p", "", produto.tags.join(", "))
    );
  }
  const btnDestacar = criarElemento("button", "btn btn-destacar", destacado ? "Destacado ✓" : "Destacar");
  btnDestacar.setAttribute("type", "button");
  btnDestacar.setAttribute("aria-pressed", String(destacado));

  acoesCompra.append(btnAdicionar, btnDetalhes, btnDestacar);
  if (noPedido > 0) {
    acoesCompra.appendChild(criarElemento("span", "card-badge", `${noPedido} no pedido`));
  }

  info.append(categoria, titulo, descricao, preco, estoque, detalhes, acoesCompra);
  card.append(caixaImagem, info);

  // ----- Eventos dos botões do card (B.4) -----
  btnAdicionar.addEventListener("click", () => abrirModal(produto, btnAdicionar));

  btnDetalhes.addEventListener("click", () => {
    detalhes.hidden = !detalhes.hidden;
    btnDetalhes.textContent = detalhes.hidden ? "Ver detalhes" : "Ocultar detalhes";
    btnDetalhes.setAttribute("aria-expanded", String(!detalhes.hidden));
  });

  btnDestacar.addEventListener("click", () => {
    const ativar = !destacados.has(produto.id);
    if (ativar) {
      destacados.add(produto.id);
      card.classList.add("highlight");
    } else {
      destacados.delete(produto.id);
      card.classList.remove("highlight");
    }
    btnDestacar.textContent = ativar ? "Destacado ✓" : "Destacar";
    btnDestacar.setAttribute("aria-pressed", String(ativar));
  });

  return card;
}

// B.5 — Depois de renderizar, percorre todos os cards com querySelectorAll
function processarCards() {
  const cards = document.querySelectorAll(".card");
  console.log(`Cards renderizados: ${cards.length}`);

  cards.forEach(card => {
    console.log("data-id:", card.getAttribute("data-id"));

    // Efeito simples via style: itens esgotados ficam mais apagados
    const produto = produtoPorId(Number(card.dataset.id));
    if (produto && !produto.emEstoque) card.style.opacity = "0.6";
  });
}

// Limpa a lista e adiciona os cards na tela
function renderCards(items) {
  listaProdutos.innerHTML = "";

  if (items.length === 0) {
    listaProdutos.appendChild(criarElemento("p", "vazio", "Nenhum produto encontrado."));
    return;
  }

  items.forEach(produto => {
    listaProdutos.appendChild(createCard(produto));
  });

  processarCards();
}

// Atalho: filtra e desenha
function renderizar() {
  renderCards(filterProducts());
}

function iniciarCarrosselDestaques() {
  if (!listaDestaques) return;

  const destaques = produtos.filter(produto => produto.destaque === true);
  const botaoAnterior = document.getElementById("destaque-anterior");
  const botaoProximo = document.getElementById("destaque-proximo");
  const controles = document.querySelector(".destaques__controles");

  if (destaques.length === 0) {
    listaDestaques.closest(".destaques").hidden = true;
    return;
  }

  let indice = 0;
  let timer = null;

  function renderizarDestaque() {
    const produto = destaques[indice];
    const cartao = criarElemento("article", "destaque-card");
    const caixaImagem = criarElemento(
      "div",
      "destaque-card__imagem destaque-card__imagem--missing",
      iconeCategoria(produto.categoria)
    );
    caixaImagem.setAttribute("aria-hidden", "true");

    const informacoes = criarElemento("div", "destaque-card__info");
    informacoes.append(
      criarElemento("span", "card-category", produto.categoria),
      criarElemento("h3", "", produto.nome),
      criarElemento("p", "", produto.descricaoCurta)
    );
    cartao.append(caixaImagem, informacoes);
    listaDestaques.replaceChildren(cartao);

    const posicao = document.getElementById("destaques-posicao");
    if (posicao) posicao.textContent = `${indice + 1} / ${destaques.length}`;
  }

  function parar() {
    clearInterval(timer);
    timer = null;
  }

  function atualizarTimer() {
    parar();
    if (destaques.length > 1 && !document.hidden) {
      timer = setInterval(avancar, CARROSSEL_INTERVALO);
    }
  }

  function avancar() {
    indice = (indice + 1) % destaques.length;
    renderizarDestaque();
  }

  function voltar() {
    indice = (indice - 1 + destaques.length) % destaques.length;
    renderizarDestaque();
  }

  botaoAnterior.hidden = destaques.length < 2;
  botaoProximo.hidden = destaques.length < 2;
  if (controles) controles.hidden = destaques.length < 2;

  botaoAnterior.addEventListener("click", () => {
    voltar();
    atualizarTimer();
  });

  botaoProximo.addEventListener("click", () => {
    avancar();
    atualizarTimer();
  });

  document.addEventListener("visibilitychange", atualizarTimer);

  renderizarDestaque();
  atualizarTimer();
}

function ativarAba(categoria) {
  abas.forEach(aba => {
    const ativa = CATEGORIAS[aba.dataset.page] === categoria;
    if (ativa) aba.classList.add("active");
    else aba.classList.remove("active");
    aba.setAttribute("aria-selected", String(ativa));
  });
}

/* =====================================================================
   FETCH + INIT
   ===================================================================== */

// Busca todos os itens da coleção principal no JSON Server e retorna um array
async function fetchItems() {
  const resposta = await fetch(`${API_URL}/${COLECAO}`);
  if (!resposta.ok) throw new Error(`Erro ${resposta.status} ao buscar ${COLECAO}`);
  return resposta.json();
}

// Busca os comentários dos clientes (carrossel do rodapé)
async function fetchComentarios() {
  const resposta = await fetch(`${API_URL}/comentarios`);
  if (!resposta.ok) throw new Error(`Erro ${resposta.status} ao buscar comentários`);
  return resposta.json();
}

async function buscarUsuarioAtual() {
  const idSalvo = localStorage.getItem("usuarioId");
  const usuarioSessao = sessionStorage.getItem("usuarioCorrente");
  let id = 1;

  if (idSalvo !== null) {
    if (!/^\d+$/.test(idSalvo)) throw new Error("ID do usuário inválido.");
    id = Number(idSalvo);
  } else if (usuarioSessao !== null) {
    id = Number(JSON.parse(usuarioSessao).id);
  }

  if (!Number.isSafeInteger(id) || id < 0) {
    throw new Error("ID do usuário inválido.");
  }

  const resposta = await fetch(`${API_URL}/usuarios/${id}`);
  if (!resposta.ok) throw new Error(`Erro ${resposta.status} ao buscar o usuário ${id}`);
  const usuario = await resposta.json();
  if (Number(usuario.id) !== id) throw new Error(`Usuário ${id} não encontrado.`);

  sessionStorage.setItem("usuarioCorrente", JSON.stringify({ id: usuario.id }));
  return usuario;
}

async function carregarCategoriasCadastro() {
  const resposta = await fetch(`${API_URL}/categorias`);
  if (!resposta.ok) throw new Error(`Erro ${resposta.status} ao buscar categorias`);
  const categorias = await resposta.json();
  campoCategoria.replaceChildren();
  categorias.forEach(categoria => {
    const opcao = document.createElement("option");
    opcao.value = categoria.nome;
    opcao.textContent = categoria.nome;
    campoCategoria.appendChild(opcao);
  });
}

function mostrarMensagemCadastro(texto, erro = false) {
  mensagemCadastro.textContent = texto;
  mensagemCadastro.classList.toggle("form-mensagem--erro", erro);
}

async function configurarAcessoCadastro() {
  const usuario = await buscarUsuarioAtual();
  const ehAdministrador = usuario.tipo === "adm";
  linkCadastroProduto.style.display = ehAdministrador ? "flex" : "none";
  if (ehAdministrador) await carregarCategoriasCadastro();
}

function configurarCadastroProduto() {
  linkCadastroProduto.addEventListener("click", () => {
    secaoCadastroProduto.hidden = false;
    secaoCadastroProduto.scrollIntoView({ behavior: "smooth" });
    formProduto.querySelector("input[name='nome']").focus();
  });

  document.getElementById("fechar-cadastro-produto").addEventListener("click", () => {
    secaoCadastroProduto.hidden = true;
  });

  formProduto.addEventListener("submit", async evento => {
    evento.preventDefault();
    try {
      const usuario = await buscarUsuarioAtual();
      if (usuario.tipo !== "adm") {
        secaoCadastroProduto.hidden = true;
        throw new Error("Apenas o administrador pode cadastrar produtos.");
      }

      const dados = new FormData(formProduto);
      const produto = {
        nome: dados.get("nome").trim(),
        descricaoCurta: dados.get("descricaoCurta").trim(),
        descricaoCompleta: dados.get("descricaoCompleta").trim(),
        imagem: "",
        categoria: dados.get("categoria"),
        preco: Number(dados.get("preco")),
        tags: dados.get("tags").split(",").map(tag => tag.trim()).filter(Boolean),
        destaque: dados.get("destaque") === "on",
        emEstoque: dados.get("emEstoque") === "on",
        ingredientes: [],
        removiveis: [],
        extras: []
      };

      const resposta = await fetch(`${API_URL}/produtos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(produto)
      });
      if (!resposta.ok) throw new Error(`Erro ${resposta.status} ao cadastrar produto`);
      const criado = await resposta.json();
      mostrarMensagemCadastro(`Produto “${criado.nome}” cadastrado com sucesso (id ${criado.id}).`);
      formProduto.reset();
      document.querySelector("input[name='emEstoque']").checked = true;
      produtos.push(criado);
      renderizar();
      iniciarCarrosselDestaques();
    } catch (erro) {
      console.error(erro);
      mostrarMensagemCadastro(erro.message || "Não foi possível cadastrar o produto.", true);
    }
  });
}

function configurarEventos() {
  abas.forEach(aba => {
    aba.addEventListener("click", () => {
      categoriaAtiva = CATEGORIAS[aba.dataset.page];
      campoBusca.value = "";
      ativarAba(categoriaAtiva);
      renderizar();
    });
  });

  campoBusca.addEventListener("input", renderizar);

  document.getElementById("btn-exportar").addEventListener("click", () => {
    const json = JSON.stringify(gerarJSONVendas(), null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "vendas.json";
    link.click();
    URL.revokeObjectURL(link.href);
  });

  document.getElementById("btn-limpar").addEventListener("click", () => {
    pedido = [];
    salvarVendas();
    renderizar();
  });

}

function mostrarErroLista(mensagem) {
  listaProdutos.replaceChildren(criarElemento("p", "vazio erro", mensagem));
}

// Chama fetchItems() e depois renderCards()
async function init() {
  configurarEventos();
  configurarCadastroProduto();

  try {
    await configurarAcessoCadastro();
  } catch (erro) {
    console.error("Não foi possível verificar o acesso ao cadastro de produtos:", erro);
    linkCadastroProduto.style.display = "none";
  }

  try {
    produtos = await fetchItems();
  } catch (erro) {
    console.error(erro);
    mostrarErroLista("Não foi possível carregar o cardápio. Verifique se o JSON Server está rodando em " + API_URL + ".");
    return;
  }

  pedido = carregarPedido();
  atualizarResumo();
  renderCards(filterProducts());
  iniciarCarrosselDestaques();

  // Comentários são secundários: se falharem, o restante da página continua funcionando
  try {
    comentarios = await fetchComentarios();
  } catch (erro) {
    console.error(erro);
    comentarios = [];
  }
  iniciarCarrossel();
}

/* =====================================================================
   CARROSSEL DE AVALIAÇÕES (rodapé)
   Mostra até 3 comentários por vez e desliza um por um, em loop infinito.
   Para o loop ser contínuo, os 3 primeiros comentários são clonados no
   final do trilho; ao chegar neles, o trilho volta ao início sem animação.
   ===================================================================== */

const CARROSSEL_POR_VEZ = 3;        // máximo de comentários visíveis
const CARROSSEL_INTERVALO = 5000;   // ms entre cada deslize
const CARROSSEL_DURACAO = 500;      // ms da animação do deslize

function criarEstrelas(quantidade) {
  const total = Math.max(0, Math.min(5, Math.round(quantidade)));
  const caixa = criarElemento("div", "avaliacao__estrelas");
  caixa.setAttribute("role", "img");
  caixa.setAttribute("aria-label", `${total} de 5 estrelas`);
  caixa.appendChild(criarElemento("span", "", "★".repeat(total)));
  caixa.appendChild(criarElemento("span", "avaliacao__estrelas-vazias", "★".repeat(5 - total)));
  return caixa;
}

function criarCartaoAvaliacao(comentario, ehClone) {
  const cartao = criarElemento("figure", "avaliacao");
  cartao.style.margin = "0";
  if (ehClone) cartao.setAttribute("aria-hidden", "true");

  cartao.append(
    criarEstrelas(comentario.estrelas),
    criarElemento("blockquote", "avaliacao__texto", comentario.comentario),
    criarElemento("figcaption", "avaliacao__cliente", `— ${comentario.cliente}`)
  );
  // blockquote traz margens do navegador; zera para manter o layout do card
  cartao.querySelector("blockquote").style.margin = "0";
  return cartao;
}

function iniciarCarrossel() {
  const secao = document.getElementById("avaliacoes");
  const trilho = document.getElementById("avaliacoes-trilho");
  
  if (!secao || !trilho || comentarios.length === 0) {
    if (secao) secao.hidden = true;
    return;
  }

  const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duracao = reduzirMovimento ? 0 : CARROSSEL_DURACAO;
  trilho.style.transitionDuration = `${duracao}ms`;

  // Comentários originais + clones dos primeiros (para fechar o loop)
  comentarios.forEach(c => trilho.appendChild(criarCartaoAvaliacao(c, false)));
  comentarios.slice(0, CARROSSEL_POR_VEZ).forEach(c => trilho.appendChild(criarCartaoAvaliacao(c, true)));

  let indice = 0;
  let timer = null;
  let pausadoTemporariamente = false;

  // Largura de um card + espaço entre cards (medido, pois muda com a tela)
  function larguraDoPasso() {
    const gap = parseFloat(getComputedStyle(trilho).columnGap) || 0;
    return trilho.firstElementChild.getBoundingClientRect().width + gap;
  }

  function posicionar(comAnimacao) {
    trilho.classList.toggle("sem-transicao", !comAnimacao);
    trilho.style.transform = `translateX(${-indice * larguraDoPasso()}px)`;
  }

  function avancar() {
    indice += 1;
    posicionar(true);

    // Chegou nos clones: após a animação, volta ao início sem ser notado
    if (indice >= comentarios.length) {
      setTimeout(() => {
        indice = 0;
        posicionar(false);
      }, duracao + 30);
    }
  }

  function parar() {
    clearInterval(timer);
    timer = null;
  }

  function atualizarTimer() {
    parar();
    if (!pausadoTemporariamente && !document.hidden) {
      timer = setInterval(avancar, CARROSSEL_INTERVALO);
    }
  }

  // Pausa enquanto o mouse ou o foco do teclado estão sobre o carrossel
  secao.addEventListener("mouseenter", () => { pausadoTemporariamente = true; atualizarTimer(); });
  secao.addEventListener("mouseleave", () => { pausadoTemporariamente = false; atualizarTimer(); });
  secao.addEventListener("focusin", () => { pausadoTemporariamente = true; atualizarTimer(); });
  secao.addEventListener("focusout", () => { pausadoTemporariamente = false; atualizarTimer(); });
  document.addEventListener("visibilitychange", atualizarTimer);

  // Reajusta a posição quando a janela muda de tamanho
  window.addEventListener("resize", () => posicionar(false));

  posicionar(false);
  atualizarTimer();
}

// A Home carrega os dados automaticamente ao abrir a página
if (listaProdutos) init();
