// caracteres que o Obsidian não aceita em nomes de nota
const PROIBIDOS = /[\\/:*?"<>|#^[\]]/g;

export function nomeDeArquivo(nome: string): string {
	return nome
		.replace(PROIBIDOS, '')
		.replace(/\s+/g, ' ')
		.trim()
		.replace(/^\.+/, '');
}
