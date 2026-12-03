
public class ArvoreBinaria {
	private No raiz; 	
	public ArvoreBinaria() {
		raiz = null;
	}

	public boolean pesquisar(int x) {
		return pesquisar(x, raiz);
	}

	private boolean pesquisar(int x, No i) {
		boolean resp;
		if (i == null) {
         		resp = false;
      		} 
		else if (x == i.elemento) {
         	resp = true;
      		} 
		else if (x < i.elemento) {
         	resp = pesquisar(x, i.esq);
      		} 
		else {
         	resp = pesquisar(x, i.dir);
      		}
      		return resp;
	}

	public void caminharCentral() {
		System.out.print("[ ");
		caminharCentral(raiz);
		System.out.println("]");
	}

	private void caminharCentral(No i) {
		if (i != null) {
			caminharCentral(i.esq);
			System.out.print(i.elemento + " ");
			caminharCentral(i.dir);
			}
	}


	public void inserir(int x) throws Exception {
		raiz = inserir(x, raiz);
	}

	private No inserir(int x, No i) throws Exception {
		if (i == null) {
        	i = new No(x);

      	} 
	else if (x < i.elemento) {
         	i.esq = inserir(x, i.esq);

      	} 
	else if (x > i.elemento) {
        	i.dir = inserir(x, i.dir);
	} 	
	else {
        	throw new Exception("Erro ao inserir!");
      	}
		return i;
	}

	public void inserirPai(int x) throws Exception {
      		if(raiz == null){
         	raiz = new No(x);
      		} 
      		else if(x < raiz.elemento){
		   inserirPai(x, raiz.esq, raiz);
      		}
		else if(x > raiz.elemento){
		   inserirPai(x, raiz.dir, raiz);
      		}
		else {
        	throw new Exception("Erro ao inserirPai!");
      		}
	}

	private void inserirPai(int x, No i, No pai) throws Exception {
		if (i == null) {
         		if(x < pai.elemento){
            			pai.esq = new No(x);
         		} 
	 		else {
            			pai.dir = new No(x);
         		}
      		} 
      		else if (x < i.elemento) {
         		inserirPai(x, i.esq, i);
      		}
		else if (x > i.elemento) {
         		inserirPai(x, i.dir, i);
      		}
		else {
         		throw new Exception("Erro ao inserirPai!");
      		}
	}

	public void remover(int x) throws Exception {
		raiz = remover(x, raiz);
	}

	private No remover(int x, No i) throws Exception {
		if (i == null) {
         		throw new Exception("Erro ao remover!");

      		} 
		else if (x < i.elemento) {
         		i.esq = remover(x, i.esq);
		} 
		else if (x > i.elemento) {
         		i.dir = remover(x, i.dir);
      		} 
      		else if (i.dir == null) {
         		i = i.esq;
	      	} 

	      	else if (i.esq == null) {
         		i = i.dir;
		}
		else {
         		i.esq = maiorEsq(i, i.esq);
		}

		return i;
	}

   	public int getAltura(){
      		return getAltura(raiz, 0);
   	}


   	public int getAltura(No i, int altura){
      		if(i == null){
         		altura--;
      		}
		else {
         		int alturaEsq = getAltura(i.esq, altura + 1);
         		int alturaDir = getAltura(i.dir, altura + 1);
         		altura = (alturaEsq > alturaDir) ? alturaEsq : alturaDir;
      		}
      		return altura;
   	}

    public int getRaiz() throws Exception {
	    return raiz.elemento;
    }
    public static void main(String args[]){
		arvore.inserir(10);
		arvore.inserir(5);
		arvore.inserir(15);
		arvore.inserir(3);
		arvore.inserir(7);
		arvore.inserir(20);
		arvore.inserir(1);
		arvore.inserir(14);
		
    }
}
