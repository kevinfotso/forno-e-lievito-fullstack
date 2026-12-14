import { useMemo } from 'react';
import { Clock3, Users } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

const TABLES = [
	{ id: 'T1', seats: 2, zone: 'main' },
	{ id: 'T2', seats: 4, zone: 'main' },
	{ id: 'T3', seats: 4, zone: 'main' },
	{ id: 'T4', seats: 6, zone: 'main' },
	{ id: 'T5', seats: 2, zone: 'oven' },
	{ id: 'T6', seats: 4, zone: 'oven' },
	{ id: 'T7', seats: 6, zone: 'oven' },
	{ id: 'T8', seats: 2, zone: 'terrace' },
	{ id: 'T9', seats: 4, zone: 'terrace' },
	{ id: 'T10', seats: 6, zone: 'terrace' },
];

const ZONES = [
	{ id: 'main' },
	{ id: 'oven' },
	{ id: 'terrace' },
];

const DINING_TIMES = ['19:30', '20:30', '21:30'];

export default function FloorPlanSelector({
	date,
	time,
	guests,
	selectedTable,
	minDate,
	occupiedTableIds = [],
	availabilityLoading = false,
	availabilityError = false,
	onChange,
}) {
	const { t } = useLanguage();
	const occupiedTables = useMemo(() => new Set(occupiedTableIds), [occupiedTableIds]);
	const scheduleReady = Boolean(date && time);
	const canSelectTable =
		scheduleReady && !availabilityLoading && !availabilityError;

	function updateSchedule(field, value) {
		onChange({
			...(field === 'date' || field === 'time' || field === 'guests'
				? { selectedTable: '' }
				: {}),
			[field]: value,
		});
	}

	return (
		<section className="floor-plan-section" aria-labelledby="floor-plan-title">
			<div className="floor-plan-heading">
				<div>
					<span className="section-eyebrow">{t('floor.eyebrow')}</span>
					<h2 id="floor-plan-title">{t('floor.title')}</h2>
					<p>{t('floor.intro')}</p>
				</div>
				<div className="floor-plan-meta">
					<span>
						<Clock3 size={16} aria-hidden="true" />
						{t('floor.eveningSlots')}
					</span>
					<span>
						<Users size={16} aria-hidden="true" />
						{t('floor.upToSix')}
					</span>
				</div>
			</div>

			<div className="floor-plan-controls">
				<label className="floor-plan-field">
					{t('floor.date')}
					<input
						min={minDate}
						onChange={(event) => updateSchedule('date', event.target.value)}
						required
						type="date"
						value={date}
					/>
				</label>
				<label className="floor-plan-field">
					{t('floor.time')}
					<select
						onChange={(event) => updateSchedule('time', event.target.value)}
						required
						value={time}
					>
						<option value="">{t('floor.chooseSlot')}</option>
						{DINING_TIMES.map((slot) => (
							<option key={slot} value={slot}>
								{slot}
							</option>
						))}
					</select>
				</label>
				<label className="floor-plan-field">
					{t('floor.guests')}
					<select
						onChange={(event) => updateSchedule('guests', event.target.value)}
						required
						value={guests}
					>
						{Array.from({ length: 6 }, (_, index) => index + 1).map((count) => (
							<option key={count} value={String(count)}>
								{count} {count === 1 ? t('floor.personOne') : t('floor.personMany')}
							</option>
						))}
					</select>
				</label>
			</div>

			<div className="floor-plan-legend" aria-label={t('floor.legend')}>
				<span><i className="floor-legend-dot is-free" />{t('floor.free')}</span>
				<span><i className="floor-legend-dot is-selected" />{t('floor.selected')}</span>
				<span><i className="floor-legend-dot is-occupied" />{t('floor.occupied')}</span>
			</div>

			<div className="restaurant-floor-plan">
				<div className="floor-plan-centerpiece" aria-hidden="true">
					FORNO
					<small>{t('floor.oven')}</small>
				</div>
				{ZONES.map((zone) => (
					<section className={`floor-zone floor-zone-${zone.id}`} key={zone.id}>
						<div className="floor-zone-heading">
							<div>
								<h3>{t(`floor.zone.${zone.id}`)}</h3>
								<p>{t(`floor.zone.${zone.id}Note`)}</p>
							</div>
						</div>
						<div className="floor-zone-tables">
							{TABLES.filter((table) => table.zone === zone.id).map((table) => {
								const isOccupied = occupiedTables.has(table.id);
								const fitsGroup = table.seats >= Number(guests);
								const isSelected = selectedTable === table.id;
								const status = isOccupied
									? t('floor.tableOccupied')
									: !fitsGroup
										? t('floor.capacityTooSmall')
										: !scheduleReady
											? t('floor.selectDateTime')
											: availabilityLoading
												? t('floor.checking')
												: availabilityError
													? t('floor.unavailable')
													: scheduleReady
											? t('floor.free')
											: t('floor.unavailable');

								return (
									<button
										aria-label={`${table.id}, ${t('floor.seatsShort', {
											count: table.seats,
										})}, ${status}`}
										aria-pressed={isSelected}
										className={[
											'floor-table',
											isOccupied ? 'is-occupied' : '',
											!fitsGroup && !isOccupied ? 'is-too-small' : '',
											isSelected ? 'is-selected' : '',
										]
											.filter(Boolean)
											.join(' ')}
										disabled={
											isOccupied || !fitsGroup || !canSelectTable
										}
										key={table.id}
										onClick={() => updateSchedule('selectedTable', table.id)}
										type="button"
									>
										<strong>{table.id}</strong>
										<span>{t('floor.seatsShort', { count: table.seats })}</span>
										<small>
											{isOccupied
												? t('floor.occupied')
												: !fitsGroup
													? t('floor.tooSmall')
													: !scheduleReady
														? t('floor.chooseSlotStatus')
														: availabilityLoading
															? t('floor.checkingShort')
															: availabilityError
																? t('floor.unavailableShort')
														: isSelected
															? t('floor.selectedShort')
															: t('floor.free')}
										</small>
									</button>
								);
							})}
						</div>
					</section>
				))}
			</div>

			{availabilityLoading && (
				<p className="floor-plan-status" role="status">
					{t('floor.statusLoading')}
				</p>
			)}
			{availabilityError && (
				<p className="floor-plan-error" role="alert">
					{t('floor.statusError')}
				</p>
			)}
			<p className="floor-plan-notice">
				{t('floor.notice')}
			</p>
			{selectedTable && (
				<p className="floor-plan-selected" role="status">
					{t('floor.selectedTable', { table: selectedTable })}
				</p>
			)}
		</section>
	);
}
