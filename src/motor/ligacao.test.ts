import { describe, expect, it } from 'vitest';
import { leitura, links } from '../modelos';
import { adicionarSubitem, editarLinha, marcar } from './edicao';
import { apontarProduto, listarAlvos } from './ligacao';
import { lerItens } from './lista';

const CABECALHO = '---\nitan: links\nversao: 1\n---\n';

describe('apontar para um item', () => {
	it('dá um id ao produto que já existe, sem mudar o resto', () => {
		const nota = `${CABECALHO}- [ ] duna\n\t- [ ] [A](https://a.com) por R$ 60,00\n- [ ] Mochila\n`;
		expect(apontarProduto(nota, 'Duna')).toEqual({
			id: 'duna',
			conteudo: nota.replace('- [ ] duna\n', '- [ ] duna ^duna\n'),
		});
	});
	it('cria o produto que falta', () => {
		expect(apontarProduto(CABECALHO, 'Crônicas de Nárnia')).toEqual({
			id: 'cronicas-de-narnia',
			conteudo: `${CABECALHO}- [ ] Crônicas de Nárnia ^cronicas-de-narnia\n`,
		});
	});
	it('reaproveita o id e não repete um que já está em uso', () => {
		const nota = `${CABECALHO}- [ ] Duna ^abc\n- [ ] Outro ^mochila\n- [ ] Mochila\n`;
		expect(apontarProduto(nota, 'Duna')).toEqual({
			id: 'abc',
			conteudo: nota,
		});
		expect(apontarProduto(nota, 'Mochila')?.id).toBe('mochila-2');
	});
	it('aceita nomes sem letras latinas e fim de linha do Windows', () => {
		expect(apontarProduto(CABECALHO, 'ワンピース')?.id).toBe('item');
		expect(
			apontarProduto('- [ ] Duna\r\n- [ ] B\r\n', 'Duna')?.conteudo,
		).toBe('- [ ] Duna ^duna\r\n- [ ] B\r\n');
	});
	it('o id sobrevive a renomear e marcar, e não aparece no nome', () => {
		const nota = '- [ ] Duna ^duna\n';
		const [item] = lerItens(nota, links);
		if (!item) throw new Error('faltou item');
		expect(item).toMatchObject({ id: 'duna', valores: { nome: 'Duna' } });
		expect(
			editarLinha(nota, links.item.frase, item, { nome: 'Duna 2' }),
		).toBe('- [ ] Duna 2 ^duna\n');
		expect(marcar(nota, item, true)).toBe('- [x] Duna ^duna\n');
	});
});

describe('apontar para um link dentro de um item', () => {
	const ogum = '[O compadre de Ogum | Amazon](https://a.com) por R$ 14,95';
	const nota = `${CABECALHO}- [ ] livros\n\t- [ ] ${ogum}\n\t- [ ] [Duna](https://b.com) por R$ 60,00\n`;

	it('sugere o link cujo título contém o nome do livro', () => {
		const { alvos, sugerido } = listarAlvos(
			lerItens(nota, links),
			'O Compadre de Ógum',
		);
		expect(alvos.map((a) => a.rotulo)).toEqual([
			'livros',
			'livros › O compadre de Ogum | Amazon',
			'livros › Duna',
		]);
		expect(sugerido).toBe(alvos[1]);
	});
	it('não sugere pedaço de palavra, empate nem nome sem letras latinas', () => {
		const sugerir = (texto: string, nome: string) =>
			listarAlvos(lerItens(texto, links), nome).sugerido;
		expect(sugerir(nota, 'Dun')).toBeNull();
		expect(sugerir(nota, 'ワンピース')).toBeNull();
		expect(
			sugerir(`${nota}\t- [ ] [Duna](https://c.com)\n`, 'Duna'),
		).toBeNull();
	});
	it('um item com o mesmo nome vence o link parecido', () => {
		const { sugerido } = listarAlvos(
			lerItens(`${nota}- [ ] duna\n`, links),
			'Duna',
		);
		expect(sugerido?.rotulo).toBe('duna');
	});
	it('marca só a linha do link e mostra o preço dele', () => {
		const sub = lerItens(nota, links)[0]?.subitens[0];
		const feito = apontarProduto(nota, 'O compadre de Ogum', sub);
		expect(feito).toEqual({
			id: 'o-compadre-de-ogum',
			conteudo: nota.replace(ogum, `${ogum} ^o-compadre-de-ogum`),
		});
		const [item] = lerItens(feito?.conteudo ?? '', links);
		const ligado = item?.subitens[0];
		if (!item || !ligado) throw new Error('faltou link');
		expect(ligado.id).toBe('o-compadre-de-ogum');
		expect(links.apresentar(item, ligado)).toEqual({
			nome: 'O compadre de Ogum | Amazon',
			detalhe: 'R$ 14,95',
		});
	});
	it('desiste se a linha escolhida mudou', () => {
		const sub = lerItens(nota, links)[0]?.subitens[0];
		const mudada = nota.replace('14,95', '12,00');
		expect(apontarProduto(mudada, 'O compadre de Ogum', sub)).toBeNull();
	});
});

describe('ligação da leitura com a compra', () => {
	it('é gravada sob o livro e não conta como registro', () => {
		const nota = '- Duna, 680 páginas\n- Outro, 10 páginas\n';
		const [duna] = lerItens(nota, leitura);
		if (!duna) throw new Error('faltou item');
		const alvo = { nota: 'Pasta/Livros para comprar', id: 'duna' };
		const nova = adicionarSubitem(nota, leitura.ligacao, duna, { alvo });
		expect(nova).toBe(
			'- Duna, 680 páginas\n\t- Comprar em [[Pasta/Livros para comprar#^duna]]\n- Outro, 10 páginas\n',
		);
		const [lido] = lerItens(nova ?? '', leitura);
		if (!lido) throw new Error('faltou item');
		expect(lido.ligacoes[0]?.valores.alvo).toEqual(alvo);
		expect(leitura.situacaoDe(lido)).toBe('Quero ler');
	});
	it('resume o menor preço com frete', () => {
		const resumo = (...precos: string[]) => {
			const [item] = lerItens(
				['- [ ] Duna', ...precos].join('\n\t- [ ] '),
				links,
			);
			return item && links.apresentar(item, null).detalhe;
		};
		expect(resumo()).toBe('ainda sem preço');
		expect(resumo('A por R$ 60,00', 'B')).toBe('R$ 60,00');
		expect(
			resumo('A por R$ 50,00, com frete de R$ 15,00', 'B por R$ 60,00'),
		).toBe('a partir de R$ 60,00');
	});
});
