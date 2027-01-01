export interface Metadados {
	titulo: string | null;
	preco: number | null;
}

const ENTIDADES: Record<string, string> = {
	quot: '"',
	apos: "'",
	lt: '<',
	gt: '>',
	nbsp: ' ',
	amp: '&',
};

function decodificar(texto: string): string {
	return texto.replace(
		/&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/gi,
		(todo: string, dec?: string, hex?: string, nome?: string) => {
			const codigo = dec ? Number(dec) : hex ? parseInt(hex, 16) : null;
			if (codigo !== null) {
				return Number.isInteger(codigo) && codigo <= 0x10ffff
					? String.fromCodePoint(codigo)
					: todo;
			}
			return ENTIDADES[(nome ?? '').toLowerCase()] ?? todo;
		},
	);
}

function limparTexto(texto: string | null): string | null {
	if (texto === null) return null;
	return decodificar(texto).replace(/\s+/g, ' ').trim() || null;
}

function atributo(tag: string, nome: string): string | null {
	const m = new RegExp(
		`\\s${nome}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`,
		'i',
	).exec(tag);
	return m ? (m[1] ?? m[2] ?? null) : null;
}

function meta(html: string, chave: string): string | null {
	for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
		const ids = [
			atributo(tag, 'property'),
			atributo(tag, 'name'),
			atributo(tag, 'itemprop'),
		];
		if (ids.some((id) => id?.toLowerCase() === chave))
			return atributo(tag, 'content');
	}
	return null;
}

function precoJsonLd(html: string): string | null {
	const blocos = html.matchAll(
		/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi,
	);
	for (const bloco of blocos) {
		const p = /"price"\s*:\s*"?([\d.,]+)"?/.exec(bloco[1] ?? '');
		if (p?.[1]) return p[1];
	}
	return null;
}

/** Aceita "3.499,90", "3499,90", "3499.90" e "R$ 1.499". */
export function lerPreco(texto: string): number | null {
	const limpo = texto.replace(/[^\d.,]/g, '');
	if (!/\d/.test(limpo)) return null;
	const virgula = limpo.lastIndexOf(',');
	const ponto = limpo.lastIndexOf('.');
	let normal: string;
	if (virgula >= 0 && ponto >= 0) {
		const decimal = Math.max(virgula, ponto);
		normal = `${limpo.slice(0, decimal).replace(/[.,]/g, '')}.${limpo.slice(decimal + 1)}`;
	} else if (virgula >= 0) {
		normal = limpo.replace(',', '.');
	} else if (ponto >= 0 && limpo.length - ponto - 1 === 3) {
		normal = limpo.replace(/\./g, '');
	} else {
		normal = limpo;
	}
	const n = Number(normal);
	return Number.isFinite(n) ? n : null;
}

// páginas de bloqueio contra robôs respondem com título próprio, não do produto
const BLOQUEIO =
	/^(just a moment|um momento|access denied|acesso negado|attention required|robot check|403 forbidden)/i;

export function extrairMetadados(html: string): Metadados {
	const titulo = limparTexto(
		meta(html, 'og:title') ??
			/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ??
			null,
	);
	if (titulo && BLOQUEIO.test(titulo)) return { titulo: null, preco: null };
	const bruto =
		meta(html, 'product:price:amount') ??
		meta(html, 'og:price:amount') ??
		meta(html, 'price') ??
		precoJsonLd(html);
	return { titulo, preco: bruto ? lerPreco(decodificar(bruto)) : null };
}
