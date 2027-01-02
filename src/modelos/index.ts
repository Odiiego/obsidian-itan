import { compras } from './compras';
import { leitura } from './leitura';
import { links } from './links';
import type { Modelo } from './tipos';
import { vagas } from './vagas';

export { compras, leitura, links, vagas };
export type {
	Apresentacao,
	Camada,
	CampoDoFormulario,
	CamposDaLigacao,
	CamposDoDesfecho,
	Destaque,
	Finalizacao,
	Modelo,
} from './tipos';

export const modelos: readonly Modelo[] = [compras, links, vagas, leitura];

export function buscarModelo(id: string | undefined): Modelo | null {
	return modelos.find((m) => m.id === id) ?? null;
}
