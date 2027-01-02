import type { Camada } from '../modelos';
import type { Campos, Frase, Valores } from './frase';
import { largura, sufixoDeId, type Item, type Linha } from './lista';

/*
 * Todas as funções devolvem a nota nova, ou null quando a edição não pode ser
 * feita com segurança: valores inválidos, ou a linha mudou desde a leitura.
 */

const PREFIXO = /^\s*- (?:\[[ xX]\] )?/;
const CAIXA = /^(\s*- )\[[ xX]\]/;

const semCr = (texto: string) => texto.replace(/\r$/, '');
const fimDeLinha = (conteudo: string) =>
	conteudo.includes('\r\n') ? '\r\n' : '\n';

/** Acha a linha mesmo que ela tenha mudado de lugar; na dúvida, desiste. */
function localizar(linhas: string[], alvo: Linha): number | null {
	if (semCr(linhas[alvo.linha] ?? '') === alvo.texto) return alvo.linha;
	const iguais = linhas.flatMap((l, i) =>
		semCr(l) === alvo.texto ? [i] : [],
	);
	return iguais.length === 1 ? (iguais[0] ?? null) : null;
}

/** Primeira linha depois do bloco: a linha e tudo que está recuado sob ela. */
function fimDoBloco(linhas: string[], inicio: number): number {
	const base = largura(linhas[inicio] ?? '');
	let fim = inicio + 1;
	for (let i = fim; i < linhas.length; i++) {
		const texto = linhas[i] ?? '';
		if (texto.trim() === '') continue;
		if (largura(texto) <= base) break;
		fim = i + 1;
	}
	return fim;
}

function trocarLinha(
	conteudo: string,
	alvo: Linha,
	trocar: (texto: string) => string,
): string | null {
	const linhas = conteudo.split('\n');
	const i = localizar(linhas, alvo);
	if (i === null) return null;
	const cr = linhas[i]?.endsWith('\r') ? '\r' : '';
	linhas[i] = trocar(alvo.texto) + cr;
	return linhas.join('\n');
}

type Escrita<C extends Campos> = Pick<Camada<C>, 'frase' | 'checkbox'>;

function novaLinha<C extends Campos>(
	camada: Escrita<C>,
	valores: Valores<C>,
): string | null {
	const frase = camada.frase.escrever(valores);
	if (frase === null) return null;
	return `- ${camada.checkbox ? '[ ] ' : ''}${frase}`;
}

export function adicionarItem<C extends Campos>(
	conteudo: string,
	camada: Escrita<C>,
	valores: Valores<C>,
): string | null {
	const linha = novaLinha(camada, valores);
	if (linha === null) return null;
	const eol = fimDeLinha(conteudo);
	const separador = conteudo === '' || conteudo.endsWith('\n') ? '' : eol;
	return conteudo + separador + linha + eol;
}

export function adicionarSubitem<C extends Campos>(
	conteudo: string,
	camada: Escrita<C>,
	item: Item,
	valores: Valores<C>,
): string | null {
	const nova = novaLinha(camada, valores);
	const linhas = conteudo.split('\n').map(semCr);
	const i = localizar(linhas, item);
	if (nova === null || i === null) return null;
	// segue o recuo que a nota já usa
	const [irma] = [...item.subitens, ...item.ligacoes, ...item.desfechos];
	const recuo = /^\s+/.exec(irma?.texto ?? '')?.[0] ?? '\t';
	linhas.splice(fimDoBloco(linhas, i), 0, recuo + nova);
	return linhas.join(fimDeLinha(conteudo));
}

export function editarLinha<C extends Campos>(
	conteudo: string,
	frase: Frase<C>,
	alvo: Linha,
	valores: Valores<C>,
): string | null {
	const nova = frase.escrever(valores);
	if (nova === null) return null;
	return trocarLinha(
		conteudo,
		alvo,
		(t) => (PREFIXO.exec(t)?.[0] ?? '- ') + nova + sufixoDeId(t),
	);
}

/** Dá à linha um "^id", se ela ainda não tem. */
export function comId(
	conteudo: string,
	alvo: Linha,
	id: string,
): string | null {
	return trocarLinha(conteudo, alvo, (t) =>
		sufixoDeId(t) ? t : `${t.trimEnd()} ^${id}`,
	);
}

const caixa = (texto: string, marcado: boolean) =>
	texto.replace(CAIXA, `$1[${marcado ? 'x' : ' '}]`);

export function marcar(
	conteudo: string,
	alvo: Linha,
	marcado: boolean,
): string | null {
	return trocarLinha(conteudo, alvo, (t) => caixa(t, marcado));
}

/** Marca um sub-item e desmarca os irmãos; null em escolhido desmarca todos. */
export function escolherSubitem(
	conteudo: string,
	item: Item,
	escolhido: Linha | null,
): string | null {
	const linhas = conteudo.split('\n');
	for (const sub of item.subitens) {
		const i = localizar(linhas, sub);
		if (i === null) return null;
		linhas[i] = caixa(linhas[i] ?? '', sub.linha === escolhido?.linha);
	}
	return linhas.join('\n');
}

/** Remove a linha com suas anotações e sub-itens. */
export function remover(conteudo: string, alvo: Linha): string | null {
	const linhas = conteudo.split('\n');
	const i = localizar(linhas, alvo);
	if (i === null) return null;
	linhas.splice(i, fimDoBloco(linhas, i) - i);
	return linhas.join('\n');
}
