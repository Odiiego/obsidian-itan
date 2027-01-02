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
	/** Como os campos de um formulário novo começam, inclusive os invisíveis. */
	iniciais?: Record<string, string>;
	/** Completa valores que a pessoa não digita, como a data de um preço. */
	completar?(
		valores: Valores<C>,
		anteriores: Valores<C> | null,
		hoje: string,
	): Valores<C>;
}

export type CamposDoDesfecho = {
	desfecho: { tipo: 'texto'; opcoes: readonly string[] };
	data: { tipo: 'data' };
	obs: { tipo: 'texto'; opcional: true };
};

export type CamadaDeEncerramento = Camada<CamposDoDesfecho>;

export type CamposDaLigacao = { alvo: { tipo: 'referencia' } };

/** Como um item aponta para um item de outra lista. */
export interface TipoDeLigacao {
	frase: Frase<CamposDaLigacao>;
	checkbox: false;
	/** Modelo das listas que podem ser escolhidas. */
	modelo: string;
	acao: string;
	/** Só os itens nesta situação oferecem a ligação. */
	situacao: string;
}

/** Para listas que acontecem em um dia só, diferente do dia em que nascem. */
export interface Finalizacao {
	/** Texto do botão: "Finalizar compra". */
	acao: string;
	/** Começo da frase com a data: "Comprei em". */
	pergunta: string;
	/** Como a lista finalizada se apresenta: "Comprada em". */
	feita: string;
}

export interface Destaque {
	selo?: string;
	detalhe?: string;
}

export interface Apresentacao {
	nome: string;
	detalhe: string;
}

export interface Modelo<
	I extends Campos = Campos,
	S extends Campos = Campos,
> {
	id: string;
	nome: string;
	/** Propriedades da nota que a pessoa edita no topo da lista. */
	propriedades: readonly PropriedadeEditavel[];
	/** Texto do botão que adiciona um sub-item. */
	acaoSubitem: string;
	item: Camada<I>;
	subitem: Camada<S>;
	/** Quando a frase do sub-item depende do item; sub é null se for novo. */
	subitemDe?(item: Item<I, S>, sub: Subitem<S> | null): Camada<S>;
	/** Presente quando cada item tem o seu próprio fim. */
	encerramento?: CamadaDeEncerramento;
	/** Presente quando os itens podem apontar para outra lista. */
	ligacao?: TipoDeLigacao;
	/** Presente quando a lista inteira termina de uma vez. */
	finalizacao?: Finalizacao;
	/** Grupos da tela, na ordem em que aparecem. */
	situacoes?: readonly string[];
	situacaoDe?(item: Item<I, S>): string;
	/** O número que importa na lista toda, mostrado no topo. */
	resumo(itens: Item<I, S>[]): string;
	/** O que outra lista mostra ao apontar para cá; sub é null se for o item. */
	apresentar?(item: Item<I, S>, sub: Subitem<S> | null): Apresentacao;
	destacar?(item: Item<I, S>, sub: Subitem<S>): Destaque;
}
