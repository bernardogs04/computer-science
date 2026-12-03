class Celula {
    int elemento;
    Celula sup;
    Celula inf;
    Celula prox;
    Celula ant;

    Celula(int elemento) {
        this.elemento = elemento;
    }
}

class Matriz {
    private final int linha;
    private final int coluna;
    private final Celula inicio;

    Matriz(int linha, int coluna) {
        if (linha <= 0 || coluna <= 0) {
            throw new IllegalArgumentException("A matriz deve ter dimensoes positivas.");
        }

        this.linha = linha;
        this.coluna = coluna;
        this.inicio = new Celula(0);

        Celula primeiraDaLinha = inicio;
        int elemento = 1;

        for (int l = 0; l < linha; l++) {
            Celula atual = primeiraDaLinha;
            Celula acima = atual.sup;

            for (int c = 0; c < coluna; c++) {
                if (c > 0) {
                    atual.prox = new Celula(elemento++);
                    atual.prox.ant = atual;
                    atual = atual.prox;
                    if (l > 0) {
                        acima = acima.prox;
                        atual.sup = acima;
                        acima.inf = atual;
                    }
                }
            }

            if (l + 1 < linha) {
                primeiraDaLinha.inf = new Celula(elemento++);
                primeiraDaLinha.inf.sup = primeiraDaLinha;
                primeiraDaLinha = primeiraDaLinha.inf;
            }
        }
    }

    void caracol() {
        Celula primeiraDaLinha = inicio;

        for (int l = 0; l < linha; l++) {
            Celula atual = primeiraDaLinha;
            boolean esquerda = l % 2 == 0;

            if (esquerda) {
                while (atual.prox != null) {
                    atual = atual.prox;
                }
            }

            for (int c = 0; c < coluna; c++) {
                System.out.println(atual.elemento);
                atual = esquerda ? atual.ant : atual.prox;
            }

            primeiraDaLinha = primeiraDaLinha.inf;
        }
    }

    void invertido() {
        Celula primeiraDaLinha = inicio;

        for (int l = 0; l < linha; l++) {
            Celula atual = primeiraDaLinha;
            while (atual.prox != null) {
                atual = atual.prox;
            }

            for (int c = 0; c < coluna; c++) {
                System.out.println(atual.elemento);
                atual = atual.ant;
            }

            primeiraDaLinha = primeiraDaLinha.inf;
        }
    }
}

public class Atividade30do9 {
    public static void main(String[] args) {
    }
}
