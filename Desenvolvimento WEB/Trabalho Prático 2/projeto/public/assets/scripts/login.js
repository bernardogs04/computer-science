const LOGIN_URL = "login.html";
const apiUrl = "/usuarios";

let db_usuarios = [];
let usuarioCorrente = {};

async function initLoginApp() {
    const usuarioCorrenteJSON = sessionStorage.getItem("usuarioCorrente");
    if (usuarioCorrenteJSON) {
        usuarioCorrente = JSON.parse(usuarioCorrenteJSON);
    }

    try {
        const response = await fetch(apiUrl);
        if (!response.ok) {
            throw new Error("Erro " + response.status);
        }
        db_usuarios = await response.json();
    } catch (error) {
        console.error("Erro ao ler usuários via JSON Server:", error);
    }
}

async function loginUser(login, senha) {
    try {
        const response = await fetch(apiUrl);
        if (!response.ok) {
            throw new Error("Erro " + response.status);
        }
        db_usuarios = await response.json();
    } catch (error) {
        console.error("Erro ao buscar usuários:", error);
        return false;
    }

    const usuario = db_usuarios.find(item =>
        item.login === login && item.senha === senha
    );

    if (!usuario) {
        return false;
    }

    usuarioCorrente = {
        id: usuario.id,
        login: usuario.login,
        nome: usuario.nome,
        perfil: usuario.perfil
    };

    sessionStorage.setItem("usuarioCorrente", JSON.stringify(usuarioCorrente));
    localStorage.setItem("usuarioId", String(usuario.id));
    return true;
}

function logoutUser() {
    usuarioCorrente = {};
    sessionStorage.removeItem("usuarioCorrente");
    localStorage.removeItem("usuarioId");
    window.location.href = LOGIN_URL;
}

initLoginApp();