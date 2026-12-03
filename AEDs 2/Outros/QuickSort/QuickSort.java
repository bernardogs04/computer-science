import java.util.*;


public class QuickSort{
	
	public static void quick(int[] vetor, int inicio, int fim){
		if (fim <= inicio){
			return;
		}
		int pivo = auxiliar (vetor, inicio, fim);
		quick(vetor, inicio, pivo - 1);
		quick(vetor, pivo + 1, fim);
	}

	public static int auxiliar(int[] vetor, int inicio, int fim){
		int pivo = vetor[fim];
		int i = inicio - 1;
		for (int j = inicio; j < fim; j++){
			if (vetor[j] < pivo){
				i++;
				int temp = vetor[i];
				vetor[i] = vetor [j];
				vetor[j] = temp;
			}
		}
		i++;
		int temp = vetor[i];
		vetor[i] = vetor[fim];
		vetor[fim] = temp;
		return i;
	}

	public static void quickParcial(int[] vetor, int inicio, int fim, int limite){
		if (fim <= inicio){
			return;
		}
		int pivo = auxiliarParcial (vetor, inicio, fim);
		quickParcial(vetor, inicio, pivo - 1, limite);
		if (pivo < limite - 1){
			quickParcial(vetor, pivo + 1, fim, limite);
		}
	}

	public static int auxiliarParcial(int[] vetor, int inicio, int fim){
		int pivo = vetor[fim];
		int i = inicio - 1;
		for (int j = inicio; j < fim; j++){
			if (vetor[j] < pivo){
				i++;
				int temp = vetor[i];
				vetor[i] = vetor [j];
				vetor[j] = temp;
			}
		}
		i++;
		int temp = vetor[i];
		vetor[i] = vetor[fim];
		vetor[fim] = temp;
		return i;
	}


	public static void main(String [] args){
		int vetor[] = {3, 0, 7, 8, 1, 4, 6, 9, 2, 5};
		int tamanho = vetor.length - 1;
		int vetor2[] = {3, 0, 7, 8, 1, 4, 6, 9, 2, 5};

		quick(vetor, 0, tamanho);
		for (int i = 0; i <= tamanho; i++){
			System.out.print(vetor[i] + " ");
		}

		System.out.println();

		quickParcial(vetor2, 0, tamanho, 3);
		for (int i = 0; i <= tamanho; i++){
			System.out.print(vetor2[i] + " ");
		}
	}
}
