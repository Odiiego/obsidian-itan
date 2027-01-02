import { hoje } from '../core/datas';
import { conversores, type Link, type TipoCampo } from './campos';
import { escreverDinheiro, lerDinheiro } from './dinheiro';
import type { Campos, Valores } from './frase';

/** O que está digitado no formulário. O endereço de um link tem chave própria. */
export type Rascunho = Record<string, string>;

export const chaveDoEndereco = (campo: string) => `${campo}.url`;

export type Leitura<C extends Campos> =
	| { valores: Valores<C> }
	| { chaveInvalida: string };

export function enderecoValido(texto: string): boolean {
	try {
		return ['http:', 'https:'].includes(new URL(texto).protocol);
	} catch {
		return false;
	}
}

function paraTexto(tipo: TipoCampo, valor: unknown): string {
	if (typeof valor === 'string') return valor;
	if (typeof valor !== 'number') return '';
	return tipo === 'dinheiro'
		? escreverDinheiro(valor).replace('R$ ', '')
		: String(valor);
}

/**
 * Formulário novo ou preenchido para edição. A data de um formulário novo fica
 * de fora até a pessoa mexer nela: assim vale o dia de hoje na hora de gravar,
 * mesmo que a nota esteja aberta desde ontem.
 */
export function criarRascunho<C extends Campos>(
	campos: C,
	valores: Valores<C> | null = null,
	iniciais: Rascunho = {},
): Rascunho {
	const rascunho: Rascunho = {};
	for (const [nome, { tipo }] of Object.entries(campos)) {
		const valor: unknown = valores?.[nome];
		if (tipo === 'link') {
			const link = valor as Link | undefined;
			rascunho[nome] = link?.titulo ?? '';
			rascunho[chaveDoEndereco(nome)] = link?.url ?? '';
		} else if (valores) {
			rascunho[nome] = paraTexto(tipo, valor);
		} else if (tipo !== 'data') {
			rascunho[nome] = iniciais[nome] ?? '';
		}
	}
	return rascunho;
}

function lerCampo(tipo: TipoCampo, texto: string): unknown {
	switch (tipo) {
		case 'dinheiro':
			return lerDinheiro(texto);
		case 'inteiro':
			return /^\d+$/.test(texto) ? Number(texto) : null;
		case 'quantidade':
			return conversores.quantidade.escrever(texto);
		case 'data':
			return conversores.data.escrever(texto) === null ? null : texto;
		default:
			return texto;
	}
}

export function lerRascunho<C extends Campos>(
	campos: C,
	rascunho: Rascunho,
	dia = hoje(),
): Leitura<C> {
	const valores: Record<string, unknown> = {};
	for (const [nome, { tipo, opcional }] of Object.entries(campos)) {
		const padrao = tipo === 'data' ? dia : '';
		const texto = (rascunho[nome] ?? padrao).trim();

		if (tipo === 'link') {
			const chave = chaveDoEndereco(nome);
			const url = (rascunho[chave] ?? '').trim();
			if (url !== '' && !enderecoValido(url)) {
				return { chaveInvalida: chave };
			}
			// sem título, o site já identifica o link
			const titulo =
				texto ||
				(url && new URL(url).hostname.replace(/^www\./, ''));
			if (!titulo) return { chaveInvalida: nome };
			valores[nome] = { titulo, url: url || null };
			continue;
		}

		const valor = texto === '' ? null : lerCampo(tipo, texto);
		if (valor === null && !(opcional && texto === '')) {
			return { chaveInvalida: nome };
		}
		valores[nome] = valor;
	}
	return { valores: valores as Valores<C> };
}
