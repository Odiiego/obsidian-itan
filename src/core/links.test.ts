import { describe, expect, it } from 'vitest';
import { removerMarca } from './editar';
import { conteudoInicial, lerLayout } from './layout';
import {
	adicionarLink,
	alternarLinha,
	editarLink,
	haQuanto,
	parseLinks,
	totalLinks,
	urlValida,
} from './links';
import { extrairMetadados, lerPreco } from './metadados';

function pegar<T>(valor: T | undefined): T {
	if (valor === undefined) throw new Error('item esperado não existe');
	return valor;
}

const base = `---
layout: links
---
- [ ] [Notebook Dell](https://loja.com/n) (preco:: 3499,90, frete:: 49.90, visto:: 2026-12-20 10:00)
- [x] [Mouse](https://loja.com/m) (preco:: 100, frete:: 0, visto:: 2026-12-21 09:00)
- [x] [Sem preço](https://x.com/p) (visto:: 2026-12-21 09:00)`;

describe('layout', () => {
	it('lê o layout do frontmatter e assume compras sem ele', () => {
		expect(lerLayout(base)).toBe('links');
		expect(lerLayout('- [ ] 1 Arroz')).toBe('compras');
		expect(lerLayout(conteudoInicial('links'))).toBe('links');
		expect(lerLayout(conteudoInicial('compras'))).toBe('compras');
	});
});

describe('parseLinks', () => {
	it('lê preço, frete, data e checkbox', () => {
		const itens = parseLinks(base);
		expect(itens).toHaveLength(3);
		const dell = pegar(itens[0]);
		expect(dell.titulo).toBe('Notebook Dell');
		expect(dell.preco).toBe(3499.9);
		expect(dell.frete).toBe(49.9);
		expect(dell.visto).toBe('2026-12-20 10:00');
		expect(pegar(itens[1]).frete).toBe(0);
		expect(pegar(itens[1]).selecionado).toBe(true);
		expect(pegar(itens[2]).preco).toBeNull();
		expect(pegar(itens[2]).frete).toBeNull();
	});
});

describe('totalLinks', () => {
	it('soma só os marcados, com ou sem frete', () => {
		const dell = pegar(parseLinks(base)[0]);
		const marcado = alternarLinha(base, dell.linha, true);
		const itens = parseLinks(marcado);
		expect(totalLinks(itens, true)).toBe(3649.8);
		expect(totalLinks(itens, false)).toBe(3599.9);
	});
	it('item sem preço fica fora da soma', () => {
		expect(totalLinks(parseLinks(base), true)).toBe(100);
	});
});

describe('adicionar, editar e remover', () => {
	const ref = new Date(2026, 11, 22, 14, 30);

	it('adiciona mantendo o layout e gravando a data', () => {
		const novo = adicionarLink(
			conteudoInicial('links'),
			{
				titulo: 'Fone',
				url: 'https://loja.com/f',
				preco: '10,5',
				frete: '',
			},
			ref,
		);
		expect(lerLayout(novo)).toBe('links');
		const item = pegar(parseLinks(novo)[0]);
		expect(item.titulo).toBe('Fone');
		expect(item.preco).toBe(10.5);
		expect(item.frete).toBeNull();
		expect(item.visto).toBe('2026-12-22 14:30');
	});

	it('usa o domínio quando o título está vazio', () => {
		const novo = adicionarLink(
			'',
			{ titulo: '', url: 'https://www.loja.com/x', preco: '', frete: '' },
			ref,
		);
		expect(pegar(parseLinks(novo)[0]).titulo).toBe('loja.com');
	});

	it('protege parênteses na URL', () => {
		const novo = adicionarLink(
			'',
			{
				titulo: 'Wiki',
				url: 'https://pt.wikipedia.org/wiki/A_(b)',
				preco: '',
				frete: '',
			},
			ref,
		);
		expect(pegar(parseLinks(novo)[0]).url).toContain('%28');
	});

	it('edita mantendo checkbox e data quando o preço não muda', () => {
		const mouse = pegar(parseLinks(base)[1]);
		const dados = {
			titulo: 'Mouse Gamer',
			url: mouse.url,
			preco: '100',
			frete: '0',
		};
		const item = pegar(parseLinks(editarLink(base, mouse, dados, ref))[1]);
		expect(item.titulo).toBe('Mouse Gamer');
		expect(item.selecionado).toBe(true);
		expect(item.visto).toBe('2026-12-21 09:00');
	});

	it('atualiza a data quando o preço muda', () => {
		const mouse = pegar(parseLinks(base)[1]);
		const dados = {
			titulo: 'Mouse',
			url: mouse.url,
			preco: '90',
			frete: '0',
		};
		const item = pegar(parseLinks(editarLink(base, mouse, dados, ref))[1]);
		expect(item.preco).toBe(90);
		expect(item.visto).toBe('2026-12-22 14:30');
	});

	it('remove só a linha do link', () => {
		const dell = pegar(parseLinks(base)[0]);
		const itens = parseLinks(removerMarca(base, dell));
		expect(itens).toHaveLength(2);
		expect(pegar(itens[0]).titulo).toBe('Mouse');
	});
});

describe('haQuanto e urlValida', () => {
	const ref = new Date(2026, 11, 22, 12, 0);
	it('descreve o tempo passado', () => {
		expect(haQuanto('2026-12-22 12:00', ref)).toBe('agora');
		expect(haQuanto('2026-12-22 11:30', ref)).toBe('há 30 min');
		expect(haQuanto('2026-12-20 12:00', ref)).toBe('há 2 dias');
	});
	it('aceita só http e https', () => {
		expect(urlValida('https://loja.com/x')).toBe(true);
		expect(urlValida('loja.com')).toBe(false);
		expect(urlValida('javascript:alert(1)')).toBe(false);
	});
});

describe('metadados', () => {
	it('lê preços em vários formatos', () => {
		expect(lerPreco('3.499,90')).toBe(3499.9);
		expect(lerPreco('3499.90')).toBe(3499.9);
		expect(lerPreco('3499,90')).toBe(3499.9);
		expect(lerPreco('R$ 1.499')).toBe(1499);
		expect(lerPreco('abc')).toBeNull();
	});

	it('extrai título e preço das meta tags', () => {
		const html = `<html><head><title>Fallback</title>
			<meta property="og:title" content="Notebook &amp; Cia">
			<meta content="3499.90" property="product:price:amount"></head></html>`;
		expect(extrairMetadados(html)).toEqual({
			titulo: 'Notebook & Cia',
			preco: 3499.9,
		});
	});

	it('usa o <title> e o JSON-LD como alternativa', () => {
		const html = `<title>Loja  X</title>
			<script type="application/ld+json">{"offers":{"price":"199,90"}}</script>`;
		expect(extrairMetadados(html)).toEqual({
			titulo: 'Loja X',
			preco: 199.9,
		});
	});
});

it('sem frete informado, conta só o preço mesmo com frete ligado', () => {
	const itens = parseLinks(
		'- [x] [A](https://a.com) (preco:: 50, visto:: 2026-12-22 10:00)',
	);
	expect(totalLinks(itens, true)).toBe(50);
	expect(totalLinks(itens, false)).toBe(50);
});
