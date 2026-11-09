#include <stdio.h>

void auxiliar(int *vetor, int *esquerda, int *direita, int esq, int dir);

void mergesort(int *vetor, int tamanho){
	if (tamanho <= 1){
		return;
	}
	int meio = tamanho/2;
	int esquerda[tamanho/2];
	int direita[tamanho/meio];

	for (int i = 0, j = 0; i < tamanho; i++){
		if (i < meio){
			esquerda[i] = vetor[i];
		}
		else{
			direita[j] = vetor[i];
			j++;
		}
	}
	mergesort(esquerda, meio);
	mergesort(direita, tamanho - meio);
	auxiliar(vetor, esquerda, direita, meio, (tamanho - meio));
}

void auxiliar(int *vetor, int *esquerda, int *direita, int esq, int dir){
	int i = 0, e = 0, d = 0;

	while (e < esq && d < dir){
		if(esquerda[e] < direita[d]){
			vetor[i] = esquerda[i];
			i++;
			e++;
		}
		else{
			vetor[i] = direita[i];
			i++;
			d++;
		}
	}
	while (e < esq){
		vetor[i] = esquerda[e];
		i++;
		e++;
	}
	while (d < dir){
		vetor[i] = direita[d];
		i++;
		d++;
	}
}

int main(){
	int vetor[10] = {9, 4, 6, 2, 1, 0, 3, 5, 8, 7};
	int vetor2[10] = {9, 4, 6, 2, 1, 0, 3, 5, 8, 7};

	mergesort(vetor, 10);

	for (int i = 0; i < 10; i++){
		printf ("%d ", vetor[i]);
	}

	printf ("\n");

	for (int i = 0; i < 10; i++){
		printf ("%d ", vetor2[i]);
	}


	return 0;
}
