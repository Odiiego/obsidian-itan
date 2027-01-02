import { conversores, type TipoCampo, type ValorPorTipo } from './campos';

export interface Campo {
	tipo: TipoCampo;
	opcional?: true;
	/** O texto só pode ser um destes. */
	opcoes?: readonly string[];
}

export type Campos = Record<string, Campo>;

export type Valores<C extends Campos = Campos> = {
	[K in keyof C]: 'opcional' extends keyof C[K]
		? ValorPorTipo[C[K]['tipo']] | null
		: ValorPorTipo[C[K]['tipo']];
};

export interface Frase<C extends Campos = Campos> {
	campos: C;
	ler(texto: string): Valores<C> | null;
	/** null quando falta um campo obrigatório ou um valor é inválido. */
	escrever(valores: Valores<C>): string | null;
}

interface Trecho {
	opcional: boolean;
	texto: string;
}

const CAMPO = /\{(\w+)\}/g;

function separarTrechos(molde: string): Trecho[] {
	return [...molde.matchAll(/\[([^\]]*)\]|([^[]+)/g)].map((m) => ({
		opcional: m[1] !== undefined,
		texto: m[1] ?? m[2] ?? '',
	}));
}

const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function padraoDoCampo({ tipo, opcoes }: Campo): string {
	return opcoes
		? `(?:${opcoes.map(escapar).join('|')})`
		: conversores[tipo].padrao;
}

function escreverCampo(campo: Campo, valor: unknown): string | null {
	if (campo.opcoes && !campo.opcoes.includes(valor as string)) return null;
	// quem garante o par tipo/valor é Valores<C>, na assinatura pública
	const conversor = conversores[campo.tipo] as {
		escrever(v: unknown): string | null;
	};
	return conversor.escrever(valor);
}

const vazio = (v: unknown) => v === null || v === undefined || v === '';

/**
 * Cria uma frase que sabe se escrever e se ler a partir de um molde:
 * "{qtd} {nome}[ por {preco}]". O que está entre colchetes some quando o
 * campo está vazio.
 */
export function criarFrase<const C extends Campos>(
	molde: string,
	campos: C,
): Frase<C> {
	const trechos = separarTrechos(molde);
	const ordem: string[] = [];

	const padrao = trechos
		.map(({ opcional, texto }) => {
			let saida = '';
			let fim = 0;
			for (const m of texto.matchAll(CAMPO)) {
				const nome = m[1] ?? '';
				const campo = campos[nome];
				if (!campo) throw new Error(`Campo sem definição: ${nome}`);
				if ((campo.opcional ?? false) !== opcional) {
					throw new Error(`Campo opcional sem colchetes: ${nome}`);
				}
				ordem.push(nome);
				saida += escapar(texto.slice(fim, m.index));
				saida += `(${padraoDoCampo(campo)})`;
				fim = m.index + m[0].length;
			}
			saida += escapar(texto.slice(fim));
			return opcional ? `(?:${saida})?` : saida;
		})
		.join('');
	const regex = new RegExp(`^${padrao}$`);

	for (const nome of Object.keys(campos)) {
		if (!ordem.includes(nome)) throw new Error(`Campo fora do molde: ${nome}`);
	}

	return {
		campos,

		ler(texto) {
			const m = regex.exec(texto.trim());
			if (!m) return null;
			const valores: Record<string, unknown> = {};
			for (const [i, nome] of ordem.entries()) {
				const campo = campos[nome];
				const bruto = m[i + 1];
				if (!campo) return null;
				if (bruto === undefined) {
					valores[nome] = null;
					continue;
				}
				const valor = conversores[campo.tipo].ler(bruto);
				if (valor === null) return null;
				valores[nome] = valor;
			}
			return valores as Valores<C>;
		},

		escrever(valores) {
			let saida = '';
			for (const { opcional, texto } of trechos) {
				const nomes = [...texto.matchAll(CAMPO)].map((m) => m[1] ?? '');
				if (opcional && nomes.some((n) => vazio(valores[n]))) continue;

				let invalido = false;
				saida += texto.replace(CAMPO, (_, nome: string) => {
					const campo = campos[nome];
					const valor = valores[nome];
					const escrito =
						campo && !vazio(valor)
							? escreverCampo(campo, valor)
							: null;
					if (escrito === null) invalido = true;
					return escrito ?? '';
				});
				if (invalido) return null;
			}
			return saida;
		},
	};
}
