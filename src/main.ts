import { Notice, normalizePath, Plugin, TFile } from 'obsidian';
import { nomeDeArquivo } from './core/nomes';
import { ComprasView, VIEW_TYPE } from './obsidian/ComprasView';

const CAMINHO_PADRAO = 'Lista de compras.md';

export default class ValeGranaPlugin extends Plugin {
	caminho = CAMINHO_PADRAO;

	async onload() {
		const salvo = (await this.loadData()) as { caminho?: string } | null;
		this.caminho = salvo?.caminho ?? CAMINHO_PADRAO;

		this.registerView(VIEW_TYPE, (leaf) => new ComprasView(leaf, this));

		this.addRibbonIcon('shopping-cart', 'Abrir lista de compras', () => {
			void this.abrirView();
		});

		this.addCommand({
			id: 'abrir-compras',
			name: 'Abrir lista de compras',
			callback: () => {
				void this.abrirView();
			},
		});

		// acompanha renomeações feitas fora da tela (explorador de arquivos)
		this.registerEvent(
			this.app.vault.on('rename', (arquivo, antigo) => {
				if (antigo !== this.caminho) return;
				this.caminho = arquivo.path;
				void this.saveData({ caminho: this.caminho });
				this.atualizarViews();
			}),
		);

		this.app.workspace.onLayoutReady(() => {
			void this.garantirArquivo();
		});
	}

	private async garantirArquivo() {
		if (!this.app.vault.getAbstractFileByPath(this.caminho)) {
			await this.app.vault.create(this.caminho, '');
		}
	}

	private atualizarViews() {
		for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
			if (leaf.view instanceof ComprasView) leaf.view.renderizar();
		}
	}

	async renomear(nome: string) {
		const limpo = nomeDeArquivo(nome);
		if (limpo === '') {
			new Notice('Nome inválido.');
			return;
		}
		const arquivo = this.app.vault.getAbstractFileByPath(this.caminho);
		if (!(arquivo instanceof TFile)) return;

		const pasta =
			arquivo.parent && arquivo.parent.path !== '/'
				? `${arquivo.parent.path}/`
				: '';
		const novo = normalizePath(`${pasta}${limpo}.md`);
		if (novo === this.caminho) return;
		if (this.app.vault.getAbstractFileByPath(novo)) {
			new Notice('Já existe uma nota com esse nome.');
			return;
		}
		await this.app.fileManager.renameFile(arquivo, novo);
	}

	async abrirView() {
		await this.garantirArquivo();
		const existente = this.app.workspace.getLeavesOfType(VIEW_TYPE)[0];
		const leaf = existente ?? this.app.workspace.getLeaf('tab');
		if (!existente)
			await leaf.setViewState({ type: VIEW_TYPE, active: true });
		await this.app.workspace.revealLeaf(leaf);
	}
}
