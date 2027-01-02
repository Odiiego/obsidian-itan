import { criarFrase } from '../motor/frase';
import { criarEncerramento } from './encerramento';
import type { Modelo } from './tipos';

const vaga = criarFrase('Me candidatei à vaga de {vaga} em {data}', {
	vaga: { tipo: 'link' },
	data: { tipo: 'data' },
});

const etapa = criarFrase('{etapa} em {data}[: {obs}]', {
	etapa: { tipo: 'texto' },
	data: { tipo: 'data' },
	obs: { tipo: 'texto', opcional: true },
});

export const vagas = {
	id: 'vagas',
	nome: 'Vagas',
	propriedades: [],
	acaoSubitem: '+ etapa',
	item: {
		frase: vaga,
		checkbox: false,
		formulario: {
			molde: 'Me candidatei à vaga de {vaga} em {data}',
			campos: {
				vaga: { rotulo: 'Cargo', exemplo: 'cargo', largura: 'media' },
				data: { rotulo: 'Data', largura: 'media' },
			},
		},
	},
	subitem: {
		frase: etapa,
		checkbox: false,
		formulario: {
			molde: '{etapa} em {data} e anotei {obs}',
			campos: {
				etapa: {
					rotulo: 'Etapa',
					exemplo: 'Entrevista',
					largura: 'media',
				},
				data: { rotulo: 'Data', largura: 'media' },
				obs: {
					rotulo: 'Observação (opcional)',
					exemplo: 'observação',
					largura: 'longa',
				},
			},
		},
	},

	encerramento: criarEncerramento(
		['Proposta', 'Recusa', 'Sem resposta', 'Desisti'],
		'{desfecho} em {data} e anotei {obs}',
		'observação',
	),
	situacoes: [
		'Em processo',
		'Aguardando',
		'Proposta',
		'Recusa',
		'Sem resposta',
		'Desisti',
	],
	situacaoDe: (item) =>
		item.desfechos.at(-1)?.valores.desfecho ??
		(item.subitens.length > 0 ? 'Em processo' : 'Aguardando'),

	resumo: ({ length: n }) =>
		n === 1 ? '1 candidatura' : `${n} candidaturas`,
} satisfies Modelo<typeof vaga.campos, typeof etapa.campos>;
