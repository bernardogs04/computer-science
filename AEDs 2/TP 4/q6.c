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

typedef struct No
{
    Veiculo *elemento;
    struct No *esq;
    struct No *dir;
} No;

No *raiz = NULL;

No *novoNo(Veiculo *x)
{
    No *novo = (No *)malloc(sizeof(No));
    novo->elemento = x;
    novo->esq = NULL;
    novo->dir = NULL;
    return novo;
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

No *inserirRec(Veiculo *x, No *i)
{
    if (i == NULL)
    {
        i = novoNo(x);
    }
    else if (strcmp(x->modelo, i->elemento->modelo) < 0)
    {
        i->esq = inserirRec(x, i->esq);
    }
    else
    {
        i->dir = inserirRec(x, i->dir);
    }
    return i;
}

void inserir(Veiculo *x)
{
    if (existe(x->modelo) == 0)
    {
        raiz = inserirRec(x, raiz);
    }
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
