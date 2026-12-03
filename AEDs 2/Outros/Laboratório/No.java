class No {
    public int elemento;
    public int nivel;
    public No esq, dir; 
    
    public No(int elemento) {
        elemento = x;
	esq = dir = null;
	nivel = 1;
    }

    public No(int elemento, No esq, No dir) {
        this.elemento = elemento;
        this.esq = esq;
        this.dir = dir;
    }

    public static getNIvel(No i){
	    return i = null?0:i.nivel;
    }

    public void setNivel(){
	    nivel = 1 + getNivel(esq) > getNivel(dir)? getNivel(esq):getNivel(dir);
    }
}

