import { useMemo, useState } from 'react';
import type { Modelo } from '../modelos';
import {
	adicionarItem,
	adicionarSubitem,
	editarLinha,
	escolherSubitem,
	marcar,
	remover,
} from '../motor/edicao';
import { lerItens, type Item, type Linha, type Subitem } from '../motor/lista';
import {
	editarPropriedades,
	lerPropriedades,
	modeloDaNota,
} from '../motor/propriedades';
import { Formulario } from './Formulario';
import { LinhaDaLista } from './LinhaDaLista';
import { Propriedades } from './Propriedades';
import type { BuscarMetadados } from './useBuscaDeLink';

/** Recebe a nota e devolve a nova, ou null se a edição não é segura. */
export type Edicao = (conteudo: string) => string | null;

interface Props {
	titulo: string;
	conteudo: string;
	/** Grava a edição; devolve false se ela não pôde ser feita. */
	aplicar: (edicao: Edicao) => boolean;
	buscar: BuscarMetadados;
}

/** Um formulário aberto por vez, preso à linha em que foi aberto. */
interface Aberto {
	acao: 'editar' | 'adicionar';
	linha: number;
	texto: string;
}

export function Tela(props: Props) {
	const modelo = modeloDaNota(props.conteudo);
	if (!modelo) {
		return (
			<div className="itan-vazio">
				Esta nota não tem um modelo do Itan nas propriedades.
			</div>
		);
	}
	return <Lista key={modelo.id} modelo={modelo} {...props} />;
}

function Lista({
	modelo,
	titulo,
	conteudo,
	aplicar,
	buscar,
}: Props & { modelo: Modelo }) {
	const itens = useMemo(() => lerItens(conteudo, modelo), [conteudo, modelo]);
	const dados = useMemo(() => lerPropriedades(conteudo), [conteudo]);
	const [aberto, setAberto] = useState<Aberto | null>(null);

	const estaAberto = (acao: Aberto['acao'], alvo: Linha) =>
		aberto?.acao === acao &&
		aberto.linha === alvo.linha &&
		aberto.texto === alvo.texto;
	const abrir = (acao: Aberto['acao'], { linha, texto }: Linha) =>
		setAberto({ acao, linha, texto });
	const fechar = () => setAberto(null);
	const fecharSe = (gravou: boolean) => {
		if (gravou) fechar();
		return gravou;
	};

	const acoesDaLinha = (alvo: Linha) => ({
		buscar,
		editando: estaAberto('editar', alvo),
		onAbrirEdicao: () => abrir('editar', alvo),
		onFecharEdicao: fechar,
		onExcluir: () => void aplicar((t) => remover(t, alvo)),
	});

	const marcarSubitem = (item: Item, sub: Subitem, marcado: boolean) =>
		aplicar((t) =>
			modelo.subitem.escolhaUnica
				? escolherSubitem(t, item, marcado ? sub : null)
				: marcar(t, sub, marcado),
		);

	return (
		<div className="itan-tela">
			<header className="itan-topo">
				<h1 className="itan-titulo">{titulo}</h1>
				<div className="itan-resumo" aria-live="polite">
					{modelo.resumo(itens)}
				</div>
			</header>
			<Propriedades
				modelo={modelo}
				dados={dados}
				onSalvar={(novos) =>
					aplicar((t) => editarPropriedades(t, novos))
				}
			/>

			<div className="itan-novo">
				<Formulario
					camada={modelo.item}
					buscar={buscar}
					onEnviar={(valores) =>
						aplicar((t) => adicionarItem(t, modelo.item, valores))
					}
				/>
			</div>

			{itens.length === 0 && (
				<div className="itan-vazio">
					Nada por aqui ainda. Complete a frase acima para começar.
				</div>
			)}

			<ul className="itan-lista">
				{itens.map((item) => (
					<li key={item.linha} className="itan-item">
						<LinhaDaLista
							{...acoesDaLinha(item)}
							camada={modelo.item}
							linha={item}
							onMarcar={(m) =>
								void aplicar((t) => marcar(t, item, m))
							}
							onSalvar={(valores) =>
								fecharSe(
									aplicar((t) =>
										editarLinha(
											t,
											modelo.item.frase,
											item,
											valores,
										),
									),
								)
							}
						>
							<button
								type="button"
								className="itan-discreto"
								aria-expanded={estaAberto('adicionar', item)}
								onClick={() =>
									estaAberto('adicionar', item)
										? fechar()
										: abrir('adicionar', item)
								}
							>
								{estaAberto('adicionar', item)
									? 'fechar'
									: modelo.acaoSubitem}
							</button>
						</LinhaDaLista>

						{item.subitens.length > 0 && (
							<ul className="itan-sublista">
								{item.subitens.map((sub) => (
									<li key={sub.linha}>
										<LinhaDaLista
											{...acoesDaLinha(sub)}
											camada={modelo.subitem}
											linha={sub}
											destaque={modelo.destacar?.(
												item,
												sub,
											)}
											onMarcar={(m) =>
												void marcarSubitem(item, sub, m)
											}
											onSalvar={(valores) =>
												fecharSe(
													aplicar((t) =>
														editarLinha(
															t,
															modelo.subitem
																.frase,
															sub,
															valores,
														),
													),
												)
											}
										/>
									</li>
								))}
							</ul>
						)}

						{estaAberto('adicionar', item) && (
							<div className="itan-sublista">
								<Formulario
									camada={modelo.subitem}
									focar
									buscar={buscar}
									onCancelar={fechar}
									onEnviar={(valores) =>
										fecharSe(
											aplicar((t) =>
												adicionarSubitem(
													t,
													modelo.subitem,
													item,
													valores,
												),
											),
										)
									}
								/>
							</div>
						)}
					</li>
				))}
			</ul>
		</div>
	);
}
