import { criarFrase } from '../motor/frase';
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
	data: 'subitem',
	propriedades: [],
	acaoSubitem: '+ etapa',
	item: {
		frase: vaga,
		checkbox: true,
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

	resumo: ({ length: n }) =>
		n === 1 ? '1 candidatura' : `${n} candidaturas`,
} satisfies Modelo<typeof vaga.campos, typeof etapa.campos>;
