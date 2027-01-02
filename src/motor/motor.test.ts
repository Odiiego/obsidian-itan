import { describe, expect, it } from 'vitest';
import { compras, leitura, links } from '../modelos';
import { escreverDinheiro, lerDinheiro } from './dinheiro';
import {
	adicionarItem,
	adicionarSubitem,
	editarLinha,
	escolherSubitem,
	marcar,
	remover,
} from './edicao';
import { criarFrase } from './frase';
import { fraseVisivel, lerItens } from './lista';
import {
	dataDeCriacao,
	editarPropriedades,
	lerPropriedades,
	modeloDaNota,
	novaNota,
} from './propriedades';
import { criarRascunho, lerRascunho } from './rascunho';

function pegar<T>(valor: T | null | undefined): T {
	if (valor === undefined || valor === null) throw new Error('faltou valor');
	return valor;
}

const nota = `---
itan: compras
versao: 1
assunto: mercado
---
# Minha lista
- [x] 500 Café
	- [x] 500 Pilão por R$ 18,90
	- [ ] 250 Três Corações por R$ 10,50
- [ ] 1 Arroz
	- comprar no atacado
	- [ ] 5 Tio João por R$ 27,50
- [ ] 1 Feijão
`;

describe('dinheiro', () => {
	it.each([
		['1.499', 1499],
		['1.499,90', 1499.9],
		['3,499.90', 3499.9],
		['1.234.567', 1234567],
		['7,5', 7.5],
		['7.50', 7.5],
		['0.500', 0.5],
		['R$ 10', 10],
	])('lê %s', (texto, valor) => {
		expect(lerDinheiro(texto)).toBe(valor);
	});
	it.each(['', 'abc', '-5', '1,2,3', '10 reais'])('recusa "%s"', (texto) => {
		expect(lerDinheiro(texto)).toBeNull();
	});
	it('escreve com milhar e centavos', () => {
		expect(escreverDinheiro(1234567.5)).toBe('R$ 1.234.567,50');
		expect(escreverDinheiro(0)).toBe('R$ 0,00');
	});
});

describe('criarFrase', () => {
	it('acusa erro na definição do modelo', () => {
		expect(() => criarFrase('{a}', {})).toThrow();
		expect(() => criarFrase('oi', { a: { tipo: 'texto' } })).toThrow();
		expect(() => criarFrase('[{a}]', { a: { tipo: 'texto' } })).toThrow();
	});
});

describe('propriedades', () => {
	it('reconhece a nota pelo marcador', () => {
		expect(modeloDaNota(nota)?.id).toBe('compras');
		expect(modeloDaNota('- [ ] 1 Café')).toBeNull();
		expect(modeloDaNota('---\nitan: outro\n---\n')).toBeNull();
	});
	it('cria uma nota que ela mesma lê', () => {
		const nova = novaNota(compras, {
			assunto: 'mercado',
			local: 'Mercado: X',
			criada: '2026-12-31',
		});
		expect(lerPropriedades(nova)).toEqual({
			itan: 'compras',
			versao: '1',
			assunto: 'mercado',
			local: 'Mercado: X',
			criada: '2026-12-31',
		});
	});
});

describe('editarPropriedades', () => {
	it('troca, adiciona e remove sem tocar no resto', () => {
		const nova = pegar(
			editarPropriedades(nota, { assunto: '', local: 'Feira "do" Zé' }),
		);
		expect(lerPropriedades(nova)).toEqual({
			itan: 'compras',
			versao: '1',
			local: 'Feira "do" Zé',
		});
		expect(nova.split('---\n')[2]).toBe(nota.split('---\n')[2]);
	});
	it('finaliza sem perder a criação, e reabre', () => {
		const aberta = novaNota(compras, { criada: '2027-01-31' });
		const pronta = pegar(
			editarPropriedades(aberta, { finalizada: '2027-02-01' }),
		);
		expect(pronta).toContain('\nfinalizada: 2027-02-01\n');
		expect(lerPropriedades(pronta).criada).toBe('2027-01-31');
		expect(editarPropriedades(pronta, { finalizada: '' })).toBe(aberta);
	});
	it('notas antigas usam "data" como criação', () => {
		expect(dataDeCriacao({ data: '2027-01-01' })).toBe('2027-01-01');
		expect(
			dataDeCriacao({ data: '2027-01-01', criada: '2027-01-02' }),
		).toBe('2027-01-02');
	});
	it('não inventa propriedades em nota sem marcador', () => {
		expect(editarPropriedades('- [ ] 1 Café', { local: 'X' })).toBeNull();
	});
});

describe('rascunho', () => {
	const { campos } = compras.subitem.frase;

	it('volta aos mesmos valores', () => {
		const valores = { qtd: '12x30', nome: 'Pampers', preco: 1499.9 };
		const rascunho = criarRascunho(campos, valores);
		expect(rascunho.preco).toBe('1.499,90');
		expect(lerRascunho(campos, rascunho)).toEqual({ valores });
	});
	it('aponta o campo inválido', () => {
		const ler = (qtd: string, nome: string, preco: string) =>
			lerRascunho(campos, { qtd, nome, preco });
		expect(ler('', 'A', '1')).toEqual({ chaveInvalida: 'qtd' });
		expect(ler('1', ' ', '1')).toEqual({ chaveInvalida: 'nome' });
		expect(ler('1', 'A', 'caro')).toEqual({ chaveInvalida: 'preco' });
	});
	it('opcional vazio passa, opcional inválido não', () => {
		const { campos: c } = leitura.subitem.frase;
		const base = { unidade: 'Página', numero: '96', data: '2026-12-30' };
		expect(lerRascunho(c, { ...base, obs: '' })).toEqual({
			valores: {
				unidade: 'Página',
				numero: 96,
				data: '2026-12-30',
				obs: null,
			},
		});
		const { campos: l } = links.subitem.frase;
		expect(lerRascunho(l, { link: 'A', preco: 'x' })).toEqual({
			chaveInvalida: 'preco',
		});
	});
	it('usa o site como título e recusa endereços que não são da web', () => {
		const { campos: c } = links.subitem.frase;
		const lido = lerRascunho(c, { 'link.url': 'https://www.a.com/x' });
		expect(lido).toMatchObject({
			valores: { link: { titulo: 'a.com', url: 'https://www.a.com/x' } },
		});
		expect(
			lerRascunho(c, { link: 'A', 'link.url': 'javascript:alert(1)' }),
		).toEqual({ chaveInvalida: 'link.url' });
	});
	it('data intocada vale o dia da gravação, e não o da abertura', () => {
		const { frase, iniciais } = leitura.subitem;
		const aberto = {
			...criarRascunho(frase.campos, null, iniciais),
			numero: '96',
		};
		expect(lerRascunho(frase.campos, aberto, '2027-02-01')).toMatchObject({
			valores: { data: '2027-02-01' },
		});
		const escolhida = { ...aberto, data: '2027-01-31' };
		expect(
			lerRascunho(frase.campos, escolhida, '2027-02-01'),
		).toMatchObject({ valores: { data: '2027-01-31' } });
		expect(
			lerRascunho(frase.campos, { ...aberto, data: '' }, '2027-02-01'),
		).toEqual({ chaveInvalida: 'data' });
	});
});

describe('lerItens', () => {
	it('lê itens e sub-itens e pula o que não conhece', () => {
		const itens = lerItens(nota, compras);
		expect(itens.map((i) => i.valores.nome)).toEqual([
			'Café',
			'Arroz',
			'Feijão',
		]);
		expect(itens.map((i) => i.subitens.length)).toEqual([2, 1, 0]);
		expect(itens[0]?.marcado).toBe(true);
		expect(itens[0]?.subitens[1]?.valores.preco).toBe(10.5);
	});
	it('não pendura sub-itens no produto errado', () => {
		const texto =
			'- [ ] 1 Café\n- linha livre\n\t- [ ] 1 Pilão por R$ 5,00\n';
		expect(lerItens(texto, compras)[0]?.subitens).toEqual([]);
	});
	it('agrupa vários links', () => {
		const texto =
			'- [ ] Mochila\n\t- [ ] [A](https://a.com) por R$ 90,00\n\t- [ ] [B](https://b.com)\n';
		const grupo = pegar(lerItens(texto, links)[0]);
		expect(grupo.subitens.map((s) => s.valores.link.url)).toEqual([
			'https://a.com',
			'https://b.com',
		]);
	});
});

describe('contas na quantidade', () => {
	const ver = (quantidade: string) => {
		const [item] = lerItens(
			`- [ ] 1 Fralda\n\t- [ ] ${quantidade} Pampers por R$ 90,00\n`,
			compras,
		);
		const sub = pegar(item?.subitens[0]);
		return fraseVisivel(compras.subitem.frase, sub);
	};

	it.each([
		['12x30', '360'],
		['12*30', '360'],
		['12\\*30', '360'],
		['10+2', '12'],
		['1/3', '0,3333'],
		['12x0,5', '6'],
		['0,5', '0,5'],
	])('mostra o resultado de %s', (conta, resultado) => {
		expect(ver(conta)).toBe(`${resultado} Pampers por R$ 90,00`);
	});
	it('compara usando o resultado da conta', () => {
		const [item] = lerItens(
			'- [ ] 1 Papel\n  - [ ] 12\\*20 A por R$ 10,00\n  - [x] 12\\*30 B por R$ 10,00',
			compras,
		);
		const papel = pegar(item);
		expect(
			papel.subitens.map((s) => compras.destacar(papel, s).detalhe),
		).toEqual([
			'total R$ 10,00 · R$ 0,0417 por unidade',
			'total R$ 10,00 · R$ 0,0278 por unidade',
		]);
	});
});

describe('edição', () => {
	const itens = lerItens(nota, compras);
	const [cafe, arroz, feijao] = [itens[0], itens[1], itens[2]].map(pegar) as [
		(typeof itens)[number],
		(typeof itens)[number],
		(typeof itens)[number],
	];

	it('adiciona item no fim', () => {
		const nova = adicionarItem(nota, compras.item, {
			qtd: '2',
			nome: 'Leite',
		});
		expect(nova).toBe(nota + '- [ ] 2 Leite\n');
	});
	it('adiciona sub-item no fim do bloco, sem checkbox se o modelo não usa', () => {
		const texto = '- [ ] Livro X, 264 páginas\n- [ ] Livro Y, 100 páginas';
		const livro = pegar(lerItens(texto, leitura)[0]);
		expect(
			adicionarSubitem(texto, leitura.subitem, livro, {
				unidade: 'Página',
				numero: 40,
				data: '2026-12-28',
				obs: null,
			}),
		).toBe(
			'- [ ] Livro X, 264 páginas\n\t- Página 40 em 28/12/2026\n- [ ] Livro Y, 100 páginas',
		);
	});
	it('edita mantendo recuo e checkbox', () => {
		const nova = editarLinha(
			nota,
			compras.subitem.frase,
			pegar(cafe.subitens[0]),
			{ qtd: '250', nome: 'Pilão', preco: 9 },
		);
		expect(nova).toBe(
			nota.replace('500 Pilão por R$ 18,90', '250 Pilão por R$ 9,00'),
		);
	});
	it('não grava valores inválidos', () => {
		expect(
			editarLinha(nota, compras.item.frase, feijao, {
				qtd: '',
				nome: 'Feijão',
			}),
		).toBeNull();
	});
	it('marca e escolhe só um sub-item', () => {
		expect(marcar(nota, feijao, true)).toContain('- [x] 1 Feijão');
		const nova = pegar(
			escolherSubitem(nota, cafe, pegar(cafe.subitens[1])),
		);
		expect(
			lerItens(nova, compras)[0]?.subitens.map((s) => s.marcado),
		).toEqual([false, true]);
	});
	it('remove o item com marcas e anotações', () => {
		const nova = pegar(remover(nota, arroz));
		expect(nova).not.toContain('atacado');
		expect(nova).not.toContain('Tio João');
		expect(nova).toContain('- [ ] 1 Feijão');
		expect(nova).toContain('Três Corações');
	});
	it('acha o item certo quando a nota mudou', () => {
		const mudada = nota.replace('# Minha lista\n', '# Minha lista\n- [ ] 1 Novo\n');
		const nova = pegar(remover(mudada, feijao));
		expect(nova).toBe(mudada.replace('- [ ] 1 Feijão\n', ''));
	});
	it('desiste quando a linha sumiu ou ficou ambígua', () => {
		expect(remover(nota.replace('1 Feijão', '2 Feijão'), feijao)).toBeNull();
		const repetida = '- [ ] 9 X\n' + nota + '- [ ] 1 Feijão\n';
		expect(remover(repetida, feijao)).toBeNull();
	});
	it('preserva quebras de linha do Windows', () => {
		const win = nota.replace(/\n/g, '\r\n');
		const item = pegar(lerItens(win, compras)[2]);
		const valores = { qtd: '1', nome: 'Kicaldo', preco: 8 };
		for (const nova of [
			adicionarSubitem(win, compras.subitem, item, valores),
			editarLinha(win, compras.item.frase, item, valores),
			marcar(win, item, true),
			adicionarItem(win, compras.item, valores),
		]) {
			expect(pegar(nova).replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
		}
	});
});
