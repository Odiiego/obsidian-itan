import { requestUrl } from 'obsidian';
import { extrairMetadados, type Metadados } from '../core/metadados';

const LIMITE_MS = 10_000;

/** Falha se a página não abrir ou demorar demais. */
export async function buscarMetadados(url: string): Promise<Metadados> {
	const limite = new Promise<never>((_, falhar) => {
		window.setTimeout(
			() => falhar(new Error('A página demorou demais.')),
			LIMITE_MS,
		);
	});
	const resposta = await Promise.race([
		requestUrl({ url, headers: { 'Accept-Language': 'pt-BR,pt;q=0.9' } }),
		limite,
	]);
	return extrairMetadados(resposta.text);
}
