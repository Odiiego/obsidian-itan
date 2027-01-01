import { buscarModelo, type Modelo } from '../modelos';

/** Propriedade que marca a nota como nossa e diz o modelo: "itan: compras". */
export const MARCADOR = 'itan';
export const VERSAO_FORMATO = 1;

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

function lerEscalar(texto: string): string {
	if (/^".*"$/.test(texto)) {
		try {
			return String(JSON.parse(texto));
		} catch {
			return texto.slice(1, -1);
		}
	}
	return texto.replace(/^'(.*)'$/, '$1');
}

/** Só pares simples "chave: valor"; listas e objetos YAML ficam de fora. */
export function lerPropriedades(conteudo: string): Record<string, string> {
	const propriedades: Record<string, string> = {};
	for (const linha of (FRONTMATTER.exec(conteudo)?.[1] ?? '').split('\n')) {
		const m = /^([\w-]+):[ \t]+(.+?)\s*$/.exec(linha);
		if (!m?.[1] || !m[2]) continue;
		propriedades[m[1]] = lerEscalar(m[2]);
	}
	return propriedades;
}

export function modeloDaNota(conteudo: string): Modelo | null {
	return buscarModelo(lerPropriedades(conteudo)[MARCADOR]);
}

/** Quantas linhas as propriedades ocupam no começo da nota. */
export function linhasDePropriedades(conteudo: string): number {
	const bloco = FRONTMATTER.exec(conteudo)?.[0];
	return bloco ? bloco.trimEnd().split('\n').length : 0;
}

export type PropriedadeEditavel = 'assunto' | 'local' | 'data';
/** A data vai em ISO, "2026-12-31". */
export type DadosDaNota = Partial<Record<PropriedadeEditavel, string>>;

// JSON entre aspas também é YAML válido e protege ":" e "#"
const escreverPropriedade = (chave: PropriedadeEditavel, valor: string) =>
	`${chave}: ${chave === 'data' ? valor : JSON.stringify(valor)}`;

const EDITAVEIS: readonly PropriedadeEditavel[] = ['assunto', 'local', 'data'];

export function novaNota(modelo: Modelo, dados: DadosDaNota = {}): string {
	const linhas = [`${MARCADOR}: ${modelo.id}`, `versao: ${VERSAO_FORMATO}`];
	for (const chave of EDITAVEIS) {
		const valor = dados[chave]?.trim();
		if (valor) linhas.push(escreverPropriedade(chave, valor));
	}
	return `---\n${linhas.join('\n')}\n---\n`;
}

/** Troca só as propriedades informadas; valor vazio remove a propriedade. */
export function editarPropriedades(
	conteudo: string,
	dados: DadosDaNota,
): string | null {
	const total = linhasDePropriedades(conteudo);
	if (total === 0) return null;
	const linhas = conteudo.split('\n');
	const cr = linhas[0]?.endsWith('\r') ? '\r' : '';
	const bloco = linhas.slice(0, total - 1);

	for (const chave of EDITAVEIS) {
		const valor = dados[chave]?.trim();
		if (valor === undefined) continue;
		const i = bloco.findIndex((l) => l.startsWith(`${chave}:`));
		const nova = valor ? [escreverPropriedade(chave, valor) + cr] : [];
		if (i >= 0) bloco.splice(i, 1, ...nova);
		else bloco.push(...nova);
	}
	return [...bloco, ...linhas.slice(total - 1)].join('\n');
}
