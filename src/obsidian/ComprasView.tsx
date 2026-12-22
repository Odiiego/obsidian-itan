import { ItemView, type WorkspaceLeaf } from 'obsidian';
import { createRoot, type Root } from 'react-dom/client';
import type ValeGranaPlugin from '../main';
import { App } from '../ui/App';

export const VIEW_TYPE = 'vale-grana-compras';

const nomeDoCaminho = (p: string) =>
	p.split('/').pop()?.replace(/\.md$/, '') ?? p;

export class ComprasView extends ItemView {
	private root: Root | null = null;

	constructor(
		leaf: WorkspaceLeaf,
		private readonly plugin: ValeGranaPlugin,
	) {
		super(leaf);
	}

	getViewType() {
		return VIEW_TYPE;
	}

	getDisplayText() {
		return 'Lista de compras';
	}

	getIcon() {
		return 'shopping-cart';
	}

	async onOpen() {
		this.root = createRoot(this.contentEl);
		this.renderizar();
		return Promise.resolve();
	}

	async onClose() {
		this.root?.unmount();
		this.root = null;
		return Promise.resolve();
	}

	renderizar() {
		this.root?.render(
			<App
				app={this.app}
				caminho={this.plugin.caminho}
				listas={this.plugin
					.listar()
					.map((p) => ({ caminho: p, nome: nomeDoCaminho(p) }))}
				onRenomear={(nome) => void this.plugin.renomear(nome)}
				onSelecionar={(c) => void this.plugin.selecionar(c)}
				onNova={(layout) => void this.plugin.criarLista(layout)}
			/>,
		);
	}
}
