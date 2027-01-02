import { describe, expect, it } from 'vitest';
import type { Campos, Frase, Valores } from '../motor/frase';
import { lerItens } from '../motor/lista';
import {
	compras,
	leitura,
	links,
	modelos,
	vagas,
	type Modelo,
} from './index';

function idaEVolta<C extends Campos>(
	frase: Frase<C>,
	texto: string,
	valores: Valores<C>,
) {
	expect(frase.escrever(valores)).toBe(texto);
	expect(frase.ler(texto)).toEqual(valores);
}

describe('compras', () => {
	const { item, subitem } = compras;

	it('produto só tem quantidade e nome', () => {
		idaEVolta(item.frase, '0,5 Café', { qtd: '0,5', nome: 'Café' });
	});
	it('marca com expressão e milhar', () => {
		idaEVolta(subitem.frase, '12x30 Pampers por R$ 1.499,90', {
			qtd: '12x30',
			nome: 'Pampers',
			preco: 1499.9,
		});
	});
	it('usa o último "por R$" como preço', () => {
		expect(subitem.frase.ler('1 Pão por quilo por R$ 5,00')).toEqual({
			qtd: '1',
			nome: 'Pão por quilo',
			preco: 5,
		});
		expect(
			subitem.frase.ler('1 Kit por R$ 1,99 por R$ 5,00')?.nome,
		).toBe('Kit por R$ 1,99');
	});
	it('junta expressão digitada com espaços', () => {
		expect(
			item.frase.escrever({ qtd: '12 * 30', nome: 'Fralda' }),
		).toBe('12x30 Fralda');
	});
	it('recusa valores inválidos', () => {
		const com = (qtd: string, nome: string, preco: number) =>
			subitem.frase.escrever({ qtd, nome, preco });
		expect(com('0', 'A', 1)).toBeNull();
		expect(com('abc', 'A', 1)).toBeNull();
		expect(com('1', '  ', 1)).toBeNull();
		expect(com('1', 'A', NaN)).toBeNull();
		expect(com('1', 'A', -1)).toBeNull();
	});
});

describe('links', () => {
	const { frase } = links.subitem;
	const link = { titulo: 'Loja A', url: 'https://a.com/p?x=1' };

	it('grava preço, frete e data', () => {
		idaEVolta(
			frase,
			'[Loja A](https://a.com/p?x=1) por R$ 289,99, com frete de R$ 13,76, visto em 31/12/2026',
			{ link, preco: 289.99, frete: 13.76, data: '2026-12-31' },
		);
	});
	it('omite o que não foi preenchido e mantém frete zero', () => {
		const vazio = { link, preco: null, frete: null, data: null };
		idaEVolta(frase, '[Loja A](https://a.com/p?x=1)', vazio);
		idaEVolta(
			frase,
			'[Loja A](https://a.com/p?x=1), com frete de R$ 0,00',
			{ ...vazio, frete: 0 },
		);
	});
	it('protege colchetes no título e parênteses no endereço', () => {
		expect(
			frase.escrever({
				link: { titulo: 'TV [nova]', url: 'https://a.com/x(1)' },
				preco: null,
				frete: null,
				data: null,
			}),
		).toBe('[TV nova](https://a.com/x%281%29)');
	});
});

describe('vagas', () => {
	it('aceita vaga com e sem link', () => {
		idaEVolta(
			vagas.item.frase,
			'Me candidatei à vaga de [Dev](https://a.com/v) em 31/12/2026',
			{
				vaga: { titulo: 'Dev', url: 'https://a.com/v' },
				data: '2026-12-31',
			},
		);
		idaEVolta(
			vagas.item.frase,
			'Me candidatei à vaga de Dev em 31/12/2026',
			{ vaga: { titulo: 'Dev', url: null }, data: '2026-12-31' },
		);
	});
	it('grava as etapas do processo', () => {
		idaEVolta(vagas.subitem.frase, 'Entrevista em 05/01/2027: foi bem', {
			etapa: 'Entrevista',
			data: '2027-01-05',
			obs: 'foi bem',
		});
	});
});

describe('leitura', () => {
	it('grava livro e registros com observação', () => {
		idaEVolta(leitura.item.frase, 'Livro X, 264 páginas', {
			nome: 'Livro X',
			total: 264,
			unidade: 'páginas',
		});
		idaEVolta(leitura.item.frase, 'One Piece, capítulos', {
			nome: 'One Piece',
			total: null,
			unidade: 'capítulos',
		});
		idaEVolta(leitura.item.frase, 'Duna, parte 2, 300 páginas', {
			nome: 'Duna, parte 2',
			total: 300,
			unidade: 'páginas',
		});
		idaEVolta(
			leitura.subitem.frase,
			'Página 96 em 30/12/2026: trecho LEGAL!',
			{
				unidade: 'Página',
				numero: 96,
				data: '2026-12-30',
				obs: 'trecho LEGAL!',
			},
		);
		idaEVolta(leitura.subitem.frase, 'Página 40 em 28/12/2026', {
			unidade: 'Página',
			numero: 40,
			data: '2026-12-28',
			obs: null,
		});
	});
	it('não reconhece data que não existe', () => {
		expect(leitura.subitem.frase.ler('Página 1 em 31/02/2026')).toBeNull();
	});
});

describe('situações', () => {
	const situacoes = (texto: string, modelo: Modelo) =>
		lerItens(texto, modelo).map((i) => modelo.situacaoDe?.(i));

	it('leitura vai de quero ler a terminei ou abandonei', () => {
		const texto = [
			'- A, 10 páginas',
			'- B, capítulos',
			'\t- Capítulo 3 em 01/01/2027',
			'- C, 10 páginas',
			'\t- Página 10 em 01/01/2027',
			'\t- Terminei em 02/01/2027: lindo',
			'- D, 10 páginas',
			'\t- Abandonei em 02/01/2027',
		].join('\n');
		expect(situacoes(texto, leitura)).toEqual([
			'Quero ler',
			'Lendo',
			'Terminei',
			'Abandonei',
		]);
		expect(leitura.resumo(lerItens(texto, leitura))).toBe(
			'1 leitura em andamento',
		);
	});
	it('o registro segue a unidade do item, e o antigo mantém a sua', () => {
		const [item] = lerItens(
			'- One Piece, capítulos\n\t- Página 3 em 01/01/2027',
			leitura,
		);
		const sub = item?.subitens[0];
		if (!item || !sub) throw new Error('faltou item');
		expect(leitura.subitemDe(item, null).iniciais).toEqual({
			unidade: 'Capítulo',
		});
		expect(leitura.subitemDe(item, sub).iniciais).toEqual({
			unidade: 'Página',
		});
	});
	it('vagas vão de aguardando ao desfecho', () => {
		const vaga = (...linhas: string[]) =>
			['- Me candidatei à vaga de Dev em 01/01/2027', ...linhas].join(
				'\n\t- ',
			);
		const texto = [
			vaga(),
			vaga('Entrevista em 05/01/2027'),
			vaga('Entrevista em 05/01/2027', 'Sem resposta em 20/01/2027'),
		].join('\n');
		expect(situacoes(texto, vagas)).toEqual([
			'Aguardando',
			'Em processo',
			'Sem resposta',
		]);
	});
	it('todo desfecho tem um grupo na tela', () => {
		for (const { encerramento, situacoes } of modelos) {
			if (!encerramento) continue;
			expect(situacoes).toEqual(
				expect.arrayContaining([
					...encerramento.frase.campos.desfecho.opcoes,
				]),
			);
		}
	});
});

it('os ids dos modelos não se repetem', () => {
	expect(new Set(modelos.map((m) => m.id)).size).toBe(modelos.length);
});

it('todo campo do formulário existe na frase', () => {
	for (const { item, subitem } of modelos) {
		for (const { frase, formulario } of [item, subitem]) {
			const noMolde = [...formulario.molde.matchAll(/\{(\w+)\}/g)].map(
				(m) => m[1],
			);
			expect(noMolde.sort()).toEqual(
				Object.keys(formulario.campos).sort(),
			);
			expect(Object.keys(frase.campos)).toEqual(
				expect.arrayContaining(noMolde),
			);
		}
	}
});

describe('resumo e destaques de compras', () => {
	const cafe = (marcado: string, pilao: string) =>
		`- [${marcado}] 500 Café\n\t- [${pilao}] 500 Pilão por R$ 18,90\n\t- [ ] 250 Três por R$ 9,00\n`;
	const resumo = (texto: string) => compras.resumo(lerItens(texto, compras));

	it('soma a marca escolhida dos produtos marcados', () => {
		expect(resumo(cafe('x', 'x'))).toBe('R$ 18,90');
		expect(resumo(cafe(' ', 'x'))).toBe('R$ 0,00');
		expect(resumo(cafe('x', ' '))).toBe('R$ 0,00 (1 sem preço)');
	});
	it('soma embalagens até cobrir a quantidade', () => {
		expect(
			resumo('- [x] 500 Café\n\t- [x] 200 Três por R$ 9,00\n'),
		).toBe('R$ 27,00');
	});
	it('soma centavos sem erro de ponto flutuante', () => {
		expect(
			resumo(
				'- [x] 1 Pão\n\t- [x] 1 A por R$ 0,10\n- [x] 1 Ovo\n\t- [x] 1 B por R$ 0,20\n',
			),
		).toBe('R$ 0,30');
	});
	it('mostra o total e o preço por unidade de cada marca', () => {
		const [item] = lerItens(
			'- [ ] 500 Café\n\t- [ ] 250 Três por R$ 10,50\n',
			compras,
		);
		const sub = item?.subitens[0];
		if (!item || !sub) throw new Error('faltou item');
		expect(compras.destacar(item, sub).detalhe).toBe(
			'total R$ 21,00 · R$ 0,042 por unidade',
		);
	});
	it('destaca a marca mais barata só quando há com o que comparar', () => {
		const selos = (texto: string) =>
			lerItens(texto, compras).flatMap((i) =>
				i.subitens.map((s) => compras.destacar(i, s).selo),
			);
		expect(selos(cafe(' ', ' '))).toEqual([undefined, 'menor custo']);
		expect(
			selos('- [ ] 1 Café\n\t- [ ] 1 Pilão por R$ 9,00\n'),
		).toEqual([undefined]);
	});
});

describe('resumo e data de links', () => {
	const texto =
		'- [ ] Mochila\n\t- [x] [A](https://a.com) por R$ 90,00, com frete de R$ 20,00\n\t- [x] [B](https://b.com) por R$ 100,00\n\t- [x] [C](https://c.com)\n';
	const itens = lerItens(texto, links);

	it('soma frete e avisa o que está sem preço', () => {
		expect(links.resumo(itens)).toBe('R$ 210,00 (1 sem preço)');
	});
	it('compara pelo preço com frete', () => {
		const item = itens[0];
		if (!item) throw new Error('faltou item');
		expect(
			item.subitens.map((s) => links.destacar(item, s).selo),
		).toEqual([undefined, 'menor preço', undefined]);
	});
	it('só renova a data quando o preço muda', () => {
		const antes = {
			link: { titulo: 'A', url: null },
			preco: 90,
			frete: null,
			data: '2026-01-01',
		};
		const completar = links.subitem.completar;
		expect(completar(antes, antes, '2026-12-31').data).toBe('2026-01-01');
		expect(
			completar({ ...antes, preco: 80 }, antes, '2026-12-31').data,
		).toBe('2026-12-31');
		expect(completar(antes, null, '2026-12-31').data).toBe('2026-12-31');
	});
});
