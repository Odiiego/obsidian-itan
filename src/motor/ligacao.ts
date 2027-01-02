import { links } from '../modelos';
import { adicionarItem, comId } from './edicao';
import { lerItens, sufixoDeId, type Item, type Linha } from './lista';

/** "Crônicas de Nárnia" vira "cronicas-de-narnia", como o Obsidian aceita. */
const simplificar = (nome: string): string =>
	nome
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

export const nomeDoItem = ({ valores }: Pick<Item, 'valores'>): string =>
	typeof valores.nome === 'string' ? valores.nome : '';

const mesmoNome = (a: string, b: string) =>
	a.trim().toLowerCase() === b.trim().toLowerCase();

const itemComNome = <T extends Pick<Item, 'valores'>>(
	itens: T[],
	nome: string,
): T | undefined => itens.find((i) => mesmoNome(nomeDoItem(i), nome));

export interface Alvo {
	linha: Linha;
	/** "Duna", ou "Livros › Duna | Loja A" para um link dentro do item. */
	rotulo: string;
}

/** Tudo para onde dá para apontar em uma lista: os itens e o que há neles. */
export function listarAlvos(
	itens: Item[],
	nome: string,
): { alvos: Alvo[]; sugerido: Alvo | null } {
	const procurado = simplificar(nome);
	const igual = itemComNome(itens, nome);
	const alvos: Alvo[] = [];
	const parecidos: Alvo[] = [];
	let sugerido: Alvo | null = null;

	for (const item of itens) {
		const alvo = { linha: item, rotulo: nomeDoItem(item) };
		alvos.push(alvo);
		if (item === igual) sugerido = alvo;
		for (const sub of item.subitens) {
			const titulo = tituloDoLink(sub.valores.link);
			const dentro = { linha: sub, rotulo: `${alvo.rotulo} › ${titulo}` };
			alvos.push(dentro);
			// lojas costumam juntar o próprio nome ao título do produto
			if (
				procurado !== '' &&
				`-${simplificar(titulo)}-`.includes(`-${procurado}-`)
			) {
				parecidos.push(dentro);
			}
		}
	}
	// com mais de um parecido, quem decide é a pessoa
	if (!sugerido && parecidos.length === 1) sugerido = parecidos[0] ?? null;
	return { alvos, sugerido };
}

const tituloDoLink = (link: unknown): string =>
	typeof link === 'object' && link !== null && 'titulo' in link
		? String(link.titulo)
		: '';

/**
 * Dá um id a uma linha da lista de links, que é como outra nota aponta para
 * ela: "- [ ] Duna ^duna". Sem linha, usa o item com esse nome ou cria um.
 */
export function apontarProduto(
	conteudo: string,
	nome: string,
	escolhida?: Linha,
): { conteudo: string; id: string } | null {
	let nota = conteudo;
	let linha = escolhida ?? itemComNome(lerItens(nota, links), nome);
	if (!linha) {
		const nova = adicionarItem(nota, links.item, { nome });
		if (nova === null) return null;
		nota = nova;
		linha = itemComNome(lerItens(nota, links), nome);
	}
	if (!linha) return null;

	const usados = new Set(
		[...nota.matchAll(/\s\^([A-Za-z0-9-]+)\s*$/gm)].map((m) => m[1]),
	);
	const base = simplificar(nome) || 'item';
	let id = sufixoDeId(linha.texto).trim().slice(1);
	if (id === '') {
		id = base;
		for (let n = 2; usados.has(id); n++) id = `${base}-${n}`;
	}
	const pronta = comId(nota, linha, id);
	return pronta === null ? null : { conteudo: pronta, id };
}
