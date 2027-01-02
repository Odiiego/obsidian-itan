import type { Camada, Modelo } from '../modelos';
import {
	adicionarSubitem,
	editarLinha,
	escolherSubitem,
	marcar,
	remover,
} from '../motor/edicao';
import type { Campos } from '../motor/frase';
import { nomeDoItem } from '../motor/ligacao';
import type { Item, Linha, Subitem } from '../motor/lista';
import { Formulario } from './Formulario';
import { FormularioDeLigacao } from './FormularioDeLigacao';
import { Ligacao } from './Ligacao';
import { LinhaDaLista } from './LinhaDaLista';
import type { OutrasListas } from './outrasListas';
import type { Edicao } from './Tela';
import type { BuscarMetadados } from './useBuscaDeLink';

export type Acao = 'editar' | 'adicionar' | 'encerrar' | 'ligar';

interface Props {
	modelo: Modelo;
	item: Item;
	/** Só leitura: a lista já foi finalizada. */
	travada: boolean;
	estaAberto: (acao: Acao, alvo: Linha) => boolean;
	abrir: (acao: Acao, alvo: Linha) => void;
	fechar: () => void;
	aplicar: (edicao: Edicao) => boolean;
	buscar: BuscarMetadados;
	outras: OutrasListas;
}

/** Um item com seus sub-itens, seu desfecho e os formulários abertos nele. */
export function ItemDaLista({
	modelo,
	item,
	travada,
	estaAberto,
	abrir,
	fechar,
	aplicar,
	buscar,
	outras,
}: Props) {
	const { encerramento, ligacao } = modelo;
	const camadaDe = (sub: Subitem | null) =>
		modelo.subitemDe?.(item, sub) ?? modelo.subitem;

	const gravar = (edicao: Edicao) => {
		const gravou = aplicar(edicao);
		if (gravou) fechar();
		return gravou;
	};

	const daLinha = <C extends Campos>(camada: Camada<C>, alvo: Subitem<C>) => ({
		camada,
		linha: alvo,
		buscar,
		travada,
		editando: !travada && estaAberto('editar', alvo),
		onAbrirEdicao: () => abrir('editar', alvo),
		onFecharEdicao: fechar,
		onExcluir: () => void aplicar((t) => remover(t, alvo)),
		onMarcar: (m: boolean) => void aplicar((t) => marcar(t, alvo, m)),
		onSalvar: (valores: typeof alvo.valores) =>
			gravar((t) => editarLinha(t, camada.frase, alvo, valores)),
	});

	const botao = (acao: Acao, texto: string) => {
		const ativo = estaAberto(acao, item);
		return (
			<button
				type="button"
				className="itan-discreto"
				aria-expanded={ativo}
				onClick={() => (ativo ? fechar() : abrir(acao, item))}
			>
				{ativo ? 'fechar' : texto}
			</button>
		);
	};

	const formulario = <C extends Campos>(camada: Camada<C>) => (
		<div className="itan-sublista">
			<Formulario
				camada={camada}
				focar
				buscar={buscar}
				onCancelar={fechar}
				onEnviar={(valores) =>
					gravar((t) => adicionarSubitem(t, camada, item, valores))
				}
			/>
		</div>
	);

	const emAberto = !travada && item.desfechos.length === 0;
	const podeLigar =
		emAberto &&
		ligacao !== undefined &&
		item.ligacoes.length === 0 &&
		modelo.situacaoDe?.(item) === ligacao.situacao;
	const filhos = [...item.ligacoes, ...item.subitens, ...item.desfechos];
	return (
		<li className="itan-item">
			<LinhaDaLista {...daLinha(modelo.item, item)}>
				{podeLigar && botao('ligar', ligacao.acao)}
				{emAberto && botao('adicionar', modelo.acaoSubitem)}
				{emAberto && encerramento && botao('encerrar', 'encerrar')}
			</LinhaDaLista>

			{filhos.length > 0 && (
				<ul className="itan-sublista">
					{item.ligacoes.map((linha) => (
						<li key={linha.linha}>
							<Ligacao
								alvo={linha.valores.alvo}
								outras={outras}
								onExcluir={() =>
									void aplicar((t) => remover(t, linha))
								}
							/>
						</li>
					))}
					{item.subitens.map((sub) => (
						<li key={sub.linha}>
							<LinhaDaLista
								{...daLinha(camadaDe(sub), sub)}
								destaque={modelo.destacar?.(item, sub)}
								onMarcar={(m) =>
									void aplicar((t) =>
										modelo.subitem.escolhaUnica
											? escolherSubitem(
													t,
													item,
													m ? sub : null,
												)
											: marcar(t, sub, m),
									)
								}
							/>
						</li>
					))}
					{encerramento &&
						item.desfechos.map((desfecho) => (
							<li key={desfecho.linha}>
								<LinhaDaLista
									{...daLinha(encerramento, desfecho)}
								/>
							</li>
						))}
				</ul>
			)}

			{podeLigar && estaAberto('ligar', item) && (
				<div className="itan-sublista">
					<FormularioDeLigacao
						nome={nomeDoItem(item)}
						modelo={ligacao.modelo}
						outras={outras}
						onCancelar={fechar}
						onLigar={(alvo) =>
							gravar((t) =>
								adicionarSubitem(t, ligacao, item, { alvo }),
							)
						}
					/>
				</div>
			)}
			{emAberto &&
				estaAberto('adicionar', item) &&
				formulario(camadaDe(null))}
			{emAberto &&
				encerramento &&
				estaAberto('encerrar', item) &&
				formulario(encerramento)}
		</li>
	);
}
