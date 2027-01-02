import { calcularIndicadores } from '../core/calcular';
import { comparar } from '../core/comparar';
import { arredondar } from '../core/numeros';
import { avaliarQuantidade } from '../core/quantidade';
import { escreverDinheiro } from '../motor/dinheiro';
import { criarFrase } from '../motor/frase';
import type { Item, Subitem } from '../motor/lista';
import type { Modelo } from './tipos';

const produto = criarFrase('{qtd} {nome}', {
	qtd: { tipo: 'quantidade' },
	nome: { tipo: 'texto' },
});

const marca = criarFrase('{qtd} {nome} por {preco}', {
	qtd: { tipo: 'quantidade' },
	nome: { tipo: 'texto' },
	preco: { tipo: 'dinheiro' },
});

type ItemCompra = Item<typeof produto.campos, typeof marca.campos>;

const paraMarca = (sub: Subitem<typeof marca.campos>) => ({
	linha: sub.linha,
	nome: sub.valores.nome,
	qtd: avaliarQuantidade(sub.valores.qtd),
	preco: sub.valores.preco,
	selecionado: sub.marcado,
});

/** Quem tem preço é a marca: sem marca escolhida, não há custo. */
function custoDoItem(item: ItemCompra): number | null {
	const escolhida = item.subitens.find((s) => s.marcado);
	if (!escolhida) return null;
	return calcularIndicadores(
		avaliarQuantidade(item.valores.qtd),
		paraMarca(escolhida),
	).custoTotal;
}

const porUnidade = new Intl.NumberFormat('pt-BR', {
	minimumFractionDigits: 2,
	maximumFractionDigits: 4,
});

export const compras = {
	id: 'compras',
	nome: 'Compras',
	propriedades: ['assunto', 'local'],
	finalizacao: {
		acao: 'Finalizar compra',
		pergunta: 'Comprei em',
		feita: 'Comprada em',
	},
	acaoSubitem: '+ marca',
	item: {
		frase: produto,
		checkbox: true,
		formulario: {
			molde: 'Preciso de {qtd} de {nome}',
			campos: {
				qtd: { rotulo: 'Quantidade', exemplo: '1', largura: 'curta' },
				nome: { rotulo: 'Produto', exemplo: 'café', largura: 'longa' },
			},
		},
	},
	subitem: {
		frase: marca,
		checkbox: true,
		escolhaUnica: true,
		formulario: {
			molde: '{qtd} de {nome} por R$ {preco}',
			campos: {
				qtd: {
					rotulo: 'Quantidade da embalagem',
					exemplo: '500',
					largura: 'curta',
				},
				nome: { rotulo: 'Marca', exemplo: 'Pilão', largura: 'media' },
				preco: { rotulo: 'Preço', exemplo: '18,90', largura: 'curta' },
			},
		},
	},

	resumo(itens) {
		const marcados = itens.filter((i) => i.marcado);
		const soma = marcados.reduce((s, i) => s + (custoDoItem(i) ?? 0), 0);
		const semPreco = marcados.filter((i) => custoDoItem(i) === null).length;
		const total = escreverDinheiro(arredondar(soma, 2));
		return semPreco > 0 ? `${total} (${semPreco} sem preço)` : total;
	},

	destacar(item, sub) {
		const { marcas, menorCustoTotal, menorPrecoPorUnidade } = comparar({
			linha: item.linha,
			nome: item.valores.nome,
			qtd: avaliarQuantidade(item.valores.qtd),
			selecionado: item.marcado,
			marcas: item.subitens.map(paraMarca),
		});
		const calculada = marcas.find((m) => m.linha === sub.linha);
		if (!calculada) return {};

		const selos: string[] = [];
		if (marcas.length > 1) {
			if (menorCustoTotal.includes(sub.linha)) selos.push('menor custo');
			if (menorPrecoPorUnidade.includes(sub.linha)) {
				selos.push('melhor por unidade');
			}
		}
		return {
			// quem ganha nos dois só precisa do primeiro selo
			selo: selos[0],
			detalhe: `total ${escreverDinheiro(calculada.custoTotal)} · R$ ${porUnidade.format(calculada.precoPorUnidade)} por unidade`,
		};
	},
} satisfies Modelo<typeof produto.campos, typeof marca.campos>;
