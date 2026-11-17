// Código usado por todas as páginas

const API_URL = "http://localhost:3000";

// 89.9 -> "R$ 89,90"
function formatarPreco(valor) {
  return "R$ " + Number(valor).toFixed(2).replace(".", ",");
}

// Busca dados no servidor (GET) e devolve o JSON
async function buscarJSON(url) {
  const resposta = await fetch(url);
  if (!resposta.ok) {
    throw new Error("Erro " + resposta.status);
  }
  return resposta.json();
}

// Envia dados para o servidor (POST ou PATCH) e devolve o JSON
async function enviarJSON(url, metodo, dados) {
  const resposta = await fetch(url, {
    method: metodo,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dados)
  });
  if (!resposta.ok) {
    throw new Error("Erro " + resposta.status);
  }
  return resposta.json();
}

// Usuário 0 = administrador, qualquer outro = cliente.
// Para testar como ADM, digite no console do navegador:
//   localStorage.setItem("usuarioId", 0); location.reload();
// Para voltar a ser cliente:
//   localStorage.setItem("usuarioId", 1); location.reload();
function ehAdmin() {
  return localStorage.getItem("usuarioId") === "0";
}

// Mostra a mensagem de "Acesso restrito" (usada nas páginas só do ADM)
function mostrarAcessoRestrito(texto) {
  const status = document.getElementById("acesso-status");
  status.className = "mensagem-erro";
  status.innerHTML = `<h2>Acesso restrito</h2><p>${texto}</p>`;
}
