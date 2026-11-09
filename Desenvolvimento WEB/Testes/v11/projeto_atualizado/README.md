# Semana 13 - Atividade Prática

Nessa etapa, você irá evoluir o projeto do semestre, montando o ambiente de desenvolvimento mais completo, típico de projetos profissionais. Nesse processo, vamos utilizar um **servidor backend simulado** com o JSON Server que fornece uma APIs RESTful a partir de um arquivo JSON.

Para esse projeto, além de mudarmos o JSON para o JSON Server, vamos permitir o cadastro e alteração de dados da entidade principal (CRUD).

## Informações do trabalho

- Nome: Bernardo Gabriel de Oliveira Fonseca Saldanha
- Matricula: 809872
- Proposta de projeto escolhida: Cardápio digital (catálogo online) para a lanchonete/restaurante "Trio Parada Dura", especializada em carnes grelhadas.
- Breve descrição sobre seu projeto: Aplicação web que apresenta o cardápio do restaurante em cards com imagem, nome, descrição curta, categoria e preço. Os produtos são organizados em Pratos Principais, Lanches, Sobremesas e Bebidas, com busca e filtro por categoria. A Home exibe os itens em destaque e um carrossel de avaliações de clientes, além de permitir montar um pedido personalizado (remover ingredientes, adicionar extras e escolher o ponto da carne). Cada item tem uma página de detalhes com descrição completa, ingredientes e tags. Os dados ficam em um arquivo db.json servido pelo JSON Server e são consumidos via Fetch API. Há dois tipos de usuário: o ADM (id 0), que pode cadastrar novos produtos no cardápio, e o Cliente (id 1), que só visualiza e monta pedidos.

**Registros do trabalho**

<< DADOS DO DB.JSON (ENTIDADE PRINCIPAL E SECUNDÁRIA) >>

```json
{
      "id": 6,
      "nome": "Sanduíche de Picanha",
      "descricaoCurta": "Fatias de picanha grelhada, queijo, rúcula e maionese defumada.",
      "descricaoCompleta": "Fatias de picanha grelhada empilhadas em pão fresco, com queijo, rúcula e maionese defumada. O contraste entre o frescor da rúcula e a carne suculenta faz dele um dos lanches mais pedidos. Você escolhe o ponto da carne.",
      "imagem": "assets/images/sanduiche-de-picanha.jpg",
      "categoria": "Lanches",
      "preco": 42.9,
      "tags": [
        "sanduíche",
        "lanche",
        "picanha",
        "defumado"
      ],
      "destaque": false,
      "emEstoque": true,
      "ingredientes": [
        "Picanha",
        "Queijo",
        "Rúcula",
        "Maionese Defumada"
      ],
      "removiveis": [
        "Queijo",
        "Rúcula",
        "Maionese Defumada"
      ],
      "extras": [
        {
          "nome": "Ovo frito",
          "preco": 3
        },
        {
          "nome": "Bacon",
          "preco": 6
        },
        {
          "nome": "Queijo extra",
          "preco": 2
        },
        {
          "nome": "Maionese Defumada extra",
          "preco": 3
        }
      ],
      "opcoesProduto": [
        "Mal passado",
        "Ao ponto",
        "Bem passado"
      ]
    },
```

<< COLOQUE A IMAGEM DA HOME AQUI >>
![alt text](image-1.png)

<< COLOQUE A IMAGEM DA TELA DE DETALHES AQUI >>
![alt text](image.png)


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
