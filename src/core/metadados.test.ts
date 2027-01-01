import { describe, expect, it } from 'vitest';
import { extrairMetadados, lerPreco } from './metadados';

describe('metadados', () => {
	it('lê preços em vários formatos', () => {
		expect(lerPreco('3.499,90')).toBe(3499.9);
		expect(lerPreco('3499.90')).toBe(3499.9);
		expect(lerPreco('R$ 1.499')).toBe(1499);
		expect(lerPreco('grátis')).toBeNull();
	});
	it('extrai título e preço das meta tags', () => {
		expect(
			extrairMetadados(
				`<meta property="og:title" content="TV &amp; Som"><meta content='1499.90' property='product:price:amount'>`,
			),
		).toEqual({ titulo: 'TV & Som', preco: 1499.9 });
	});
	it('ignora páginas de bloqueio contra robôs', () => {
		expect(extrairMetadados('<title>Just a moment...</title>')).toEqual({
			titulo: null,
			preco: null,
		});
	});
	it('usa o <title> e o JSON-LD como alternativa', () => {
		expect(
			extrairMetadados(
				'<title> Mesa </title><script type="application/ld+json">{"offers":{"price":"250.00"}}</script>',
			),
		).toEqual({ titulo: 'Mesa', preco: 250 });
	});
});
