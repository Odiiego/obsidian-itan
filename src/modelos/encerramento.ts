import { criarFrase } from '../motor/frase';
import type { CamadaDeEncerramento, CamposDoDesfecho } from './tipos';

/** A linha que conta quando e como um item terminou: "Terminei em 14/01/2027". */
export function criarEncerramento(
	desfechos: readonly string[],
	molde: string,
	exemploDeObs: string,
): CamadaDeEncerramento {
	return {
		frase: criarFrase<CamposDoDesfecho>('{desfecho} em {data}[: {obs}]', {
			desfecho: { tipo: 'texto', opcoes: desfechos },
			data: { tipo: 'data' },
			obs: { tipo: 'texto', opcional: true },
		}),
		checkbox: false,
		formulario: {
			molde,
			campos: {
				desfecho: { rotulo: 'Como terminou', largura: 'media' },
				data: { rotulo: 'Data', largura: 'media' },
				obs: {
					rotulo: 'Observação (opcional)',
					exemplo: exemploDeObs,
					largura: 'longa',
				},
			},
		},
	};
}
