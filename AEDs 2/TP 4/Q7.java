import java.io.File;
import java.io.FileNotFoundException;
import java.util.Scanner;
import java.util.Locale;

class Veiculo{
	private int id;
	private String marca;
	private String modelo;
	private int ano;
	private String categoria;
	private String[] combustivel;
	private int cilindros;
	private double cilindrada;
	private String transmissao;
	private String tracao;
	private double consumoCidade;
	private double consumoEstrada;
	private double co2;
	private boolean turbo;
	private Data dataRegistro;

	public Veiculo(int id, String marca, String modelo, int ano, String categoria, String[] combustivel, int cilindros, double cilindrada, String transmissao, String tracao, double consumo_cidade, double consumo_estrada, double co2, boolean turbo, Data data_registro) {
		this.id = id;
		this.marca = marca;
		this.modelo = modelo;
		this.ano = ano;
		this.categoria = categoria;
		this.combustivel = combustivel;
		this.cilindros = cilindros;
		this.cilindrada = cilindrada;
		this.transmissao = transmissao;
		this.tracao = tracao;
		this.consumoCidade = consumo_cidade;
		this.consumoEstrada = consumo_estrada;
		this.co2 = co2;
		this.turbo = turbo;
		this.dataRegistro = data_registro;
	}

	public int getId(){
		return id;
	}
	public String getMarca(){
		return marca;
	}
	public String getModelo(){
		return modelo;
	}
	public int getAno(){
		return ano;
	}
	public String getCategoria(){
		return categoria;
	}
	public String[] getCombustivel(){
		return combustivel;
	}
	public int getCilindros(){
		return cilindros;
	}
	public double getCilindrada(){
		return cilindrada;
	}
	public String getTransmissao(){
		return transmissao;
	}
	public String getTracao(){
		return tracao;
	}
	public double getConsumoCidade(){
		return consumoCidade;
	}
	public double getConsumoEstrada(){
		return consumoEstrada;
	}
	public double getCo2(){
		return co2;
	}
	public boolean getTurbo(){
		return turbo;
	}
	public Data getDataRegistro(){
		return dataRegistro;
	}
	public void setId(int a){
		id = a;
	}
	public void setMarca(String a){
		marca = a;
	}
	public void setModelo(String a){
		modelo = a;
	}
	public void setAno(int a){
		ano = a;
	}
	public void setCategoria(String a){
		categoria = a;
	}
	public void setCombustivel(String[] a){
		combustivel = a;
	}
	public void setCilindros(int a){
		cilindros = a;
	}
	public void setCilindrada(double a){
		cilindrada = a;
	}
	public void setTransmissao(String a){
		transmissao = a;
	}
	public void setTracao(String a){
		tracao = a;
	}
	public void setConsumoCidade(double a){
		consumoCidade = a;
	}
	public void setConsumoEstrada(double a){
		consumoEstrada = a;
	}
	public void setCo2(double a){
		co2 = a;
	}
	public void setTurbo(boolean a){
		turbo = a;
	}
	public void setDataRegistro(Data a){
		dataRegistro = a;
	}

	public static Veiculo parseVeiculo(String s){
		String[] campos = s.split(",");

		int id = Integer.parseInt(campos[0]);
		String marca = campos[1];
		String modelo = campos[2];
		int ano = Integer.parseInt(campos[3]);
		String categoria = campos[4];
		String[] combustivel = campos[5].split(";");
		int cilindros = Integer.parseInt(campos[6]);
		double cilindrada = Double.parseDouble(campos[7]);
		String transmissao = campos[8];
		String tracao = campos[9];
		double consumoCidade = Double.parseDouble(campos[10]);
		double consumoEstrada = Double.parseDouble(campos[11]);
		double co2 = Double.parseDouble(campos[12]);
		boolean turbo = Boolean.parseBoolean(campos[13]);
		Data dataRegistro = Data.parseData(campos[14]);

		return new Veiculo(id, marca, modelo, ano, categoria, combustivel, cilindros, cilindrada, transmissao, tracao, consumoCidade, consumoEstrada, co2, turbo, dataRegistro);
	}

	public String format(){
		int id = getId();
		String marca = getMarca();
		String modelo = getModelo();
		int ano = getAno();
		String categoria = getCategoria();
		String[] combustivel = getCombustivel();
		int cilindros = getCilindros();
		double cilindrada = getCilindrada();
		String transmissao = getTransmissao();
		String tracao = getTracao();
		double consumoCidade = getConsumoCidade();
		double consumoEstrada = getConsumoEstrada();
		double co2 = getCo2();
		boolean turbo = getTurbo();
		Data dataRegistro = getDataRegistro();

		String combustivelStr = "[";
		for (int i = 0; i < combustivel.length; i++) {
			combustivelStr += combustivel[i];
			if (i < combustivel.length - 1) {
				combustivelStr += ",";
			}
		}
		combustivelStr += "]";

		return String.format (Locale.US,"[%d ## %s ## %s ## %d ## %s ## %s ## %d ## %.1f ## %s ## %s ## %.2f ## %.2f ## %.1f ## %b ## %s]",id, marca, modelo, ano, categoria, combustivelStr, cilindros, cilindrada, transmissao, tracao, consumoCidade, consumoEstrada, co2, turbo, dataRegistro.format());
	}
}

class Data{
	private int ano;
	private int mes;
	private int dia;

	public int getAno(){
		return ano;
	}
	public int getMes(){
		return mes;
	}
	public int getDia(){
		return dia;
	}
	public void setAno(int a){
		ano = a;
	}
	public void setMes(int a){
		mes = a;
	}
	public void setDia(int a){
		dia = a;
	}

	public static Data parseData(String s){
		String[] partes = s.split("-");
		Data data = new Data();
		data.setAno(Integer.parseInt(partes[0]));
		data.setMes(Integer.parseInt(partes[1]));
		data.setDia(Integer.parseInt(partes[2]));
		return data;
	}

	public String format(){
		return String.format("%02d/%02d/%04d", dia, mes, ano);
	}
}

class LeitorCsv{
	public static Veiculo[] ler(String caminhoArquivo){
		Veiculo[] veiculos = new Veiculo[0];

		try {
			Scanner contador = new Scanner(new File(caminhoArquivo));
			int total = 0;
			if (contador.hasNextLine()) {
				contador.nextLine();
			}
			while (contador.hasNextLine()) {
				if (contador.nextLine().length() > 0) {
					total++;
				}
			}
			contador.close();

			veiculos = new Veiculo[total];
			Scanner leitor = new Scanner(new File(caminhoArquivo));
			if (leitor.hasNextLine()) {
				leitor.nextLine();
			}
			int i = 0;
			while (leitor.hasNextLine() && i < total) {
				String linha = leitor.nextLine();
				if (linha.length() > 0) {
					veiculos[i] = Veiculo.parseVeiculo(linha);
					i++;
				}
			}
			leitor.close();
		} catch (FileNotFoundException e) {
			System.err.println("Arquivo nao encontrado: " + caminhoArquivo);
		}

		return veiculos;
	}
}

class No{
	Veiculo elemento;
	No esq;
	No dir;
	int altura;

	public No(Veiculo elemento){
		this.elemento = elemento;
		this.esq = null;
		this.dir = null;
		this.altura = 1;
	}
}

class ArvoreAVL{
	private No raiz;

	public ArvoreAVL(){
		raiz = null;
	}

	public boolean existe(String modelo){
		No i = raiz;
		while (i != null) {
			int cmp = modelo.compareTo(i.elemento.getModelo());
			if (cmp == 0) {
				return true;
			} else if (cmp < 0) {
				i = i.esq;
			} else {
				i = i.dir;
			}
		}
		return false;
	}

	private int getAltura(No i){
		if (i == null) {
			return 0;
		}
		return i.altura;
	}

	private int maior(int a, int b){
		if (a > b) {
			return a;
		}
		return b;
	}

	private void atualizarAltura(No i){
		i.altura = 1 + maior(getAltura(i.esq), getAltura(i.dir));
	}

	private No rotacaoDir(No no){
		No noEsq = no.esq;
		no.esq = noEsq.dir;
		noEsq.dir = no;
		atualizarAltura(no);
		atualizarAltura(noEsq);
		return noEsq;
	}

	private No rotacaoEsq(No no){
		No noDir = no.dir;
		no.dir = noDir.esq;
		noDir.esq = no;
		atualizarAltura(no);
		atualizarAltura(noDir);
		return noDir;
	}

	private No balancear(No no){
		atualizarAltura(no);
		int fator = getAltura(no.dir) - getAltura(no.esq);

		if (fator >= -1 && fator <= 1) {
			return no;
		}

		if (fator == 2) {
			int fatorFilho = getAltura(no.dir.dir) - getAltura(no.dir.esq);
			if (fatorFilho == -1) {
				no.dir = rotacaoDir(no.dir);
			}
			no = rotacaoEsq(no);
		} else {
			int fatorFilho = getAltura(no.esq.dir) - getAltura(no.esq.esq);
			if (fatorFilho == 1) {
				no.esq = rotacaoEsq(no.esq);
			}
			no = rotacaoDir(no);
		}
		return no;
	}

	public void inserir(Veiculo x){
		if (existe(x.getModelo()) == false) {
			raiz = inserir(x, raiz);
		}
	}

	private No inserir(Veiculo x, No i){
		if (i == null) {
			i = new No(x);
		} else if (x.getModelo().compareTo(i.elemento.getModelo()) < 0) {
			i.esq = inserir(x, i.esq);
		} else {
			i.dir = inserir(x, i.dir);
		}
		return balancear(i);
	}

	public String pesquisar(String modelo){
		String caminho = "raiz";
		No i = raiz;
		while (i != null) {
			int cmp = modelo.compareTo(i.elemento.getModelo());
			if (cmp == 0) {
				return caminho + " SIM";
			} else if (cmp < 0) {
				caminho = caminho + " esq";
				i = i.esq;
			} else {
				caminho = caminho + " dir";
				i = i.dir;
			}
		}
		return caminho + " NAO";
	}

	public void caminharCentral(){
		caminharCentral(raiz);
	}

	private void caminharCentral(No i){
		if (i != null) {
			caminharCentral(i.esq);
			System.out.println(i.elemento.format());
			caminharCentral(i.dir);
		}
	}
}

public class Q7{

	public static void main(String[] args) {

		Veiculo[] veiculos = LeitorCsv.ler("/tmp/veiculos.csv");
		Scanner scan = new Scanner(System.in);
		ArvoreAVL arvore = new ArvoreAVL();

		int id = scan.nextInt();
		while (id != -1) {
			for (int i = 0; i < veiculos.length; i++) {
				if (veiculos[i].getId() == id) {
					arvore.inserir(veiculos[i]);
				}
			}
			id = scan.nextInt();
		}
		scan.nextLine();

		while (scan.hasNextLine()) {
			String modelo = scan.nextLine().trim();
			if (modelo.equals("FIM")) {
				break;
			}
			if (modelo.length() > 0) {
				System.out.println(arvore.pesquisar(modelo));
			}
		}
		scan.close();

		arvore.caminharCentral();
	}
}
