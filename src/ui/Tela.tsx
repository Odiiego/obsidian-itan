import { useMemo, useState } from 'react';
import { dataLegivel } from '../core/datas';
import type { Modelo } from '../modelos';
import { adicionarItem } from '../motor/edicao';
import { lerItens, type Item } from '../motor/lista';
import {
	dataDeCriacao,
	editarPropriedades,
	lerPropriedades,
	modeloDaNota,
} from '../motor/propriedades';
import { Finalizacao } from './Finalizacao';
import { Formulario } from './Formulario';
import { ItemDaLista, type Acao } from './ItemDaLista';
import type { OutrasListas } from './outrasListas';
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
	outras: OutrasListas;
}

/** Um formulário aberto por vez, preso à linha em que foi aberto. */
interface Aberto {
	acao: Acao;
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

interface Grupo {
	nome: string | null;
	itens: Item[];
}

/** Separa por situação, sem grupos vazios; sem situações, é um grupo só. */
function agrupar(modelo: Modelo, itens: Item[]): Grupo[] {
	if (!modelo.situacoes) return [{ nome: null, itens }];
	return modelo.situacoes
		.map((nome) => ({
			nome,
			itens: itens.filter((i) => modelo.situacaoDe?.(i) === nome),
		}))
		.filter((g) => g.itens.length > 0);
}

function Lista({
	modelo,
	titulo,
	conteudo,
	aplicar,
	buscar,
	outras,
}: Props & { modelo: Modelo }) {
	const itens = useMemo(() => lerItens(conteudo, modelo), [conteudo, modelo]);
	const dados = useMemo(() => lerPropriedades(conteudo), [conteudo]);
	const [aberto, setAberto] = useState<Aberto | null>(null);

	const { finalizacao } = modelo;
	const travada = finalizacao !== undefined && !!dados.finalizada;
	const criada = finalizacao && dataDeCriacao(dados);
	const resumo = modelo.resumo(itens);

	return (
		<div className="itan-tela">
			<header className="itan-topo">
				<h1 className="itan-titulo">{titulo}</h1>
				<div className="itan-resumo" aria-live="polite">
					{resumo}
				</div>
			</header>
			{criada && (
				<div className="itan-criada">Criada em {dataLegivel(criada)}</div>
			)}
			<Propriedades
				modelo={modelo}
				dados={dados}
				onSalvar={(novos) =>
					aplicar((t) => editarPropriedades(t, novos))
				}
			/>

			{!travada && (
				<div className="itan-novo">
					<Formulario
						camada={modelo.item}
						buscar={buscar}
						onEnviar={(valores) =>
							aplicar((t) => adicionarItem(t, modelo.item, valores))
						}
					/>
				</div>
			)}

			{itens.length === 0 && !travada && (
				<div className="itan-vazio">
					Nada por aqui ainda. Complete a frase acima para começar.
				</div>
			)}

			{agrupar(modelo, itens).map((grupo) => (
				<section key={grupo.nome ?? ''}>
					{grupo.nome && (
						<h2 className="itan-situacao">
							{grupo.nome} <span>{grupo.itens.length}</span>
						</h2>
					)}
					<ul className="itan-lista">
						{grupo.itens.map((item) => (
							<ItemDaLista
								key={item.linha}
								modelo={modelo}
								item={item}
								travada={travada}
								estaAberto={(acao, alvo) =>
									aberto?.acao === acao &&
									aberto.linha === alvo.linha &&
									aberto.texto === alvo.texto
								}
								abrir={(acao, { linha, texto }) =>
									setAberto({ acao, linha, texto })
								}
								fechar={() => setAberto(null)}
								aplicar={aplicar}
								buscar={buscar}
								outras={outras}
							/>
						))}
					</ul>
				</section>
			))}

			{finalizacao && (itens.length > 0 || travada) && (
				<Finalizacao
					textos={finalizacao}
					finalizada={dados.finalizada}
					resumo={resumo}
					onMudar={(finalizada) => {
						const gravou = aplicar((t) =>
							editarPropriedades(t, { finalizada }),
						);
						if (gravou) setAberto(null);
						return gravou;
					}}
				/>
			)}
		</div>
	);
}
