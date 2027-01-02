import type { Apresentacao } from '../modelos';
import type { Referencia } from '../motor/campos';
import type { Item, Linha } from '../motor/lista';

export interface ListaExistente {
	caminho: string;
	nome: string;
}

export type Destino = { caminho: string } | { nomeDaNova: string };

/** O que a tela pode fazer com as outras notas; quem cumpre é o Obsidian. */
export interface OutrasListas {
	listar(modelo: string): ListaExistente[];
	lerItens(caminho: string): Promise<Item[]>;
	/** null quando a nota ou o item não existe mais. */
	buscar(alvo: Referencia): Promise<Apresentacao | null>;
	/** Aponta para a linha, ou para um item com esse nome, criado se faltar. */
	apontarProduto(
		destino: Destino,
		nome: string,
		linha?: Linha,
	): Promise<Referencia>;
	abrir(alvo: Referencia): void;
	/** Avisa quando alguma nota muda; devolve como parar de avisar. */
	observar(aoMudar: () => void): () => void;
}
