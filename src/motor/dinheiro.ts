import { arredondar } from '../core/numeros';

/**
 * Lê um valor digitado ou gravado em reais. Aceita "3.499,90", "3499.90",
 * "R$ 1.499" e "0,5". Com um só ponto, três casas significam milhar.
 */
export function lerDinheiro(texto: string): number | null {
	const limpo = texto.trim().replace(/^R\$\s*/i, '');
	if (!/^\d[\d.,]*$/.test(limpo)) return null;

	let normal: string;
	if (limpo.includes(',')) {
		if (/^\d{1,3}(,\d{3})*\.\d+$/.test(limpo)) {
			normal = limpo.replace(/,/g, ''); // 3,499.90
		} else {
			normal = limpo.replace(/\./g, '').replace(',', '.'); // 3.499,90
		}
	} else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(limpo)) {
		normal = limpo.replace(/\./g, ''); // 1.499
	} else {
		normal = limpo;
	}

	const n = Number(normal);
	return Number.isFinite(n) ? arredondar(n, 2) : null;
}

/** Sempre "R$ 1.499,00", com espaço comum para o texto da nota ser previsível. */
export function escreverDinheiro(valor: number): string {
	const [inteiro = '0', centavos = '00'] = arredondar(valor, 2)
		.toFixed(2)
		.split('.');
	return `R$ ${inteiro.replace(/\B(?=(\d{3})+$)/g, '.')},${centavos}`;
}
