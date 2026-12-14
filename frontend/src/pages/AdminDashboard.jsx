import { useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useWebAppData } from '../context/useWebAppData.js';
import useLogout from '../hooks/useLogout.js';
import {
	createCategoria,
	createProdotto,
	deleteCategoria,
	deleteProdotto,
	updateCategoria,
	updateProdotto,
	updatePrenotazioneStatus,
} from '../services/ristoranteService.js';

const PAGE_SIZE = 20;

const createEmptyForm = () => ({
	nome: '',
	sku: '',
	descrizione: '',
	immagineUrl: '',
	prezzo: '',
	giacenza: '',
	attivo: true,
	categoriaId: '',
});

function getErrorMessage(error, fallback) {
	const message = error?.response?.data?.message;
	return typeof message === 'string' ? message : fallback;
}

function formatBookingDate(value, lang) {
	if (!value) {
		return '—';
	}

	const date = new Date(value);
	return Number.isNaN(date.getTime())
		? value
		: new Intl.DateTimeFormat(lang, {
				dateStyle: 'medium',
				timeStyle: 'short',
			}).format(date);
}

function formatBookingTotal(value, formatter) {
	if (value === null || value === undefined) {
		return '';
	}

	const amount = Number(value);
	return Number.isFinite(amount) ? formatter.format(amount) : '';
}

export default function AdminDashboard() {
	const { lang, t } = useLanguage();
	const { webAppData, downloadAllAppData } = useWebAppData();
	const products = webAppData.prodotti;
	const categories = webAppData.categorie;
	const bookings = webAppData.prenotazioni;
	const loading = webAppData.loading;
	const loadError = webAppData.error
		? t('admin.loadError')
		: '';
	const bookingPriceFormatter = useMemo(
		() => new Intl.NumberFormat(lang, { style: 'currency', currency: 'EUR' }),
		[lang],
	);
	const categoriesLoading = loading;
	const categoryError = loadError;
	const [activeTab, setActiveTab] = useState('bookings');
	const [page, setPage] = useState(0);
	const totalPages = Math.ceil(products.length / PAGE_SIZE);
	const pageInfo = {
		number: page,
		totalPages,
		totalElements: products.length,
		first: page === 0,
		last: page >= totalPages - 1,
	};
	const visibleProducts = products.slice(
		page * PAGE_SIZE,
		(page + 1) * PAGE_SIZE,
	);
	const [categoryFormOpen, setCategoryFormOpen] = useState(false);
	const [editingCategoryId, setEditingCategoryId] = useState(null);
	const [categoryFormValues, setCategoryFormValues] = useState({
		nome: '',
		descrizione: '',
		attivo: true,
	});
	const [categoryFormError, setCategoryFormError] = useState('');
	const [categorySaving, setCategorySaving] = useState(false);
	const [deletingCategoryId, setDeletingCategoryId] = useState(null);
	const [formOpen, setFormOpen] = useState(false);
	const [editingId, setEditingId] = useState(null);
	const [formValues, setFormValues] = useState(createEmptyForm);
	const [formError, setFormError] = useState('');
	const [saving, setSaving] = useState(false);
	const [deletingId, setDeletingId] = useState(null);
	const [actionError, setActionError] = useState('');
	const [statusMessage, setStatusMessage] = useState('');
	const [bookingActionError, setBookingActionError] = useState('');
	const [bookingStatusMessage, setBookingStatusMessage] = useState('');
	const [updatingBookingId, setUpdatingBookingId] = useState(null);
	const logout = useLogout();

	async function handleBookingStatusChange(bookingId, stato) {
		setBookingActionError('');
		setBookingStatusMessage('');
		setUpdatingBookingId(bookingId);

		try {
			await updatePrenotazioneStatus(bookingId, stato);
			await downloadAllAppData(true);
			setBookingStatusMessage(
				stato === 'CONFERMATA'
					? 'admin.bookingConfirmed'
					: 'admin.bookingRejected',
			);
		} catch {
			setBookingActionError('admin.bookingStatusError');
		} finally {
			setUpdatingBookingId(null);
		}
	}

	function openCreateForm() {
		setEditingId(null);
		setFormValues(createEmptyForm());
		setFormError('');
		setActionError('');
		setStatusMessage('');
		setFormOpen(true);
	}

	function openEditForm(product) {
		setEditingId(product.id);
		setFormValues({
			nome: product.nome ?? '',
			sku: product.sku ?? '',
			descrizione: product.descrizione ?? '',
			immagineUrl: product.immagineUrl ?? '',
			prezzo: product.prezzo == null ? '' : String(product.prezzo),
			giacenza: product.giacenza == null ? '' : String(product.giacenza),
			attivo: product.attivo ?? true,
			categoriaId:
				product.categoriaId == null ? '' : String(product.categoriaId),
		});
		setFormError('');
		setActionError('');
		setStatusMessage('');
		setFormOpen(true);
	}

	function openCreateCategoryForm() {
		setEditingCategoryId(null);
		setCategoryFormValues({ nome: '', descrizione: '', attivo: true });
		setCategoryFormError('');
		setCategoryFormOpen(true);
	}

	function openEditCategoryForm(category) {
		setEditingCategoryId(category.id);
		setCategoryFormValues({
			nome: category.nome ?? '',
			descrizione: category.descrizione ?? '',
			attivo: category.attivo ?? true,
		});
		setCategoryFormError('');
		setCategoryFormOpen(true);
	}

	function closeCategoryForm() {
		setCategoryFormOpen(false);
		setEditingCategoryId(null);
		setCategoryFormError('');
	}

	function closeForm() {
		setFormOpen(false);
		setEditingId(null);
		setFormError('');
	}

	async function handleCategorySubmit(event) {
		event.preventDefault();
		setCategoryFormError('');
		setActionError('');
		setStatusMessage('');
		setCategorySaving(true);

		const payload = {
			nome: categoryFormValues.nome.trim(),
			descrizione: categoryFormValues.descrizione.trim() || null,
			attivo: categoryFormValues.attivo,
		};

		try {
			if (editingCategoryId === null) {
				await createCategoria(payload);
			} else {
				await updateCategoria(editingCategoryId, payload);
			}

			closeCategoryForm();
			await downloadAllAppData();
			setStatusMessage(
				editingCategoryId === null
					? 'admin.categoryAdded'
					: 'admin.categoryUpdated',
			);
		} catch (error) {
			setCategoryFormError(
				getErrorMessage(
					error,
					'admin.categorySaveError',
				),
			);
		} finally {
			setCategorySaving(false);
		}
	}

	async function handleCategoryDelete(category) {
		if (!window.confirm(t('admin.confirmDeleteCategory', { name: category.nome }))) {
			return;
		}

		setDeletingCategoryId(category.id);
		setActionError('');
		setStatusMessage('');

		try {
			await deleteCategoria(category.id);
			await downloadAllAppData();
			setStatusMessage('admin.categoryDeleted');
		} catch (error) {
			setActionError(
				getErrorMessage(
					error,
					'admin.categoryDeleteError',
				),
			);
		} finally {
			setDeletingCategoryId(null);
		}
	}

	async function handleSubmit(event) {
		event.preventDefault();
		setFormError('');
		setActionError('');
		setStatusMessage('');
		setSaving(true);

		const payload = {
			nome: formValues.nome.trim(),
			sku: formValues.sku.trim() || null,
			descrizione: formValues.descrizione.trim() || null,
			immagineUrl: formValues.immagineUrl.trim() || null,
			prezzo: Number(formValues.prezzo),
			giacenza: formValues.giacenza === '' ? null : Number(formValues.giacenza),
			attivo: formValues.attivo,
			categoriaId: Number(formValues.categoriaId),
		};

		try {
			if (editingId === null) {
				await createProdotto(payload);
				setPage(0);
			} else {
				await updateProdotto(editingId, payload);
			}

			setFormOpen(false);
			setEditingId(null);
			await downloadAllAppData();
			setStatusMessage(
				editingId === null ? 'admin.productAdded' : 'admin.productUpdated',
			);
		} catch (error) {
			setFormError(
				getErrorMessage(error, 'admin.productSaveError'),
			);
		} finally {
			setSaving(false);
		}
	}

	async function handleDelete(product) {
		if (!window.confirm(t('admin.confirmDeleteProduct', { name: product.nome }))) {
			return;
		}

		setDeletingId(product.id);
		setActionError('');
		setStatusMessage('');

		try {
			await deleteProdotto(product.id);

			if (visibleProducts.length === 1 && page > 0) {
				setPage((currentPage) => currentPage - 1);
			}
			await downloadAllAppData();
			setStatusMessage('admin.productDeleted');
		} catch (error) {
			setActionError(getErrorMessage(error, 'admin.productDeleteError'));
		} finally {
			setDeletingId(null);
		}
	}

	function updateField(event) {
		const { name, value, type, checked } = event.target;
		setFormValues((currentValues) => ({
			...currentValues,
			[name]: type === 'checkbox' ? checked : value,
		}));
	}

	function updateCategoryField(event) {
		const { name, value, type, checked } = event.target;
		setCategoryFormValues((currentValues) => ({
			...currentValues,
			[name]: type === 'checkbox' ? checked : value,
		}));
	}

	return (
		<main className="admin-page">
			<div className="container">
				<header className="admin-header">
					<div>
						<span className="section-eyebrow">{t('admin.staffArea')}</span>
						<h1>{t('admin.title')}</h1>
						<p>{t('admin.intro')}</p>
					</div>
					<button className="btn-secondary admin-logout" type="button" onClick={logout}>
						{t('admin.logout')}
					</button>
				</header>

				<div className="admin-tabs" role="tablist" aria-label={t('admin.tabsAria')}>
					<button
						id="bookings-tab"
						className={`admin-tab${activeTab === 'bookings' ? ' is-active' : ''}`}
						type="button"
						role="tab"
						aria-selected={activeTab === 'bookings'}
						aria-controls="bookings-panel"
						onClick={() => setActiveTab('bookings')}
					>
						{t('admin.bookingsTab')}
						<span className="admin-tab-count">{bookings.length}</span>
					</button>
					<button
						id="menu-tab"
						className={`admin-tab${activeTab === 'menu' ? ' is-active' : ''}`}
						type="button"
						role="tab"
						aria-selected={activeTab === 'menu'}
						aria-controls="menu-panel"
						onClick={() => setActiveTab('menu')}
					>
						{t('admin.menuTab')}
					</button>
				</div>

				<section
					className="admin-bookings-panel"
					id="bookings-panel"
					role="tabpanel"
					aria-labelledby="bookings-tab"
					hidden={activeTab !== 'bookings'}
				>
					<div className="admin-bookings-heading">
						<div>
							<h2>{t('admin.bookingsTitle')}</h2>
							<p>{t('admin.recentBookings')}</p>
						</div>
						<span className="admin-bookings-total">
							{bookings.length}{' '}
							{t(bookings.length === 1 ? 'admin.requestOne' : 'admin.requestMany')}
						</span>
					</div>

					{bookingStatusMessage && (
						<p className="admin-notice" role="status">
							{t(bookingStatusMessage)}
						</p>
					)}
					{bookingActionError && (
						<p className="admin-error" role="alert">
							{t(bookingActionError)}
						</p>
					)}

					{loading && (
						<p className="menu-message" role="status">
							{t('admin.loadingBookings')}
						</p>
					)}

					{loadError && (
						<div className="menu-message error-message" role="alert">
							<p>{loadError}</p>
							<button
								className="btn-primary"
								type="button"
								onClick={() => void downloadAllAppData(true)}
							>
								{t('admin.retry')}
							</button>
						</div>
					)}

					{!loading && !loadError && bookings.length === 0 && (
						<p className="menu-message">
							{t('admin.noBookings')}
						</p>
					)}

					{!loading && !loadError && bookings.length > 0 && (
						<div className="admin-table-wrap">
							<table className="admin-table admin-bookings-table">
								<thead>
									<tr>
										<th scope="col">{t('admin.customer')}</th>
										<th scope="col">{t('admin.modeTable')}</th>
										<th scope="col">{t('admin.dateTime')}</th>
										<th scope="col">{t('admin.guests')}</th>
										<th scope="col">{t('admin.customOrder')}</th>
										<th scope="col">{t('admin.customerNotes')}</th>
										<th scope="col">{t('admin.status')}</th>
										<th scope="col">{t('admin.actions')}</th>
									</tr>
								</thead>
								<tbody>
									{bookings.map((booking) => (
										<tr key={booking.id}>
											<td>
												<strong>{booking.nome}</strong>
												<span className="admin-secondary-text">
													{booking.email}
												</span>
												<span className="admin-secondary-text">
													{booking.telefono}
												</span>
											</td>
											<td>
												<strong>
													{booking.tipoOrdine === 'ASPORTO'
														? t('admin.orderPickup')
														: t('admin.orderDineIn')}
												</strong>
												<span className="admin-secondary-text">
													{booking.numeroTavolo
														? t('admin.table', { table: booking.numeroTavolo })
														: booking.tipoOrdine === 'ASPORTO'
															? t('admin.pickup')
															: t('admin.tableMissing')}
												</span>
											</td>
											<td>{formatBookingDate(booking.dataOra, lang)}</td>
											<td>{booking.persone}</td>
											<td className="admin-booking-note">
												{booking.dettaglioOrdine || '—'}
												{formatBookingTotal(booking.totaleStimato, bookingPriceFormatter) && (
													<strong className="admin-order-total">
														{t('admin.estimate', {
															total: formatBookingTotal(
																booking.totaleStimato,
																bookingPriceFormatter,
															),
														})}
													</strong>
												)}
											</td>
											<td className="admin-booking-note">
												{booking.note || '—'}
											</td>
											<td>
												<span
													className={`status-pill${booking.stato === 'IN_ATTESA' ? ' status-pill-pending' : booking.stato === 'CONFERMATA' ? ' status-pill-confirmed' : booking.stato === 'RIFIUTATA' ? ' status-pill-rejected' : ''}`}
												>
													{booking.stato === 'IN_ATTESA'
														? t('admin.statusPending')
														: booking.stato === 'CONFERMATA'
															? t('admin.statusConfirmed')
															: booking.stato === 'RIFIUTATA'
																? t('admin.statusRejected')
																: booking.stato || t('admin.received')}
												</span>
											</td>
											<td>
												{booking.stato === 'IN_ATTESA' && (
													<div className="admin-row-actions">
														<button
															className="btn-primary admin-status-action"
															disabled={updatingBookingId === booking.id}
															onClick={() =>
																void handleBookingStatusChange(
																	booking.id,
																	'CONFERMATA',
																)
															}
															type="button"
														>
															{updatingBookingId === booking.id
																? t('admin.updatingBooking')
																: t('admin.confirmBooking')}
														</button>
														<button
															className="btn-secondary admin-status-action"
															disabled={updatingBookingId === booking.id}
															onClick={() =>
																void handleBookingStatusChange(
																	booking.id,
																	'RIFIUTATA',
																)
															}
															type="button"
														>
															{updatingBookingId === booking.id
																? t('admin.updatingBooking')
																: t('admin.rejectBooking')}
														</button>
													</div>
												)}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					)}
				</section>

				<section
					className="admin-menu-panel"
					id="menu-panel"
					role="tabpanel"
					aria-labelledby="menu-tab"
					hidden={activeTab !== 'menu'}
				>
				<div className="admin-toolbar">
					<p>
						{t('admin.productsTotal', { count: pageInfo.totalElements })}
					</p>
					<button className="btn-primary" type="button" onClick={openCreateForm}>
						{t('admin.add')}
					</button>
				</div>

				{statusMessage && (
					<p className="admin-notice" role="status">
						{t(statusMessage)}
					</p>
				)}
				{actionError && (
					<p className="admin-error" role="alert">
						{t(actionError)}
					</p>
				)}

				{formOpen && (
					<section className="admin-form-panel" aria-labelledby="product-form-title">
						<div className="admin-form-heading">
							<h2 id="product-form-title">
								{t(editingId === null ? 'admin.addProduct' : 'admin.editProduct')}
							</h2>
							<button
								className="admin-text-button"
								type="button"
								onClick={closeForm}
								disabled={saving}
							>
								{t('admin.cancel')}
							</button>
						</div>

						{categoriesLoading && (
							<p className="menu-message" role="status">
								{t('admin.loadingCategories')}
							</p>
						)}
						{!categoriesLoading && categoryError && (
							<p className="admin-error" role="alert">
								{categoryError}
							</p>
						)}
						{!categoriesLoading && !categoryError && categories.length === 0 && (
							<p className="admin-error" role="alert">
								{t('admin.noCategoriesForProduct')}
							</p>
						)}

						<form className="admin-form" onSubmit={handleSubmit}>
							<label className="form-field">
								<span>{t('admin.name')}</span>
								<input
									name="nome"
									type="text"
									maxLength="150"
									required
									value={formValues.nome}
									onChange={updateField}
								/>
							</label>

							<label className="form-field">
								<span>{t('admin.category')}</span>
								<select
									name="categoriaId"
									required
									value={formValues.categoriaId}
									onChange={updateField}
									disabled={
										categoriesLoading ||
										Boolean(categoryError) ||
										categories.length === 0
									}
								>
									<option value="">{t('admin.selectCategory')}</option>
									{categories.map((category) => (
										<option key={category.id} value={category.id}>
											{category.nome}
										</option>
									))}
								</select>
							</label>

							<label className="form-field">
								<span>{t('admin.price')}</span>
								<input
									name="prezzo"
									type="number"
									min="0.01"
									step="0.01"
									required
									value={formValues.prezzo}
									onChange={updateField}
								/>
							</label>

							<label className="form-field">
								<span>SKU</span>
								<input
									name="sku"
									type="text"
									value={formValues.sku}
									onChange={updateField}
								/>
							</label>

							<label className="form-field">
								<span>{t('admin.stock')}</span>
								<input
									name="giacenza"
									type="number"
									min="0"
									step="1"
									value={formValues.giacenza}
									onChange={updateField}
								/>
							</label>

							<label className="form-field">
								<span>{t('admin.imageUrl')}</span>
								<input
									name="immagineUrl"
									type="text"
									maxLength="2048"
									value={formValues.immagineUrl}
									onChange={updateField}
								/>
							</label>

							<label className="form-field admin-description-field">
								<span>{t('admin.description')}</span>
								<textarea
									name="descrizione"
									rows="3"
									value={formValues.descrizione}
									onChange={updateField}
								/>
							</label>

							<label className="admin-checkbox">
								<input
									name="attivo"
									type="checkbox"
									checked={formValues.attivo}
									onChange={updateField}
								/>
								<span>{t('admin.activeProduct')}</span>
							</label>

							{formError && (
								<p className="admin-error admin-form-error" role="alert">
									{t(formError)}
								</p>
							)}

							<div className="admin-form-actions">
								<button className="btn-secondary" type="button" onClick={closeForm}>
									{t('admin.cancel')}
								</button>
								<button
									className="btn-primary"
									type="submit"
									disabled={
										saving ||
										categoriesLoading ||
										categories.length === 0 ||
										Boolean(categoryError)
									}
								>
									{saving ? t('admin.saveLoading') : t('admin.saveProduct')}
								</button>
							</div>
						</form>
					</section>
				)}

				{loading && (
					<p className="menu-message" role="status">
						{t('admin.loadingProducts')}
					</p>
				)}

				{loadError && (
					<div className="menu-message error-message" role="alert">
						<p>{loadError}</p>
						<button
							className="btn-primary"
							type="button"
							onClick={() => void downloadAllAppData()}
						>
							{t('admin.retry')}
						</button>
					</div>
				)}

				{!loading && !loadError && products.length === 0 && (
					<p className="menu-message">{t('admin.noProducts')}</p>
				)}

				{!loading && !loadError && products.length > 0 && (
					<div className="admin-table-wrap">
						<table className="admin-table">
							<thead>
								<tr>
									<th scope="col">{t('admin.name')}</th>
									<th scope="col">{t('admin.category')}</th>
									<th scope="col">{t('admin.price')}</th>
									<th scope="col">{t('admin.stock')}</th>
									<th scope="col">{t('admin.status')}</th>
									<th scope="col">{t('admin.actions')}</th>
								</tr>
							</thead>
							<tbody>
								{visibleProducts.map((product) => (
									<tr key={product.id}>
										<td>
											<strong>{product.nome}</strong>
											{product.sku && (
												<span className="admin-secondary-text">{product.sku}</span>
											)}
										</td>
										<td>{product.categoriaNome || '—'}</td>
										<td>
											{new Intl.NumberFormat(lang, {
												style: 'currency',
												currency: 'EUR',
											}).format(Number(product.prezzo))}
										</td>
										<td>{product.giacenza ?? '—'}</td>
										<td>
											<span
												className={`status-pill${product.attivo ? ' status-pill-active' : ''}`}
											>
												{product.attivo ? t('admin.active') : t('admin.inactive')}
											</span>
										</td>
										<td>
											<div className="admin-row-actions">
												<button
													className="admin-text-button"
													type="button"
													onClick={() => openEditForm(product)}
													disabled={deletingId !== null}
												>
													{t('admin.edit')}
												</button>
												<button
													className="admin-text-button admin-delete-button"
													type="button"
													onClick={() => handleDelete(product)}
													disabled={deletingId !== null}
												>
													{deletingId === product.id
														? t('admin.deleting')
														: t('admin.delete')}
												</button>
											</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}

				{!loading && !loadError && pageInfo.totalPages > 1 && (
					<nav className="admin-pagination" aria-label={t('admin.pagination')}>
						<button
							className="btn-secondary"
							type="button"
							onClick={() => setPage((currentPage) => currentPage - 1)}
							disabled={pageInfo.first}
						>
							{t('admin.previous')}
						</button>
						<span>
							{t('admin.pageOf', {
								current: pageInfo.number + 1,
								total: pageInfo.totalPages,
							})}
						</span>
						<button
							className="btn-secondary"
							type="button"
							onClick={() => setPage((currentPage) => currentPage + 1)}
							disabled={pageInfo.last}
						>
							{t('admin.next')}
						</button>
					</nav>
				)}

				<section className="admin-category-section" aria-labelledby="categories-title">
					<div className="admin-category-header">
						<div>
							<h2 id="categories-title">{t('admin.categories')}</h2>
							<p>{t('admin.categoriesRequired')}</p>
						</div>
						<button
							className="btn-primary"
							type="button"
							onClick={openCreateCategoryForm}
						>
							{t('admin.addCategory')}
						</button>
					</div>

					{categoryError && (
						<div className="admin-error" role="alert">
							<p>{categoryError}</p>
							<button
								className="admin-text-button"
								type="button"
								onClick={() => void downloadAllAppData()}
							>
								{t('admin.retry')}
							</button>
						</div>
					)}

					{categoryFormOpen && (
						<section className="admin-form-panel" aria-labelledby="category-form-title">
							<div className="admin-form-heading">
								<h3 id="category-form-title">
									{editingCategoryId === null
										? t('admin.addCategory')
										: t('admin.editCategory')}
								</h3>
								<button
									className="admin-text-button"
									type="button"
									onClick={closeCategoryForm}
									disabled={categorySaving}
								>
									{t('admin.cancel')}
								</button>
							</div>

							<form
								className="admin-form"
								onSubmit={handleCategorySubmit}
							>
								<label className="form-field">
									<span>{t('admin.name')}</span>
									<input
										name="nome"
										type="text"
										maxLength="100"
										required
										value={categoryFormValues.nome}
										onChange={updateCategoryField}
									/>
								</label>

								<label className="form-field admin-description-field">
									<span>{t('admin.description')}</span>
									<textarea
										name="descrizione"
										rows="3"
										value={categoryFormValues.descrizione}
										onChange={updateCategoryField}
									/>
								</label>

								<label className="admin-checkbox">
									<input
										name="attivo"
										type="checkbox"
										checked={categoryFormValues.attivo}
										onChange={updateCategoryField}
									/>
									<span>{t('admin.categoryActive')}</span>
								</label>

								{categoryFormError && (
									<p className="admin-error admin-form-error" role="alert">
										{t(categoryFormError)}
									</p>
								)}

								<div className="admin-form-actions">
									<button
										className="btn-secondary"
										type="button"
										onClick={closeCategoryForm}
									>
										{t('admin.cancel')}
									</button>
									<button
										className="btn-primary"
										type="submit"
										disabled={categorySaving}
									>
										{categorySaving
											? t('admin.saveLoading')
											: t('admin.saveCategory')}
									</button>
								</div>
							</form>
						</section>
					)}

					{categoriesLoading && (
						<p className="menu-message" role="status">
							{t('admin.loadingCategories')}
						</p>
					)}

					{!categoriesLoading &&
						!categoryError &&
						categories.length === 0 && (
							<p className="menu-message">{t('admin.noCategories')}</p>
						)}

					{!categoriesLoading &&
						!categoryError &&
						categories.length > 0 && (
							<div className="admin-table-wrap">
								<table className="admin-table">
									<thead>
										<tr>
											<th scope="col">{t('admin.name')}</th>
											<th scope="col">{t('admin.description')}</th>
											<th scope="col">{t('admin.products')}</th>
											<th scope="col">{t('admin.status')}</th>
											<th scope="col">{t('admin.actions')}</th>
										</tr>
									</thead>
									<tbody>
										{categories.map((category) => (
											<tr key={category.id}>
												<td>
													<strong>{category.nome}</strong>
												</td>
												<td>{category.descrizione || '—'}</td>
												<td>{category.numeroProdotti ?? 0}</td>
												<td>
													<span
														className={`status-pill${category.attivo ? ' status-pill-active' : ''}`}
													>
														{category.attivo
															? t('admin.activeCategory')
															: t('admin.inactiveCategory')}
													</span>
												</td>
												<td>
													<div className="admin-row-actions">
														<button
															className="admin-text-button"
															type="button"
															onClick={() =>
																openEditCategoryForm(category)
															}
															disabled={deletingCategoryId !== null}
														>
															{t('admin.edit')}
														</button>
														<button
															className="admin-text-button admin-delete-button"
															type="button"
															onClick={() =>
																handleCategoryDelete(category)
															}
															disabled={deletingCategoryId !== null}
														>
															{deletingCategoryId === category.id
																? t('admin.deleting')
																: t('admin.delete')}
														</button>
													</div>
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						)}
				</section>
				</section>
			</div>
		</main>
	);
}
