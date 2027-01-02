import { arredondar } from '../core/numeros';
import { escreverDinheiro } from '../motor/dinheiro';
import { criarFrase } from '../motor/frase';
import type { Subitem } from '../motor/lista';
import type { Modelo } from './tipos';

/** O que a pessoa procura: "Mochila", "Presente da Ana". */
const grupo = criarFrase('{nome}', { nome: { tipo: 'texto' } });

const link = criarFrase(
	'{link}[ por {preco}][, com frete de {frete}][, visto em {data}]',
	{
		link: { tipo: 'link' },
		preco: { tipo: 'dinheiro', opcional: true },
		frete: { tipo: 'dinheiro', opcional: true },
		data: { tipo: 'data', opcional: true },
	},
);

function precoFinal({ valores }: Subitem<typeof link.campos>): number | null {
	if (valores.preco === null) return null;
	return arredondar(valores.preco + (valores.frete ?? 0), 2);
}

export const links = {
	id: 'links',
	nome: 'Links',
	propriedades: ['assunto'],
	acaoSubitem: '+ link',
	item: {
		frase: grupo,
		checkbox: true,
		formulario: {
			molde: 'Estou procurando {nome}',
			campos: {
				nome: {
					rotulo: 'Produto ou categoria',
					exemplo: 'mochila',
					largura: 'longa',
				},
			},
		},
	},
	subitem: {
		frase: link,
		checkbox: true,
		formulario: {
			molde: 'Achei {link} por R$ {preco} com frete de R$ {frete}',
			campos: {
				link: { rotulo: 'Título', exemplo: 'título', largura: 'media' },
				preco: {
					rotulo: 'Preço (opcional)',
					exemplo: 'opcional',
					largura: 'curta',
				},
				frete: {
					rotulo: 'Frete (opcional)',
					exemplo: 'opcional',
					largura: 'curta',
				},
			},
		},
		// a data diz quando o preço foi visto, então só muda junto com ele
		completar: (valores, anteriores, hoje) => ({
			...valores,
			data:
				anteriores?.data && anteriores.preco === valores.preco
					? anteriores.data
					: hoje,
		}),
	},

	resumo(itens) {
		const escolhidos = itens
			.flatMap((i) => i.subitens)
			.filter((s) => s.marcado);
		const soma = escolhidos.reduce((s, l) => s + (precoFinal(l) ?? 0), 0);
		const semPreco = escolhidos.filter((l) => precoFinal(l) === null);
		const total = escreverDinheiro(arredondar(soma, 2));
		return semPreco.length > 0
			? `${total} (${semPreco.length} sem preço)`
			: total;
	},

	apresentar(item, sub) {
		const precos = (sub ? [sub] : item.subitens)
			.map(precoFinal)
			.filter((p) => p !== null);
		const nome = sub?.valores.link.titulo ?? item.valores.nome;
		if (precos.length === 0) return { nome, detalhe: 'ainda sem preço' };
		const menor = escreverDinheiro(Math.min(...precos));
		return {
			nome,
			detalhe: precos.length > 1 ? `a partir de ${menor}` : menor,
		};
	},

	destacar(item, sub) {
		const final = precoFinal(sub);
		if (final === null) return {};
		const precos = item.subitens
			.map(precoFinal)
			.filter((p) => p !== null);
		const melhor = precos.length > 1 && final === Math.min(...precos);
		return {
			selo: melhor ? 'menor preço' : undefined,
			detalhe: sub.valores.frete
				? `${escreverDinheiro(final)} com frete`
				: undefined,
		};
	},
} satisfies Modelo<typeof grupo.campos, typeof link.campos>;
