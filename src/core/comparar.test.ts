import { describe, expect, it } from 'vitest';
import { calcularIndicadores } from './calcular';
import { comparar } from './comparar';
import { avaliarQuantidade } from './quantidade';
import type { Marca } from './tipos';

const marca = (linha: number, qtd: number, preco: number): Marca => ({
	linha,
	qtd,
	preco,
	nome: `M${linha}`,
	selecionado: false,
});

describe('calcularIndicadores', () => {
	it('arredonda para cima o número de embalagens', () => {
		expect(calcularIndicadores(10, marca(1, 4, 5))).toEqual({
			precoPorUnidade: 1.25,
			custoTotal: 15,
		});
	});
	it('não compra embalagem a mais por erro de ponto flutuante', () => {
		expect(calcularIndicadores(0.3, marca(1, 0.1, 2)).custoTotal).toBe(6);
	});
});

describe('comparar', () => {
	const produto = (marcas: Marca[]) => ({
		linha: 0,
		nome: 'p',
		qtd: 10,
		selecionado: false,
		marcas,
	});

	it('separa menor custo de melhor preço por unidade', () => {
		const r = comparar(produto([marca(1, 10, 10), marca(2, 50, 30)]));
		expect(r.menorCustoTotal).toEqual([1]);
		expect(r.menorPrecoPorUnidade).toEqual([2]);
	});
	it('devolve todas as marcas empatadas', () => {
		const r = comparar(produto([marca(1, 10, 10), marca(2, 10, 10)]));
		expect(r.menorCustoTotal).toEqual([1, 2]);
	});
	it('aceita produto sem marcas', () => {
		expect(comparar(produto([])).marcas).toEqual([]);
	});
});

describe('avaliarQuantidade', () => {
	it('calcula expressões com vírgula ou ponto', () => {
		expect(avaliarQuantidade('12*30')).toBe(360);
		expect(avaliarQuantidade('12x0,5')).toBe(6);
		expect(avaliarQuantidade('0.5')).toBe(0.5);
	});
});
