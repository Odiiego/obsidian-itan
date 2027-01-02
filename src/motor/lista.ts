import { arredondar } from '../core/numeros';
import { avaliarQuantidade } from '../core/quantidade';
import type { CamposDaLigacao, CamposDoDesfecho, Modelo } from '../modelos';
import type { Campos, Frase, Valores } from './frase';
import { linhasDePropriedades } from './propriedades';

/** Endereço de uma linha: a posição e o texto que estava lá ao ser lida. */
export interface Linha {
	linha: number;
	texto: string;
}

export interface Subitem<S extends Campos = Campos> extends Linha {
	marcado: boolean;
	/** O "^id" do fim da linha, por onde outras notas apontam para ela. */
	id: string | null;
	valores: Valores<S>;
}

export interface Item<
	I extends Campos = Campos,
	S extends Campos = Campos,
> extends Linha {
	marcado: boolean;
	id: string | null;
	valores: Valores<I>;
	subitens: Subitem<S>[];
	/** Linhas que encerram o item; vale a última. */
	desfechos: Subitem<CamposDoDesfecho>[];
	/** Linhas que apontam para itens de outras listas. */
	ligacoes: Subitem<CamposDaLigacao>[];
}

const LINHA =
	/^(\s*)- (?:\[([ xX])\] )?(.*?)(?:\s+\^([A-Za-z0-9-]+))?\s*$/;

/** O "^id" da linha, com o espaço que o separa, ou texto vazio. */
export function sufixoDeId(texto: string): string {
	const id = LINHA.exec(texto)?.[4];
	return id ? ` ^${id}` : '';
}

/** O texto da linha sem recuo, marcador, checkbox e id. */
export const fraseDaLinha = (texto: string) => LINHA.exec(texto)?.[3] ?? texto;

/** A frase para a tela: igual à da nota, com as contas já resolvidas. */
export function fraseVisivel<C extends Campos>(
	frase: Frase<C>,
	{ texto, valores }: Linha & { valores: Valores<C> },
): string {
	const resolvidos: Record<string, unknown> = { ...valores };
	let temConta = false;
	for (const [nome, { tipo }] of Object.entries(frase.campos)) {
		const valor = resolvidos[nome];
		if (tipo !== 'quantidade' || typeof valor !== 'string') continue;
		if (/^[\d.,]+$/.test(valor)) continue;
		const resultado = arredondar(avaliarQuantidade(valor), 4);
		resolvidos[nome] = String(resultado).replace('.', ',');
		temConta = true;
	}
	const original = fraseDaLinha(texto);
	if (!temConta) return original;
	return frase.escrever(resolvidos as Valores<C>) ?? original;
}

export function largura(texto: string): number {
	const recuo = /^\s*/.exec(texto)?.[0] ?? '';
	return recuo.replace(/\t/g, '    ').length;
}

function lerLinha<C extends Campos>(
	frase: Frase<C>,
	linha: number,
	texto: string,
): Subitem<C> | null {
	const m = LINHA.exec(texto);
	const valores = m ? frase.ler(m[3] ?? '') : null;
	if (!m || !valores) return null;
	const marcado = m[2]?.toLowerCase() === 'x';
	return { linha, texto, marcado, id: m[4] ?? null, valores };
}

/** Linhas que não seguem o modelo são puladas e continuam intactas na nota. */
export function lerItens<I extends Campos, S extends Campos>(
	conteudo: string,
	modelo: Modelo<I, S>,
): Item<I, S>[] {
	const itens: Item<I, S>[] = [];
	let atual: Item<I, S> | null = null;
	let recuo: number | null = null;
	const inicio = linhasDePropriedades(conteudo);

	for (const [i, bruta] of conteudo.split('\n').entries()) {
		const texto = bruta.replace(/\r$/, '');
		if (i < inicio || texto.trim() === '') continue;

		if (largura(texto) === 0) {
			const lido = lerLinha(modelo.item.frase, i, texto);
			atual = lido
				? { ...lido, subitens: [], desfechos: [], ligacoes: [] }
				: null;
			recuo = null;
			if (atual) itens.push(atual);
		} else if (atual) {
			recuo ??= largura(texto);
			if (largura(texto) > recuo) continue; // anotação de um sub-item
			const ligacao =
				modelo.ligacao && lerLinha(modelo.ligacao.frase, i, texto);
			if (ligacao) {
				atual.ligacoes.push(ligacao);
				continue;
			}
			const desfecho =
				modelo.encerramento &&
				lerLinha(modelo.encerramento.frase, i, texto);
			if (desfecho) {
				atual.desfechos.push(desfecho);
				continue;
			}
			const lido = lerLinha(modelo.subitem.frase, i, texto);
			if (lido) atual.subitens.push(lido);
		}
	}
	return itens;
}
