const LINK = /\[([^\]]*)\]\((https?:\/\/\S+?)\)/g;

/** Mostra a frase como está na nota, com os links clicáveis. */
export function TextoDaFrase({ texto }: { texto: string }) {
	// split com dois grupos devolve: texto, título, endereço, texto…
	const partes = texto.split(LINK);
	return (
		<span className="itan-texto">
			{partes.map((parte, i) => {
				if (i % 3 === 0) return parte;
				if (i % 3 === 2) return null;
				return (
					<a
						key={i}
						href={partes[i + 1]}
						target="_blank"
						rel="noopener noreferrer"
					>
						{parte}
					</a>
				);
			})}
		</span>
	);
}
