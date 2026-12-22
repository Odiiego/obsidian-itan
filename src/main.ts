import { Notice, normalizePath, Plugin, TFile } from 'obsidian';
import { nomeDeArquivo } from './core/nomes';
import { ComprasView, VIEW_TYPE } from './obsidian/ComprasView';
import { conteudoInicial, type Layout } from './core/layout';

const PASTA = 'Listas de compras';
const CAMINHO_ANTIGO = 'Lista de compras.md';
const CAMINHO_PADRAO = `${PASTA}/Lista de compras.md`;

export default class ValeGranaPlugin extends Plugin {
	caminho = CAMINHO_PADRAO;

	async onload() {
		const salvo = (await this.loadData()) as { caminho?: string } | null;
		if (salvo?.caminho) {
			this.caminho = salvo.caminho;
		} else if (this.app.vault.getAbstractFileByPath(CAMINHO_ANTIGO)) {
			this.caminho = CAMINHO_ANTIGO;
		}

		this.addCommand({
			id: 'nova-lista-links',
			name: 'Nova lista de links',
			callback: () => {
				void this.criarLista('links').then(() => this.abrirView());
			},
		});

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

		this.addCommand({
			id: 'nova-lista',
			name: 'Nova lista de compras',
			callback: () => {
				void this.criarLista().then(() => this.abrirView());
			},
		});

		// registrados só depois do layout pronto: antes disso o "create"
		// dispara uma vez para cada nota do vault
		this.app.workspace.onLayoutReady(() => {
			this.registerEvent(
				this.app.vault.on('rename', (arquivo, antigo) => {
					if (antigo === this.caminho) {
						this.caminho = arquivo.path;
						void this.saveData({ caminho: this.caminho });
					}
					this.atualizarViews();
				}),
			);
			this.registerEvent(
				this.app.vault.on('create', () => this.atualizarViews()),
			);
			this.registerEvent(
				this.app.vault.on('delete', () => this.atualizarViews()),
			);
			void this.garantirArquivo();
		});
	}

	private async garantirPasta() {
		if (!this.app.vault.getAbstractFileByPath(PASTA)) {
			await this.app.vault.createFolder(PASTA);
		}
	}

	private async garantirArquivo() {
		if (this.app.vault.getAbstractFileByPath(this.caminho)) return;
		if (this.caminho.startsWith(`${PASTA}/`)) await this.garantirPasta();
		await this.app.vault.create(this.caminho, '');
	}

	private atualizarViews() {
		for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
			if (leaf.view instanceof ComprasView) leaf.view.renderizar();
		}
	}

	/** Notas da pasta de listas, mais a lista atual se estiver fora dela. */
	listar(): string[] {
		const prefixo = `${PASTA}/`;
		const caminhos = this.app.vault
			.getMarkdownFiles()
			.map((f) => f.path)
			.filter((p) => p.startsWith(prefixo));
		if (
			!caminhos.includes(this.caminho) &&
			this.app.vault.getAbstractFileByPath(this.caminho)
		) {
			caminhos.push(this.caminho);
		}
		return caminhos.sort((a, b) => a.localeCompare(b, 'pt-BR'));
	}

	async selecionar(caminho: string) {
		this.caminho = caminho;
		await this.saveData({ caminho });
		this.atualizarViews();
	}

	async criarLista(layout: Layout = 'compras') {
		await this.garantirPasta();
		const base = layout === 'links' ? 'Novos links' : 'Nova lista';
		let n = 1;
		let caminho: string;
		do {
			const nome = n === 1 ? base : `${base} ${n}`;
			caminho = normalizePath(`${PASTA}/${nome}.md`);
			n++;
		} while (this.app.vault.getAbstractFileByPath(caminho));

		await this.app.vault.create(caminho, conteudoInicial(layout));
		await this.selecionar(caminho);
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
