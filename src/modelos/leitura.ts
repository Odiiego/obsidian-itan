import { criarFrase } from '../motor/frase';
import { criarEncerramento } from './encerramento';
import type { Camada, CamposDaLigacao, Modelo } from './tipos';

// sem total quando a obra ainda está saindo: "One Piece, capítulos"
const livro = criarFrase('{nome}, [{total} ]{unidade}', {
	nome: { tipo: 'texto' },
	total: { tipo: 'inteiro', opcional: true },
	unidade: { tipo: 'texto', opcoes: ['páginas', 'capítulos'] },
});

const registro = criarFrase('{unidade} {numero} em {data}[: {obs}]', {
	unidade: { tipo: 'texto', opcoes: ['Página', 'Capítulo'] },
	numero: { tipo: 'inteiro' },
	data: { tipo: 'data' },
	obs: { tipo: 'texto', opcional: true },
});

function camadaDoRegistro(unidade: string): Camada<typeof registro.campos> {
	const onde = unidade === 'Capítulo' ? 'no capítulo' : 'na página';
	return {
		frase: registro,
		checkbox: false,
		iniciais: { unidade },
		formulario: {
			molde: `Em {data} parei ${onde} {numero} e anotei {obs}`,
			campos: {
				data: { rotulo: 'Data', largura: 'media' },
				numero: { rotulo: unidade, exemplo: '96', largura: 'curta' },
				obs: {
					rotulo: 'Observação (opcional)',
					exemplo: 'trecho legal!',
					largura: 'longa',
				},
			},
		},
	};
}

export const leitura = {
	id: 'leitura',
	nome: 'Leitura',
	propriedades: ['assunto'],
	acaoSubitem: '+ registro',
	item: {
		frase: livro,
		checkbox: false,
		iniciais: { unidade: 'páginas' },
		formulario: {
			molde: 'Quero ler {nome} com {total} {unidade}',
			campos: {
				nome: {
					rotulo: 'Título',
					exemplo: 'nome do livro',
					largura: 'longa',
				},
				total: {
					rotulo: 'Total (opcional)',
					exemplo: 'opcional',
					largura: 'curta',
				},
				unidade: { rotulo: 'Contar em', largura: 'media' },
			},
		},
	},
	subitem: camadaDoRegistro('Página'),
	// um registro antigo mantém a unidade em que foi escrito
	subitemDe: (item, sub) =>
		camadaDoRegistro(
			sub?.valores.unidade ??
				(item.valores.unidade === 'capítulos' ? 'Capítulo' : 'Página'),
		),

	encerramento: criarEncerramento(
		['Terminei', 'Abandonei'],
		'{desfecho} em {data} e o que ficou foi {obs}',
		'o que ficou dessa leitura?',
	),
	ligacao: {
		frase: criarFrase<CamposDaLigacao>('Comprar em {alvo}', {
			alvo: { tipo: 'referencia' },
		}),
		checkbox: false,
		modelo: 'links',
		acao: 'onde comprar',
		situacao: 'Quero ler',
	},
	situacoes: ['Lendo', 'Quero ler', 'Terminei', 'Abandonei'],
	situacaoDe: (item) =>
		item.desfechos.at(-1)?.valores.desfecho ??
		(item.subitens.length > 0 ? 'Lendo' : 'Quero ler'),

	resumo(itens) {
		const n = itens.filter(
			(i) => i.subitens.length > 0 && i.desfechos.length === 0,
		).length;
		return n === 1 ? '1 leitura em andamento' : `${n} leituras em andamento`;
	},
} satisfies Modelo<typeof livro.campos, typeof registro.campos>;
