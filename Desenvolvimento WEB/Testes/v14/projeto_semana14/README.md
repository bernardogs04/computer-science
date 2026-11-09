# Semana 14 - Atividade Prática

Nessa etapa, o projeto ganhou uma **apresentação dinâmica e avançada de dados**: um **dashboard de vendas** exclusivo do ADM, construído com a biblioteca **Chart.js** e alimentado pelos dados do JSON Server. Cada vez que um cliente finaliza um pedido, o atributo `vendas` dos produtos comprados é atualizado no banco e o pedido é registrado, permitindo acompanhar quantidade vendida, faturamento e os produtos mais vendidos.

## Informações do trabalho

- Nome: Bernardo Gabriel de Oliveira Fonseca Saldanha
- Matricula: 809872
- Proposta de projeto escolhida: Cardápio digital (catálogo online) para a lanchonete/restaurante "Trio Parada Dura", especializada em carnes grelhadas.
- Breve descrição sobre seu projeto: Aplicação web que apresenta o cardápio do restaurante em cards com imagem, nome, descrição curta, categoria e preço. Os produtos são organizados em Pratos Principais, Lanches, Sobremesas e Bebidas, com busca e filtro por categoria. A Home exibe os itens em destaque e um carrossel de avaliações de clientes, além de permitir montar um pedido personalizado (remover ingredientes, adicionar extras e escolher o ponto da carne) e **finalizá-lo**, o que contabiliza as vendas. Cada item tem uma página de detalhes com descrição completa, ingredientes e tags. Os dados ficam em um arquivo db.json servido pelo JSON Server e são consumidos via Fetch API. Há dois tipos de usuário: o ADM (id 0), que cadastra produtos e acessa o **dashboard de vendas**, e o Cliente (id 1), que só visualiza e monta pedidos.

## Funcionalidade dinâmica: Dashboard de vendas (Chart.js)

Página: `public/dashboard.html` (script em `public/assets/scripts/dashboard.js`). Só aparece no menu e só abre para o **ADM (id 0)**; o cliente vê a mensagem "Acesso restrito".

**O que foi implementado**

| Parte | Descrição |
|---|---|
| Novo atributo `vendas` | Todo produto do `db.json` tem `"vendas": 0`. Produtos cadastrados pelo formulário também nascem com `vendas: 0`. |
| Finalizar pedido | O botão "Finalizar pedido" da Home faz um `PATCH /produtos/:id` somando a **quantidade comprada** ao campo `vendas` de cada produto do carrinho e um `POST /pedidos` registrando o pedido (itens, total e data). Depois limpa o carrinho e mostra uma confirmação. |
| Modos de visualização | Botões **Visão geral** e **Por item** alternam entre o painel geral e a análise individual de cada produto. |
| Filtro de categoria | Pílulas com ícone (Todas, Pratos Principais, Lanches, Sobremesas, Bebidas) que filtram indicadores, gráficos e a lista de itens. |
| Tipo de gráfico | Dois botões, **Pizza** e **Barras**, trocam o estilo dos gráficos de ranking. |
| Indicadores (cards) | Total de vendas (unidades), faturamento, pedidos finalizados e ticket médio. |
| Produtos mais vendidos | Pizza ou barras (top 8 + "Outros"), com tooltip de unidades e percentual. |
| Faturamento por categoria / por dia | Gráficos de barras e de linha. |
| Ranking | Tabela com posição, produto, categoria, vendas e faturamento. |
| **Por item** | Ao escolher um produto: unidades vendidas, faturamento e pedidos do item, além de gráficos das **opções mais pedidas** (ex.: ponto da carne), **ingredientes mais removidos** e **extras mais adicionados**. Os dados vêm dos itens salvos em `/pedidos`. Gráficos sem dados (o item não tem aquela opção ou ninguém pediu ainda) não são exibidos. |
| Interatividade (eventos) | Cliques nos botões e pílulas redesenham os gráficos sem recarregar a página; os dados são buscados no JSON Server ao abrir a página e sempre que o ADM volta para a aba do dashboard. |

**Estrutura dos dados**

Produto (com o novo atributo):

```json
{
  "id": 1,
  "nome": "Picanha na Chapa",
  "categoria": "Pratos Principais",
  "preco": 89.9,
  "destaque": true,
  "emEstoque": true,
  "vendas": 3
}
```

Pedido finalizado (nova coleção `pedidos`, usada para calcular o faturamento):

```json
{
  "id": 1,
  "itens": [
    {
      "id": 1,
      "nome": "Picanha na Chapa",
      "categoria": "Pratos Principais",
      "precoBase": 89.9,
      "extras": [{ "nome": "Ovo frito", "preco": 3 }],
      "removidos": [],
      "opcoesProduto": null,
      "precoUnitario": 92.9,
      "quantidade": 2,
      "subtotal": 185.8
    }
  ],
  "totalItens": 2,
  "vendaTotal": 185.8,
  "atualizadoEm": "2026-11-05T15:00:00.000Z",
  "data": "2026-11-05T15:00:01.000Z"
}
```

**Como testar**

1. `npm install` e `npm start`, depois abra [http://localhost:3000](http://localhost:3000).
2. Como **Cliente** (padrão): adicione itens ao pedido e clique em **Finalizar pedido**. Confira em [http://localhost:3000/produtos](http://localhost:3000/produtos) o campo `vendas` e em [http://localhost:3000/pedidos](http://localhost:3000/pedidos) o pedido registrado.
3. Entre como **ADM** pelo console do navegador e abra o dashboard pelo menu "📊 Dashboard de vendas":

```js
localStorage.setItem("usuarioId", 0);
sessionStorage.setItem("usuarioCorrente", JSON.stringify({ id: 0 }));
location.reload();
```

> O dashboard carrega a biblioteca Chart.js por CDN, então é necessário ter acesso à internet.

**Registros do trabalho**

<< PRINT 1: DASHBOARD COM O PRIMEIRO CONJUNTO DE VENDAS >>
![Dashboard - dados 1](prints/dashboard-1.png)

<< PRINT 2: DASHBOARD APÓS NOVOS PEDIDOS (DADOS DIFERENTES) >>
![Dashboard - dados 2](prints/dashboard-2.png)

<< PRINT 3: DASHBOARD NO MODO "POR ITEM" (EX.: SANDUÍCHE DE PICANHA) >>
![Dashboard - por item](prints/dashboard-3.png)

<< PRINT 4 (opcional): db.json / API /produtos MOSTRANDO O CAMPO "vendas" >>
![Campo vendas no banco](prints/db-vendas.png)

<< IMAGEM DA HOME >>
![Home](prints/home.png)

<< IMAGEM DA TELA DE DETALHES >>
![Detalhes](prints/detalhes.png)

## **Orientações Gerais**

Nesse projeto você vai encontrar a seguinte estrutura base:

* **Pasta db**
  Essa pasta contem um único arquivo: `db.json`. Esse arquivo serve de banco de dados simulado e nele você deve colocar as estruturas de dados que o seu projeto manipula.
  * **OBS**: Já incluímos a estrutura de usuários como exemplo e para que você possa utlizar no seu projeto. Se precisar, faça os ajustes necessários para seu projeto.
* **Pasta public**
  Nesta pasta você deve colocar todos os arquivos do seu site (front end). Aqui vão os arquivos HTML, CSS, JavaScript, imagens, vídeos e tudo o mais que precisar para a interface do usuário.
* **Arquivo README.md**
  Este arquivo em que são colocadas as informações de quem está desenvolvendo esse projeto e os registros solicitados no enunciado da tarefa.
* **Arquivo .gitignore**
  Configuração do que deve ser ignorado pelo git evitando que seja enviado para o servidor no GitHub.
* **Arquivo package.json**
  Considerado o manifesto do projeto ou arquivo de configuração. Nesle são incluídas as informações básicas sobre o projeto (descrição, versão, palavras-chave, licença, copyright), a lista de pacotes dos quais o projeto depende tanto para desenvolvimento quanto execução, uma lista de  do projeto, scripts entre outras opções.
  * **OBS**: Esse arquivo é criado assim que o projeto é iniciado por meio do comando `npm init`.
  * **OBS2**: Esse arquivo já traz a informação de necessidade do JSONServer.
* **Pasta node_modules**
  Local onde ficam os pacotes dos quais o projeto depende. Evite enviar essa pasta para o repositório remoto. Essa pasta é reconstruída toda vez que se executa o comando `npm install`.

**Ambiente de Desenvolvimento (IMPORTANTE)**

> A partir de agora, **NÃO utilizamos mais o LiveServer/FiveServer** durante o processo de desenvolvimento. O próprio JSONServer faz o papel de servidor.

Para iniciar o JSONServer e acessar os arquivos do seu site, siga os seguintes passos:

1. Abra a pasta do projeto dentro da sua IDE (por exemplo, Visual Studio Code)
2. Abra uma janela de teminal e certifique-se que a pasta do terminal é a pasta do projeto
3. Execute o comando `npm install`
   Isso vai reconstruir a pasta node_modules e instalar todos os pacotes necessários para o nosso ambiente de desenvolvimento (Ex: JSONServer).
4. Execute o comando `npm start`
   Isso vai executar o JSONServer e permitir que você consiga acessar o seu site no navegador.
5. Para testar o projeto:
   1. **Site Front End**: abra um navegador e acesse o seu site pela seguinte URL: 
      [http://localhost:3000]()
   2. **Site Back End**: abra o navegador e acesse as informações da estrutura de usuários por meio da API REST do JSONServer a partir da seguinte URL: 
      [http://localhost:3000/usuarios](http://localhost:3000/usuarios)

Ao criar suas estruturas de dados no arquivo db.json, você poderá obter estes dados através do endereço: http://localhost:3000/SUA_ESTRUTURA, tal qual como foi feito com a estrutura de usuários. **IMPORTANTE**: Ao editar o arquivo db.json, é necessário parar e reiniciar o JSONServer.

**IMPORTANTE:** Assim como informado anteriormente, capriche na etapa pois você vai precisar dessa parte para as próximas semanas. 

**IMPORTANTE:** Você deve trabalhar:

* na pasta **`public`,** para os arquivos de front end, mantendo os arquivos **`index.html`**, **`detalhes.html`**, **`styles.css`** e **`app.js`** com estes nomes, e
* na pasta **`db`**, com o arquivo `db.json`.

Deixe todos os demais arquivos e pastas desse repositório inalterados. **PRESTE MUITA ATENÇÃO NISSO.**
