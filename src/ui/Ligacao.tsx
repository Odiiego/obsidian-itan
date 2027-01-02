import { useEffect, useState } from 'react';
import type { Referencia } from '../motor/campos';
import { BotaoExcluir } from './BotaoExcluir';
import type { OutrasListas } from './outrasListas';

interface Props {
	alvo: Referencia;
	outras: OutrasListas;
	onExcluir: () => void;
}

/** "Duna em Livros para comprar · a partir de R$ 54,90", sempre lido de lá. */
export function Ligacao({ alvo: { nota, id }, outras, onExcluir }: Props) {
	const [achado, setAchado] =
		useState<Awaited<ReturnType<OutrasListas['buscar']>>>();

	useEffect(() => {
		let pedido = 0;
		const ler = () => {
			const este = ++pedido;
			outras.buscar({ nota, id }).then(
				(r) => este === pedido && setAchado(r),
				() => este === pedido && setAchado(null),
			);
		};
		ler();
		const parar = outras.observar(ler);
		return () => {
			pedido = -1;
			parar();
		};
	}, [outras, nota, id]);

	const lista = nota.split('/').at(-1) ?? nota;
	const abrir = (
		<button
			type="button"
			className="itan-link"
			onClick={() => outras.abrir({ nota, id })}
		>
			{lista}
		</button>
	);
	return (
		<div className="itan-linha">
			<div className="itan-conteudo">
				<span className="itan-texto">
					{achado === null ? (
						<>Não encontrei este item em {abrir}</>
					) : (
						<>
							Comprar {achado?.nome} em {abrir}
						</>
					)}
				</span>
				{achado && (
					<span className="itan-detalhe">
						{achado.detalhe}
					</span>
				)}
			</div>
			<div className="itan-acoes">
				<BotaoExcluir
					nome={`ligação com ${lista}`}
					onConfirmar={onExcluir}
				/>
			</div>
		</div>
	);
}
