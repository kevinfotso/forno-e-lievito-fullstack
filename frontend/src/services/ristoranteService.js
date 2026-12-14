import client from '../api/client.js';

export async function get(endpoint, params) {
	const response = await client.get(endpoint, { params });
	return response.data;
}

export async function post(endpoint, data) {
	const response = await client.post(endpoint, data);
	return response.data;
}

export async function put(endpoint, data) {
	const response = await client.put(endpoint, data);
	return response.data;
}

export async function remove(endpoint) {
	const response = await client.delete(endpoint);
	return response.data;
}

export const getCategorie = (params) => get('/categorie', params);
export const getCategoria = (id) => get(`/categorie/${id}`);
export const createCategoria = (data) => post('/categorie', data);
export const updateCategoria = (id, data) => put(`/categorie/${id}`, data);
export const deleteCategoria = (id) => remove(`/categorie/${id}`);

export const getProdotti = (params) => get('/prodotti', params);
export const getProdotto = (id) => get(`/prodotti/${id}`);
export const createProdotto = (data) => post('/prodotti', data);
export const updateProdotto = (id, data) => put(`/prodotti/${id}`, data);
export const deleteProdotto = (id) => remove(`/prodotti/${id}`);

export const createPrenotazione = (data) => post('/prenotazioni', data);
export const updatePrenotazioneStatus = (id, stato) =>
	put(`/admin/prenotazioni/${id}/stato`, { stato });
export const getOccupiedTables = (data, ora) =>
	get('/prenotazioni/tavoli-occupati', { data, ora });
export const createContatto = (data) => post('/contatti', data);

async function getAllPages(fetchPage, params = {}) {
	const pageSize = 100;
	const firstPage = await fetchPage({ ...params, page: 0, size: pageSize });
	const remainingPageCount = firstPage.totalPages - 1;

	if (remainingPageCount <= 0) {
		return firstPage.content;
	}

	const remainingPages = await Promise.all(
		Array.from({ length: remainingPageCount }, (_, index) =>
			fetchPage({ ...params, page: index + 1, size: pageSize }),
		),
	);

	return firstPage.content.concat(...remainingPages.map((page) => page.content));
}

export const getAllCategorie = (params) => getAllPages(getCategorie, params);
export const getAllProdotti = (params) => getAllPages(getProdotti, params);
export const getAdminPrenotazioni = () => get('/admin/prenotazioni');
export const getAdminContatti = () => get('/admin/contatti');

export async function getAdminSession() {
	await get('/admin/session');
	return true;
}

export async function loginAdmin(credentials) {
	return post('/auth/token', credentials);
}

export function logoutAdmin() {
	return post('/auth/logout');
}
