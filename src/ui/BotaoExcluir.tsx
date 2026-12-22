import { useState } from 'react';

export function BotaoExcluir({ onConfirmar }: { onConfirmar: () => void }) {
	const [armado, setArmado] = useState(false);
	return (
		<button
			className={armado ? 'vg-excluir vg-excluir-armado' : 'vg-excluir'}
			title="Excluir"
			onClick={() => {
				if (armado) onConfirmar();
				else setArmado(true);
			}}
			onBlur={() => setArmado(false)}
			onMouseLeave={() => setArmado(false)}
		>
			{armado ? 'Excluir?' : '×'}
		</button>
	);
}
