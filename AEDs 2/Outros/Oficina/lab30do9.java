public int contaPalavra(String inicio, String fim){
	int resposta = 0;
	No i = raiz;
	char letra = inicio.charAt(0);
	Celula j = pesquisarArvore(letra, i);

	while (j != null){
		if (j.elemento.startsWith(inicio) && j.elemento.endsWith(fim)){
			resposta++;
		}
		j.prox;
	}

	return resposta;
}

public No pesquisarArvore(char letra, No i){
	if (letra == null){
		return 0;
	}
	if (i.elemento < letra){
		pesquisarArvore(inicio, i.esq);
	}
	if (i.elemento > letra){
		pesquisarArvore(inicio, i.dir);
	}
	else{
		return No i;
	}

}
