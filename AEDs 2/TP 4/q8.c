#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdbool.h>
#include <strings.h>

typedef struct
{
    int ano;
    int mes;
    int dia;
} Data;

typedef struct
{
    int id;
    char marca[100];
    char modelo[100];
    int ano;
    char categoria[100];
    char combustivel[5][100];
    int numCombustivel;
    int cilindros;
    double cilindrada;
    char transmissao[100];
    char tracao[100];
    double consumoCidade;
    double consumoEstrada;
    double co2;
    int turbo;
    Data dataRegistro;
} Veiculo;

Data parseData(char *a)
{
    Data data;
    data.ano = 0;
    data.mes = 0;
    data.dia = 0;
    sscanf(a, "%d-%d-%d", &data.ano, &data.mes, &data.dia);
    return data;
}

void formatData(Data d, char *resposta)
{
    sprintf(resposta, "%02d/%02d/%04d", d.dia, d.mes, d.ano);
}

Veiculo *parseVeiculo(char *s)
{

    Veiculo *carro = (Veiculo *)malloc(sizeof(Veiculo));
    if (carro == NULL)
        return NULL;

    char *dados;

    dados = strtok(s, ",");
    sscanf(dados, "%d", &carro->id);

    dados = strtok(NULL, ",");
    sprintf(carro->marca, "%s", dados);

    dados = strtok(NULL, ",");
    sprintf(carro->modelo, "%s", dados);

    dados = strtok(NULL, ",");
    sscanf(dados, "%d", &carro->ano);

    dados = strtok(NULL, ",");
    sprintf(carro->categoria, "%s", dados);

    dados = strtok(NULL, ",");
    char combTemp[100];
    sprintf(combTemp, "%s", dados);

    dados = strtok(NULL, ",");
    sscanf(dados, "%d", &carro->cilindros);

    dados = strtok(NULL, ",");
    sscanf(dados, "%lf", &carro->cilindrada);

    dados = strtok(NULL, ",");
    sprintf(carro->transmissao, "%s", dados);

    dados = strtok(NULL, ",");
    sprintf(carro->tracao, "%s", dados);

    dados = strtok(NULL, ",");
    sscanf(dados, "%lf", &carro->consumoCidade);

    dados = strtok(NULL, ",");
    sscanf(dados, "%lf", &carro->consumoEstrada);

    dados = strtok(NULL, ",");
    sscanf(dados, "%lf", &carro->co2);

    dados = strtok(NULL, ",");
    if (strcmp(dados, "true") == 0)
    {
        carro->turbo = true;
    }
    else
    {
        carro->turbo = false;
    }

    dados = strtok(NULL, ",");
    dados[10] = '\0';

    carro->dataRegistro = parseData(dados);

    char *partes = strtok(combTemp, ";");
    carro->numCombustivel = 0;

    while (partes != NULL)
    {
        sprintf(carro->combustivel[carro->numCombustivel], "%s", partes);
        carro->numCombustivel++;
        partes = strtok(NULL, ";");
    }
    return carro;
}

void formatVeiculo(Veiculo *carro, char *resultado)
{

    char data[20];
    formatData(carro->dataRegistro, data);

    char combustivel[200];
    int pos = 0;

    sprintf(combustivel + pos, "[");
    pos++;

    for (int i = 0; i < carro->numCombustivel; i++)
    {
        if (i > 0)
        {
            pos += sprintf(combustivel + pos, ",%s", carro->combustivel[i]);
        }
        else
        {
            pos += sprintf(combustivel + pos, "%s", carro->combustivel[i]);
        }
    }
    pos += sprintf(combustivel + pos, "]");

    char turbo[10];
    if (carro->turbo)
    {
        sprintf(turbo, "true");
    }
    else
    {
        sprintf(turbo, "false");
    }

    sprintf(resultado, "[%d ## %s ## %s ## %d ## %s ## %s ## %d ## %.1lf ## %s ## %s ## %.2lf ## %.2lf ## %.1lf ## %s ## %s]", carro->id, carro->marca, carro->modelo, carro->ano, carro->categoria, combustivel, carro->cilindros, carro->cilindrada, carro->transmissao, carro->tracao, carro->consumoCidade, carro->consumoEstrada, carro->co2, turbo, data);
}

void limparLinha(char *linha)
{
    int i = 0;
    while (linha[i] != '\0' && linha[i] != '\n' && linha[i] != '\r')
    {
        i++;
    }
    linha[i] = '\0';
}

Veiculo *lerCsv(char *a, int *n)
{

    FILE *arquivo = fopen(a, "r");
    if (arquivo == NULL)
    {
        return NULL;
    }

    Veiculo *vrum = (Veiculo *)malloc(500 * sizeof(Veiculo));

    char linha[1024];

    if (fgets(linha, sizeof(linha), arquivo) == NULL)
    {
        fclose(arquivo);
        free(vrum);
        return NULL;
    }

    *n = 0;
    while (fgets(linha, sizeof(linha), arquivo) != NULL)
    {
        Veiculo *carro = parseVeiculo(linha);
        if (carro != NULL)
        {
            vrum[*n] = *carro;
            free(carro);
            (*n)++;
        }
    }

    fclose(arquivo);
    return vrum;
}

#define VERMELHO 1
#define PRETO 0

typedef struct No
{
    Veiculo *elemento;
    int cor;
    struct No *esq;
    struct No *dir;
} No;

No *raiz = NULL;

No *novoNo(Veiculo *x, int cor)
{
    No *novo = (No *)malloc(sizeof(No));
    novo->elemento = x;
    novo->cor = cor;
    novo->esq = NULL;
    novo->dir = NULL;
    return novo;
}

int comparar(Veiculo *a, Veiculo *b)
{
    return strcmp(a->modelo, b->modelo);
}

int existe(char *modelo)
{
    No *i = raiz;
    while (i != NULL)
    {
        int cmp = strcmp(modelo, i->elemento->modelo);
        if (cmp == 0)
        {
            return 1;
        }
        else if (cmp < 0)
        {
            i = i->esq;
        }
        else
        {
            i = i->dir;
        }
    }
    return 0;
}

No *rotacaoDir(No *no)
{
    No *noEsq = no->esq;
    no->esq = noEsq->dir;
    noEsq->dir = no;
    return noEsq;
}

No *rotacaoEsq(No *no)
{
    No *noDir = no->dir;
    no->dir = noDir->esq;
    noDir->esq = no;
    return noDir;
}

No *rotacaoDirEsq(No *no)
{
    no->dir = rotacaoDir(no->dir);
    return rotacaoEsq(no);
}

No *rotacaoEsqDir(No *no)
{
    no->esq = rotacaoEsq(no->esq);
    return rotacaoDir(no);
}

void balancear(No *bisavo, No *avo, No *pai, No *i)
{
    if (pai->cor == VERMELHO)
    {
        if (comparar(pai->elemento, avo->elemento) > 0)
        {

            if (comparar(i->elemento, pai->elemento) > 0)
            {
                avo = rotacaoEsq(avo);
            }
            else
            {
                avo = rotacaoDirEsq(avo);
            }
        }
        else
        {

            if (comparar(i->elemento, pai->elemento) < 0)
            {
                avo = rotacaoDir(avo);
            }
            else
            {
                avo = rotacaoEsqDir(avo);
            }
        }

        if (bisavo == NULL)
        {
            raiz = avo;
        }
        else if (comparar(avo->elemento, bisavo->elemento) < 0)
        {
            bisavo->esq = avo;
        }
        else
        {
            bisavo->dir = avo;
        }

        avo->cor = PRETO;
        avo->esq->cor = VERMELHO;
        avo->dir->cor = VERMELHO;
    }
}

void inserirRec(Veiculo *x, No *bisavo, No *avo, No *pai, No *i)
{
    if (i == NULL)
    {
        if (comparar(x, pai->elemento) < 0)
        {
            i = novoNo(x, VERMELHO);
            pai->esq = i;
        }
        else
        {
            i = novoNo(x, VERMELHO);
            pai->dir = i;
        }
        if (pai->cor == VERMELHO)
        {
            balancear(bisavo, avo, pai, i);
        }
    }
    else
    {

        if (i->esq != NULL && i->dir != NULL && i->esq->cor == VERMELHO && i->dir->cor == VERMELHO)
        {
            i->cor = VERMELHO;
            i->esq->cor = PRETO;
            i->dir->cor = PRETO;
            if (i == raiz)
            {
                i->cor = PRETO;
            }
            else if (pai->cor == VERMELHO)
            {
                balancear(bisavo, avo, pai, i);
            }
        }

        if (comparar(x, i->elemento) < 0)
        {
            inserirRec(x, avo, pai, i, i->esq);
        }
        else
        {
            inserirRec(x, avo, pai, i, i->dir);
        }
    }
}

void inserir(Veiculo *x)
{
    if (existe(x->modelo))
    {
        return;
    }

    if (raiz == NULL)
    {

        raiz = novoNo(x, PRETO);
    }
    else if (raiz->esq == NULL && raiz->dir == NULL)
    {

        if (comparar(x, raiz->elemento) < 0)
        {
            raiz->esq = novoNo(x, VERMELHO);
        }
        else
        {
            raiz->dir = novoNo(x, VERMELHO);
        }
    }
    else if (raiz->esq == NULL)
    {

        if (comparar(x, raiz->elemento) < 0)
        {
            raiz->esq = novoNo(x, PRETO);
        }
        else if (comparar(x, raiz->dir->elemento) < 0)
        {
            raiz->esq = novoNo(raiz->elemento, PRETO);
            raiz->elemento = x;
        }
        else
        {
            raiz->esq = novoNo(raiz->elemento, PRETO);
            raiz->elemento = raiz->dir->elemento;
            raiz->dir->elemento = x;
        }
        raiz->esq->cor = PRETO;
        raiz->dir->cor = PRETO;
    }
    else if (raiz->dir == NULL)
    {

        if (comparar(x, raiz->elemento) > 0)
        {
            raiz->dir = novoNo(x, PRETO);
        }
        else if (comparar(x, raiz->esq->elemento) > 0)
        {
            raiz->dir = novoNo(raiz->elemento, PRETO);
            raiz->elemento = x;
        }
        else
        {
            raiz->dir = novoNo(raiz->elemento, PRETO);
            raiz->elemento = raiz->esq->elemento;
            raiz->esq->elemento = x;
        }
        raiz->esq->cor = PRETO;
        raiz->dir->cor = PRETO;
    }
    else
    {

        inserirRec(x, NULL, NULL, NULL, raiz);
    }
    raiz->cor = PRETO;
}

void pesquisar(char *modelo)
{
    No *i = raiz;
    printf("raiz");
    while (i != NULL)
    {
        int cmp = strcmp(modelo, i->elemento->modelo);
        if (cmp == 0)
        {
            printf(" SIM\n");
            return;
        }
        else if (cmp < 0)
        {
            printf(" esq");
            i = i->esq;
        }
        else
        {
            printf(" dir");
            i = i->dir;
        }
    }
    printf(" NAO\n");
}

void caminharCentral(No *i)
{
    if (i != NULL)
    {
        caminharCentral(i->esq);
        char resposta[2000];
        formatVeiculo(i->elemento, resposta);
        printf("%s\n", resposta);
        caminharCentral(i->dir);
    }
}

void liberar(No *i)
{
    if (i != NULL)
    {
        liberar(i->esq);
        liberar(i->dir);
        free(i);
    }
}

int main()
{
    int n = 0;
    Veiculo *veiculos = lerCsv("/tmp/veiculos.csv", &n);
    if (veiculos == NULL)
    {
        return 1;
    }

    int id;
    while (scanf("%d", &id) == 1 && id != -1)
    {
        for (int i = 0; i < n; i++)
        {
            if (veiculos[i].id == id)
            {
                inserir(&veiculos[i]);
            }
        }
    }

    char linha[1024];
    fgets(linha, sizeof(linha), stdin);
    while (fgets(linha, sizeof(linha), stdin) != NULL)
    {
        limparLinha(linha);
        if (strcmp(linha, "FIM") == 0)
        {
            break;
        }
        if (linha[0] != '\0')
        {
            pesquisar(linha);
        }
    }

    caminharCentral(raiz);

    liberar(raiz);
    free(veiculos);
    return 0;
}
