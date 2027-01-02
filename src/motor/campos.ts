import { escreverDinheiro, lerDinheiro } from './dinheiro';

export interface Link {
	titulo: string;
	/** null quando a pessoa anotou só o nome, sem endereço. */
	url: string | null;
}

/** Um item de outra nota: "[[Livros para comprar#^duna]]". */
export interface Referencia {
	nota: string;
	id: string;
}

/** O valor que cada tipo de campo guarda na memória. */
export interface ValorPorTipo {
	texto: string;
	/** Expressão como "500", "0,5" ou "12x30"; quem calcula é avaliarQuantidade. */
	quantidade: string;
	inteiro: number;
	dinheiro: number;
	/** ISO, "2026-12-31". Na nota aparece como "31/12/2026". */
	data: string;
	link: Link;
	referencia: Referencia;
}

export type TipoCampo = keyof ValorPorTipo;

interface Conversor<T> {
	/** Trecho de regex, sem grupos de captura. */
	padrao: string;
	ler(texto: string): T | null;
	/** null quando o valor não pode ser gravado. */
	escrever(valor: T): string | null;
}

const umaLinha = (texto: string) => texto.replace(/\s+/g, ' ').trim();

const NUMERO = '\\d+(?:[.,]\\d+)?';
// a barra aparece quando um editor de Markdown protege o asterisco: 12\*30
const QUANTIDADE = `${NUMERO}(?:\\\\?[-+*xX/]${NUMERO})?`;
const QUANTIDADE_INTEIRA = new RegExp(`^${QUANTIDADE}$`);

function dataExiste(ano: number, mes: number, dia: number): boolean {
	const d = new Date(Date.UTC(ano, mes - 1, dia));
	return d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia;
}

function trocarData(
	texto: string,
	formato: RegExp,
	montar: (ano: string, mes: string, dia: string) => string,
): string | null {
	const g = formato.exec(texto)?.groups;
	if (!g?.ano || !g.mes || !g.dia) return null;
	if (!dataExiste(Number(g.ano), Number(g.mes), Number(g.dia))) return null;
	return montar(g.ano, g.mes, g.dia);
}

export const conversores: { [T in TipoCampo]: Conversor<ValorPorTipo[T]> } = {
	texto: {
		padrao: '.+?',
		ler: (t) => t.trim() || null,
		escrever: (v) => umaLinha(v) || null,
	},
	quantidade: {
		padrao: QUANTIDADE,
		ler: (t) => t.replace('\\', ''),
		escrever: (v) => {
			// sem espaços, para a conta não se misturar com o nome; e com "x",
			// porque asterisco é itálico em Markdown
			const t = v.replace(/[\s\\]+/g, '').replace(/[*X]/, 'x');
			if (!QUANTIDADE_INTEIRA.test(t) || /^0+([.,]0+)?$/.test(t)) {
				return null;
			}
			return t;
		},
	},
	inteiro: {
		padrao: '\\d+',
		ler: (t) => Number(t),
		escrever: (v) => (Number.isInteger(v) && v >= 0 ? String(v) : null),
	},
	dinheiro: {
		padrao: 'R\\$\\s*\\d[\\d.,]*',
		ler: lerDinheiro,
		escrever: (v) =>
			Number.isFinite(v) && v >= 0 ? escreverDinheiro(v) : null,
	},
	data: {
		padrao: '\\d{2}/\\d{2}/\\d{4}',
		ler: (t) =>
			trocarData(
				t,
				/^(?<dia>\d{2})\/(?<mes>\d{2})\/(?<ano>\d{4})$/,
				(ano, mes, dia) => `${ano}-${mes}-${dia}`,
			),
		escrever: (v) =>
			trocarData(
				v,
				/^(?<ano>\d{4})-(?<mes>\d{2})-(?<dia>\d{2})$/,
				(ano, mes, dia) => `${dia}/${mes}/${ano}`,
			),
	},
	link: {
		padrao: '(?:\\[[^\\]]*\\]\\(\\S+?\\)|.+?)',
		ler: (t) => {
			const m = /^\[([^\]]*)\]\((\S+)\)$/.exec(t);
			return m
				? { titulo: m[1] ?? '', url: m[2] ?? '' }
				: { titulo: t.trim(), url: null };
		},
		escrever: ({ titulo, url }) => {
			// colchetes quebrariam o link; espaços e parênteses, o endereço
			const limpo = umaLinha(titulo.replace(/[[\]]/g, ''));
			if (limpo === '') return null;
			if (url === null) return limpo;
			const endereco = url
				.trim()
				.replace(/\s/g, '%20')
				.replace(/\(/g, '%28')
				.replace(/\)/g, '%29');
			return endereco === '' ? null : `[${limpo}](${endereco})`;
		},
	},
	referencia: {
		padrao: '\\[\\[[^\\]|#^]+#\\^[A-Za-z0-9-]+(?:\\|[^\\]]*)?\\]\\]',
		ler: (t) => {
			const m = /^\[\[([^\]|#^]+)#\^([A-Za-z0-9-]+)/.exec(t);
			return m?.[1] && m[2] ? { nota: m[1], id: m[2] } : null;
		},
		escrever: ({ nota, id }) =>
			/^[^[\]|#^\n]+$/.test(nota) && /^[A-Za-z0-9-]+$/.test(id)
				? `[[${nota}#^${id}]]`
				: null,
	},
};
