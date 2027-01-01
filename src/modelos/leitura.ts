import { criarFrase } from '../motor/frase';
import type { Modelo } from './tipos';

const livro = criarFrase('{nome}, {paginas} páginas', {
	nome: { tipo: 'texto' },
	paginas: { tipo: 'inteiro' },
});

const registro = criarFrase('Página {pagina} em {data}[: {obs}]', {
	pagina: { tipo: 'inteiro' },
	data: { tipo: 'data' },
	obs: { tipo: 'texto', opcional: true },
});

export const leitura = {
	id: 'leitura',
	nome: 'Leitura',
	data: 'subitem',
	propriedades: ['assunto'],
	acaoSubitem: '+ registro',
	item: {
		frase: livro,
		checkbox: true,
		formulario: {
			molde: 'Estou lendo {nome} com {paginas} páginas',
			campos: {
				nome: {
					rotulo: 'Livro',
					exemplo: 'nome do livro',
					largura: 'longa',
				},
				paginas: {
					rotulo: 'Total de páginas',
					exemplo: '264',
					largura: 'curta',
				},
			},
		},
	},
	subitem: {
		frase: registro,
		checkbox: false,
		formulario: {
			molde: 'Em {data} parei na página {pagina} e anotei {obs}',
			campos: {
				data: { rotulo: 'Data', largura: 'media' },
				pagina: { rotulo: 'Página', exemplo: '96', largura: 'curta' },
				obs: {
					rotulo: 'Observação (opcional)',
					exemplo: 'trecho legal!',
					largura: 'longa',
				},
			},
		},
	},

	resumo(itens) {
		const n = itens.filter((i) => !i.marcado).length;
		return n === 1 ? '1 livro em andamento' : `${n} livros em andamento`;
	},
} satisfies Modelo<typeof livro.campos, typeof registro.campos>;
