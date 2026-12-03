// esse arquivo tem o que é usado em várias páginas, por isso ele é carregado em todas

// endereço do json-server
const API_URL = "http://localhost:3000";

// transforma 89.9 em "R$ 89,90"
function formatarPreco(valor) {
  return "R$ " + Number(valor).toFixed(2).replace(".", ",");
}

// busca dados no servidor e devolve já pronto pra usar. se der erro, avisa
async function buscarJSON(url) {
  const resposta = await fetch(url);
  if (!resposta.ok) {
    throw new Error("Erro " + resposta.status);
  }
  return resposta.json();
}

// manda dados pro servidor. o metodo pode ser "POST" (criar) ou "PATCH" (alterar)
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

// diz se o usuário é o admin (id 0). não tem login, então pra testar
// digite no console do navegador e recarregue a página:
//   localStorage.setItem("usuarioId", 0)   -> vira admin
//   localStorage.setItem("usuarioId", 1)   -> vira cliente
function ehAdmin() {
  return localStorage.getItem("usuarioId") === "0";
}

function ehCliente() {
  return localStorage.getItem("usuarioId") === "1";
}

// mostra a mensagem de acesso restrito nas páginas que só o admin pode ver
function mostrarAcessoRestrito(texto) {
  const status = document.getElementById("acesso-status");
  status.className = "mensagem-erro";
  status.innerHTML = `<h2>Acesso restrito</h2><p>${texto}</p>`;
}
