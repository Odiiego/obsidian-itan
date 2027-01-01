import { arredondar } from '../core/numeros';
import { avaliarQuantidade } from '../core/quantidade';
import type { Modelo } from '../modelos';
import type { Campos, Frase, Valores } from './frase';
import { linhasDePropriedades } from './propriedades';

/** Endereço de uma linha: a posição e o texto que estava lá ao ser lida. */
export interface Linha {
	linha: number;
	texto: string;
}

export interface Subitem<S extends Campos = Campos> extends Linha {
	marcado: boolean;
	valores: Valores<S>;
}

export interface Item<
	I extends Campos = Campos,
	S extends Campos = Campos,
> extends Linha {
	marcado: boolean;
	valores: Valores<I>;
	subitens: Subitem<S>[];
}

const LINHA = /^(\s*)- (?:\[([ xX])\] )?(.*)$/;

/** O texto da linha sem recuo, marcador e checkbox. */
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
	return { linha, texto, marcado: m[2]?.toLowerCase() === 'x', valores };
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
			atual = lido ? { ...lido, subitens: [] } : null;
			recuo = null;
			if (atual) itens.push(atual);
		} else if (atual) {
			recuo ??= largura(texto);
			if (largura(texto) > recuo) continue; // anotação de um sub-item
			const lido = lerLinha(modelo.subitem.frase, i, texto);
			if (lido) atual.subitens.push(lido);
		}
	}
	return itens;
}
