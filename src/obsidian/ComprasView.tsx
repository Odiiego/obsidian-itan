import { ItemView, type WorkspaceLeaf } from 'obsidian';
import { createRoot, type Root } from 'react-dom/client';
import type ValeGranaPlugin from '../main';
import { App } from '../ui/App';

export const VIEW_TYPE = 'vale-grana-compras';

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
				onRenomear={(nome) => void this.plugin.renomear(nome)}
			/>,
		);
	}
}
