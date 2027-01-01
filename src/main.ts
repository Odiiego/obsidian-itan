import { Plugin, TFolder } from 'obsidian';
import {
	abrirListasDireto,
	alternarVisao,
	VIEW_LISTA,
} from './obsidian/alternar';
import { ListaView } from './obsidian/ListaView';
import { NovaListaModal } from './obsidian/NovaListaModal';

export default class ItanPlugin extends Plugin {
	onload() {
		this.registerView(VIEW_LISTA, (leaf) => new ListaView(leaf));
		abrirListasDireto(this);

		const novaLista = (pasta?: TFolder) =>
			new NovaListaModal(this.app, pasta).open();

		this.addRibbonIcon('list-checks', 'Nova lista', () => novaLista());
		this.addCommand({
			id: 'nova-lista',
			name: 'Nova lista',
			callback: () => novaLista(),
		});
		this.addCommand({
			id: 'alternar-lista-texto',
			name: 'Alternar entre lista e texto',
			checkCallback: (soChecar) => alternarVisao(this.app, soChecar),
		});
		this.registerEvent(
			this.app.workspace.on('file-menu', (menu, arquivo) => {
				if (!(arquivo instanceof TFolder)) return;
				menu.addItem((item) =>
					item
						.setTitle('Nova lista')
						.setIcon('list-checks')
						.onClick(() => novaLista(arquivo)),
				);
			}),
		);
	}
}
