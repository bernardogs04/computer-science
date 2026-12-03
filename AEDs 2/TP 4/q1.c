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

int comparar(Veiculo a, Veiculo b){
    int cmp = strcasecmp(a.modelo, b.modelo);
    if (cmp == 0){
        return a.id - b.id;
    }
    return cmp;
}

void selecaoParcial(Veiculo vetor[], int quantidade, int k){
    if (k > quantidade){
        k = quantidade;
    }
    for (int i = 0; i < k; i++){
        int menor = i;
        for (int j = i + 1; j < quantidade; j++){
            if (comparar(vetor[j], vetor[menor]) < 0){
                menor = j;
            }
        }
        Veiculo tmp = vetor[i];
        vetor[i] = vetor[menor];
        vetor[menor] = tmp;
    }
}

int main()
{
    int n = 0;
    Veiculo *veiculos = lerCsv("/tmp/veiculos.csv", &n);
    if (veiculos == NULL){
        return 1;
    }

    int k = 10;
    Veiculo *modelos = (Veiculo *)malloc(500 * sizeof(Veiculo));
    int quantidade = 0;
    int id;

    while (scanf("%d", &id) == 1 && id != -1)
    {
        for (int i = 0; i < n; i++)
        {
            if (veiculos[i].id == id && quantidade < 500)
            {
                modelos[quantidade] = veiculos[i];
                quantidade++;
            }
        }
    }

    selecaoParcial(modelos, quantidade, k);

    if (k > quantidade){
        k = quantidade;
    }
    char resposta[2000];
    for (int i = 0; i < k; i++){
        formatVeiculo(&modelos[i], resposta);
        printf("%s\n", resposta);
    }

    free(modelos);
    free(veiculos);
    return 0;
}
