import { requestUrl } from 'obsidian';
import { extrairMetadados, type Metadados } from '../core/metadados';

export async function buscarMetadados(url: string): Promise<Metadados> {
	const resposta = await requestUrl({
		url,
		headers: { 'Accept-Language': 'pt-BR,pt;q=0.9' },
	});
	return extrairMetadados(resposta.text);
}
