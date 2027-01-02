import type { ReactNode } from 'react';
import type { Camada, Destaque } from '../modelos';
import type { Campos, Valores } from '../motor/frase';
import { fraseVisivel, type Linha } from '../motor/lista';
import { BotaoExcluir } from './BotaoExcluir';
import { Formulario } from './Formulario';
import { TextoDaFrase } from './TextoDaFrase';
import type { BuscarMetadados } from './useBuscaDeLink';

interface Props<C extends Campos> {
	camada: Camada<C>;
	linha: Linha & { marcado: boolean; valores: Valores<C> };
	destaque?: Destaque;
	editando: boolean;
	/** Só leitura: a lista já foi finalizada. */
	travada?: boolean;
	buscar: BuscarMetadados;
	onMarcar: (marcado: boolean) => void;
	onAbrirEdicao: () => void;
	onFecharEdicao: () => void;
	onSalvar: (valores: Valores<C>) => boolean;
	onExcluir: () => void;
	children?: ReactNode;
}

/** Uma frase da nota com suas ações; serve para itens e sub-itens. */
export function LinhaDaLista<C extends Campos>({
	camada,
	linha,
	destaque,
	editando,
	travada,
	buscar,
	onMarcar,
	onAbrirEdicao,
	onFecharEdicao,
	onSalvar,
	onExcluir,
	children,
}: Props<C>) {
	if (editando) {
		return (
			<Formulario
				camada={camada}
				valores={linha.valores}
				focar
				buscar={buscar}
				onEnviar={onSalvar}
				onCancelar={onFecharEdicao}
			/>
		);
	}

	const frase = fraseVisivel(camada.frase, linha);
	// leitores de tela não precisam ouvir o endereço inteiro
	const nome = frase.replace(/\[([^\]]*)\]\(\S+?\)/g, '$1');
	return (
		<div className={`itan-linha ${camada.checkbox && linha.marcado ? 'is-marcado' : ''}`}>
			{camada.checkbox && (
				<input
					type="checkbox"
					aria-label={nome}
					checked={linha.marcado}
					disabled={travada}
					onChange={(e) => onMarcar(e.target.checked)}
				/>
			)}
			<div className="itan-conteudo">
				<TextoDaFrase texto={frase} />
				{destaque?.selo && (
					<span className="itan-selo">{destaque.selo}</span>
				)}
				{destaque?.detalhe && (
					<span className="itan-detalhe">{destaque.detalhe}</span>
				)}
			</div>
			{!travada && (<div className="itan-acoes">
				<button
					type="button"
					className="itan-discreto"
					aria-label={`Editar: ${nome}`}
					onClick={onAbrirEdicao}
				>
					editar
				</button>
				<BotaoExcluir nome={nome} onConfirmar={onExcluir} />
			</div>)}
			{children}
		</div>
	);
}
