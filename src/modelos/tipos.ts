import type { Campos, Frase, Valores } from '../motor/frase';
import type { Item, Subitem } from '../motor/lista';
import type { PropriedadeEditavel } from '../motor/propriedades';

export interface CampoDoFormulario {
	rotulo: string;
	exemplo?: string;
	largura: 'curta' | 'media' | 'longa';
}

/** A frase que a pessoa completa: "Preciso de {qtd} de {nome}". */
export interface Formulario {
	molde: string;
	campos: Record<string, CampoDoFormulario>;
}

export interface Camada<C extends Campos = Campos> {
	frase: Frase<C>;
	/** Se as linhas novas ganham "[ ]". */
	checkbox: boolean;
	/** Marcar uma linha desmarca as irmãs. */
	escolhaUnica?: true;
	formulario: Formulario;
	/** Completa valores que a pessoa não digita, como a data de um preço. */
	completar?(
		valores: Valores<C>,
		anteriores: Valores<C> | null,
		hoje: string,
	): Valores<C>;
}

export interface Destaque {
	selo?: string;
	detalhe?: string;
}

export interface Modelo<
	I extends Campos = Campos,
	S extends Campos = Campos,
> {
	id: string;
	nome: string;
	/** De onde vem a data do histórico: da nota inteira ou de cada sub-item. */
	data: 'lista' | 'subitem';
	/** Propriedades da nota que a pessoa edita no topo da lista. */
	propriedades: readonly PropriedadeEditavel[];
	/** Texto do botão que adiciona um sub-item. */
	acaoSubitem: string;
	item: Camada<I>;
	subitem: Camada<S>;
	/** O número que importa na lista toda, mostrado no topo. */
	resumo(itens: Item<I, S>[]): string;
	destacar?(item: Item<I, S>, sub: Subitem<S>): Destaque;
}
