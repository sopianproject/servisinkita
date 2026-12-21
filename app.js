(function () {
  'use strict';

  const STORAGE_KEY = 'servisinkita_data_v3';
  const THEME_KEY = 'servisinkita_theme_v1';
  const NOTIF_LAST_DAY_KEY = 'servisinkita_notif_day_v1';
  const MONTHS_ID = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
  ];

  const DEFAULT_REMINDERS = window.SERVISINKITA_DEFAULT_REMINDERS || {
    oilMonths: 2,
    oilKm: 2000,
    serviceMonths: 6,
    serviceKm: 6000
  };

  /* ---------------- State ---------------- */
  let data = { vehicles: [], todos: [], logs: [] };
  let ui = {
    activeTab: 'riwayat',
    selectedVehicleId: 'all',
    searchQuery: '',
    selectedYear: 'all',
    prFilter: 'active',
    expandedLogIds: new Set(),
    remindersExpanded: true,
    serviceTags: { oil: false, service: false },
    serviceTagManual: { oil: false, service: false }
  };
  let confirmCallback = null;
  let deferredInstallPrompt = null;
  let toastTimer = null;

  /* ---------------- DOM References ---------------- */
  const el = {
    chipBarWrap: document.getElementById('chipBarWrap'),
    vehicleChips: document.getElementById('vehicleChips'),
    btnChipScrollLeft: document.getElementById('btnChipScrollLeft'),
    btnChipScrollRight: document.getElementById('btnChipScrollRight'),
    chipScrollIndicator: document.getElementById('chipScrollIndicator'),
    chipScrollThumb: document.getElementById('chipScrollThumb'),
    summaryCard: document.getElementById('summaryCard'),
    reminderSection: document.getElementById('reminderSection'),
    searchInput: document.getElementById('searchInput'),
    btnClearSearch: document.getElementById('btnClearSearch'),
    yearFilter: document.getElementById('yearFilter'),
    filterInfoRow: document.getElementById('filterInfoRow'),
    timelineList: document.getElementById('timelineList'),

    todoList: document.getElementById('todoList'),
    countPrActive: document.getElementById('countPrActive'),
    countPrDone: document.getElementById('countPrDone'),
    segPrActive: document.getElementById('segPrActive'),
    segPrDone: document.getElementById('segPrDone'),
    navPrBadge: document.getElementById('navPrBadge'),

    vehicleList: document.getElementById('vehicleList'),
    storageStatsCard: document.getElementById('storageStatsCard'),
    btnFabAddService: document.getElementById('btnFabAddService'),
    btnToggleTheme: document.getElementById('btnToggleTheme'),
    metaThemeColor: document.getElementById('metaThemeColor'),
    btnHeaderInstall: document.getElementById('btnHeaderInstall'),
    btnInstallPwa: document.getElementById('btnInstallPwa'),
    btnSheetInstallNow: document.getElementById('btnSheetInstallNow'),
    installCardDesc: document.getElementById('installCardDesc'),
    installSheetOverlay: document.getElementById('installSheetOverlay'),
    btnOfflineInfo: document.getElementById('btnOfflineInfo'),

    // Service Sheet
    serviceSheetOverlay: document.getElementById('serviceSheetOverlay'),
    serviceSheetTitle: document.getElementById('serviceSheetTitle'),
    serviceForm: document.getElementById('serviceForm'),
    serviceLogId: document.getElementById('serviceLogId'),
    serviceFromTodoId: document.getElementById('serviceFromTodoId'),
    convertingPrBanner: document.getElementById('convertingPrBanner'),
    convertingPrText: document.getElementById('convertingPrText'),
    serviceVehicle: document.getElementById('serviceVehicle'),
    serviceDate: document.getElementById('serviceDate'),
    serviceOdometer: document.getElementById('serviceOdometer'),
    serviceItemsContainer: document.getElementById('serviceItemsContainer'),
    tagToggleOil: document.getElementById('tagToggleOil'),
    tagToggleService: document.getElementById('tagToggleService'),
    serviceNotes: document.getElementById('serviceNotes'),
    serviceLiveTotal: document.getElementById('serviceLiveTotal'),
    btnAddServiceItem: document.getElementById('btnAddServiceItem'),
    btnSaveService: document.getElementById('btnSaveService'),

    // Todo Sheet
    todoSheetOverlay: document.getElementById('todoSheetOverlay'),
    todoSheetTitle: document.getElementById('todoSheetTitle'),
    todoForm: document.getElementById('todoForm'),
    todoId: document.getElementById('todoId'),
    todoVehicle: document.getElementById('todoVehicle'),
    todoText: document.getElementById('todoText'),
    todoDate: document.getElementById('todoDate'),
    btnOpenAddTodo: document.getElementById('btnOpenAddTodo'),

    // Vehicle Sheet
    vehicleSheetOverlay: document.getElementById('vehicleSheetOverlay'),
    vehicleSheetTitle: document.getElementById('vehicleSheetTitle'),
    vehicleForm: document.getElementById('vehicleForm'),
    vehicleId: document.getElementById('vehicleId'),
    vehicleName: document.getElementById('vehicleName'),
    vehicleType: document.getElementById('vehicleType'),
    vehicleTypeSelector: document.getElementById('vehicleTypeSelector'),
    vehiclePlate: document.getElementById('vehiclePlate'),
    vehicleNotes: document.getElementById('vehicleNotes'),
    vehicleOilMonths: document.getElementById('vehicleOilMonths'),
    vehicleOilKm: document.getElementById('vehicleOilKm'),
    vehicleServiceMonths: document.getElementById('vehicleServiceMonths'),
    vehicleServiceKm: document.getElementById('vehicleServiceKm'),
    btnOpenAddVehicle: document.getElementById('btnOpenAddVehicle'),

    // Reminder Settings Sheet
    reminderSheetOverlay: document.getElementById('reminderSheetOverlay'),
    reminderForm: document.getElementById('reminderForm'),
    reminderVehicleId: document.getElementById('reminderVehicleId'),
    reminderVehicleSelect: document.getElementById('reminderVehicleSelect'),
    remOilMonths: document.getElementById('remOilMonths'),
    remOilKm: document.getElementById('remOilKm'),
    remServiceMonths: document.getElementById('remServiceMonths'),
    remServiceKm: document.getElementById('remServiceKm'),
    notifStatusBox: document.getElementById('notifStatusBox'),
    notifStatusDesc: document.getElementById('notifStatusDesc'),
    btnEnableNotif: document.getElementById('btnEnableNotif'),

    // Confirm Sheet
    confirmSheetOverlay: document.getElementById('confirmSheetOverlay'),
    confirmTitle: document.getElementById('confirmTitle'),
    confirmMessage: document.getElementById('confirmMessage'),
    btnConfirmAction: document.getElementById('btnConfirmAction'),

    // Backup
    btnExportJson: document.getElementById('btnExportJson'),
    btnExportCsv: document.getElementById('btnExportCsv'),
    btnCopyWaSummary: document.getElementById('btnCopyWaSummary'),
    btnImportJson: document.getElementById('btnImportJson'),
    importFileInput: document.getElementById('importFileInput'),
    btnResetSeed: document.getElementById('btnResetSeed'),
    btnClearAllData: document.getElementById('btnClearAllData'),

    toast: document.getElementById('toast')
  };

  /* ---------------- Data & Storage Utilities ---------------- */
  function normalizeReminders(rem) {
    const src = rem && typeof rem === 'object' ? rem : {};
    return {
      oilMonths: Math.max(1, Number(src.oilMonths) || DEFAULT_REMINDERS.oilMonths),
      oilKm: Number(src.oilKm) >= 0 ? Number(src.oilKm || DEFAULT_REMINDERS.oilKm) : DEFAULT_REMINDERS.oilKm,
      serviceMonths: Math.max(1, Number(src.serviceMonths) || DEFAULT_REMINDERS.serviceMonths),
      serviceKm: Number(src.serviceKm) >= 0 ? Number(src.serviceKm || DEFAULT_REMINDERS.serviceKm) : DEFAULT_REMINDERS.serviceKm
    };
  }

  function normalizeData(obj) {
    return {
      vehicles: (obj.vehicles || []).map((v) => ({
        ...v,
        reminders: normalizeReminders(v.reminders)
      })),
      todos: (obj.todos || []).slice(),
      logs: (obj.logs || []).map((l) => ({
        ...l,
        tags: Array.isArray(l.tags) ? l.tags : detectTagsFromItems(l.items || [], l.notes || '')
      }))
    };
  }

  function cloneSeed() {
    const seed = JSON.parse(JSON.stringify(window.SERVISINKITA_SEED || { vehicles: [], todos: [], logs: [] }));
    return normalizeData(seed);
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isValidSchema(parsed)) return normalizeData(parsed);
      }
    } catch (e) {
      // Fallback to seed data
    }
    const seed = cloneSeed();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    } catch (e) {
      // Ignore storage write errors on initial load
    }
    return seed;
  }

  function saveData(nextData) {
    if (nextData) data = normalizeData(nextData);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      showToast('Gagal menyimpan ke penyimpanan lokal.');
    }
  }

  function isValidSchema(obj) {
    return (
      obj &&
      typeof obj === 'object' &&
      Array.isArray(obj.vehicles) &&
      Array.isArray(obj.todos) &&
      Array.isArray(obj.logs)
    );
  }

  function getTodayLocal() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseIsoDate(iso) {
    if (!iso || typeof iso !== 'string') return null;
    const parts = iso.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function toIsoDate(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function addMonthsToDate(dateObj, months) {
    const d = new Date(dateObj.getFullYear(), dateObj.getMonth() + months, dateObj.getDate());
    return d;
  }

  function diffDays(fromDate, toDate) {
    const utcFrom = Date.UTC(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    const utcTo = Date.UTC(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
    return Math.round((utcTo - utcFrom) / 86400000);
  }

  function formatDurationId(absDays) {
    const days = Math.abs(Math.round(absDays));
    if (days === 0) return 'hari ini';
    if (days < 30) return `${days} hari`;
    const months = Math.floor(days / 30);
    const remDays = days % 30;
    if (months >= 12) {
      const years = Math.floor(months / 12);
      const remMonths = months % 12;
      return remMonths > 0 ? `${years} thn ${remMonths} bln` : `${years} thn`;
    }
    return remDays >= 5 ? `${months} bln ${remDays} hr` : `${months} bln`;
  }

  function genId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatRupiah(amount) {
    const n = Number(amount) || 0;
    return 'Rp ' + n.toLocaleString('id-ID');
  }

  function formatNumberDots(value) {
    const digits = String(value ?? '').replace(/\D/g, '');
    if (!digits) return '';
    return Number(digits).toLocaleString('id-ID');
  }

  function parseNumeric(value) {
    const digits = String(value ?? '').replace(/\D/g, '');
    return digits ? Number(digits) : 0;
  }

  function formatDateId(iso) {
    if (!iso || typeof iso !== 'string') return '-';
    const parts = iso.split('-');
    if (parts.length !== 3) return iso;
    const y = parts[0];
    const m = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    if (isNaN(m) || isNaN(d) || !MONTHS_ID[m]) return iso;
    return `${d} ${MONTHS_ID[m]} ${y}`;
  }

  function getLogTotal(log) {
    return (log.items || []).reduce((sum, item) => sum + (Number(item.cost) || 0), 0);
  }

  function getVehicleById(id) {
    return data.vehicles.find((v) => v.id === id) || null;
  }

  function getVehicleName(id) {
    const v = getVehicleById(id);
    return v ? v.name : 'Kendaraan Dihapus';
  }

  function showToast(message) {
    if (!el.toast) return;
    el.toast.textContent = message;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.remove('show');
    }, 2600);
  }

  /* ---------------- Smart Reminder Engine ---------------- */
  function detectTagsFromItems(items, notes) {
    const tags = [];
    const itemTexts = (items || []).map((i) => String(i.name || '').toLowerCase());
    const joined = itemTexts.join(' | ');
    const cleanedForOil = itemTexts.filter((t) => !/filter\s*oli/i.test(t)).join(' ');
    const cleanedForService = `${joined} ${String(notes || '').toLowerCase()}`
      .replace(/oli\s*mesin/gi, '')
      .replace(/seal\s*mesin/gi, '')
      .replace(/paking\s*mesin/gi, '');

    if (/\boli\b/.test(cleanedForOil)) {
      tags.push('oil');
    }
    if (/\b(service|servis|injeksi|injection|cvt|karbu|tune\s*up)\b/.test(cleanedForService)) {
      tags.push('service');
    }
    return tags;
  }

  function logHasCategory(log, category) {
    if (Array.isArray(log.tags) && log.tags.includes(category)) return true;
    const detected = detectTagsFromItems(log.items || [], log.notes || '');
    return detected.includes(category);
  }

  function evaluateReminder(vehicle, category) {
    const rem = normalizeReminders(vehicle.reminders);
    const intervalMonths = category === 'oil' ? rem.oilMonths : rem.serviceMonths;
    const intervalKm = category === 'oil' ? rem.oilKm : rem.serviceKm;
    const label = category === 'oil' ? 'Ganti Oli' : 'Servis Rutin';
    const defaultItemName = category === 'oil' ? 'Ganti oli mesin' : 'Service rutin';

    const vLogs = data.logs
      .filter((l) => l.vehicleId === vehicle.id)
      .slice()
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const latestOdoLog = vLogs.find((l) => l.odometer && Number(l.odometer) > 0) || null;
    const lastMatch = vLogs.find((l) => logHasCategory(l, category)) || null;

    if (!lastMatch) {
      return {
        vehicle,
        category,
        label,
        defaultItemName,
        intervalMonths,
        intervalKm,
        status: 'none',
        statusText: 'Belum tercatat',
        lastDate: null,
        dueDateIso: null,
        daysRemaining: null,
        kmRemaining: null,
        progressPct: 0,
        detailText: `Belum ada catatan ${label.toLowerCase()}. Jadwal diatur tiap ${intervalMonths} bulan.`
      };
    }

    const today = parseIsoDate(getTodayLocal());
    const lastDateObj = parseIsoDate(lastMatch.date);
    const dueDateObj = addMonthsToDate(lastDateObj, intervalMonths);
    const dueDateIso = toIsoDate(dueDateObj);
    const totalWindowDays = Math.max(1, diffDays(lastDateObj, dueDateObj));
    const daysElapsed = Math.max(0, diffDays(lastDateObj, today));
    const daysRemaining = diffDays(today, dueDateObj);

    let kmRemaining = null;
    let kmSince = null;
    if (
      intervalKm > 0 &&
      latestOdoLog &&
      lastMatch.odometer &&
      Number(latestOdoLog.odometer) >= Number(lastMatch.odometer)
    ) {
      kmSince = Number(latestOdoLog.odometer) - Number(lastMatch.odometer);
      kmRemaining = intervalKm - kmSince;
    }

    const timePct = Math.min(100, Math.max(4, Math.round((daysElapsed / totalWindowDays) * 100)));
    const kmPct = kmSince !== null && intervalKm > 0 ? Math.min(100, Math.round((kmSince / intervalKm) * 100)) : 0;
    const progressPct = Math.max(timePct, kmPct);

    let status = 'ok';
    let statusText = `${formatDurationId(daysRemaining)} lagi`;

    if (daysRemaining <= 0 || (kmRemaining !== null && kmRemaining <= 0)) {
      status = 'overdue';
      if (daysRemaining <= 0) {
        statusText = daysRemaining === 0 ? 'Jatuh tempo hari ini' : `Lewat ${formatDurationId(daysRemaining)}`;
      } else {
        statusText = `Lewat ${Math.abs(kmRemaining).toLocaleString('id-ID')} km`;
      }
    } else if (daysRemaining <= 14 || (kmRemaining !== null && kmRemaining <= 300)) {
      status = 'soon';
      statusText = daysRemaining <= 14 ? `${formatDurationId(daysRemaining)} lagi` : `Sisa ${kmRemaining.toLocaleString('id-ID')} km`;
    }

    let detailText = `Terakhir ${formatDateId(lastMatch.date)} • Jadwal ${formatDateId(dueDateIso)} (tiap ${intervalMonths} bln)`;
    if (kmSince !== null) {
      detailText += ` • +${kmSince.toLocaleString('id-ID')} km`;
    }

    return {
      vehicle,
      category,
      label,
      defaultItemName,
      intervalMonths,
      intervalKm,
      status,
      statusText,
      lastDate: lastMatch.date,
      dueDateIso,
      daysRemaining,
      kmRemaining,
      progressPct,
      detailText
    };
  }

  function getVehicleReminders(vehicle) {
    return [
      evaluateReminder(vehicle, 'oil'),
      evaluateReminder(vehicle, 'service')
    ];
  }

  function getScopedReminders() {
    const vehicles =
      ui.selectedVehicleId === 'all'
        ? data.vehicles
        : data.vehicles.filter((v) => v.id === ui.selectedVehicleId);
    const items = [];
    vehicles.forEach((v) => {
      items.push(...getVehicleReminders(v));
    });
    const order = { overdue: 0, soon: 1, ok: 2, none: 3 };
    return items.sort((a, b) => {
      const cmp = order[a.status] - order[b.status];
      if (cmp !== 0) return cmp;
      if (a.daysRemaining !== null && b.daysRemaining !== null) {
        return a.daysRemaining - b.daysRemaining;
      }
      return a.vehicle.name.localeCompare(b.vehicle.name);
    });
  }

  function vehicleHasOverdue(vehicleId) {
    const v = getVehicleById(vehicleId);
    if (!v) return false;
    return getVehicleReminders(v).some((r) => r.status === 'overdue');
  }

  function buildGoogleCalendarUrl(remItem) {
    const today = parseIsoDate(getTodayLocal());
    let targetDate = remItem.dueDateIso ? parseIsoDate(remItem.dueDateIso) : today;
    if (!targetDate || diffDays(today, targetDate) <= 0) {
      // Schedule reminder for tomorrow at 09:00 so Android Calendar triggers an alert
      targetDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    }
    const y = targetDate.getFullYear();
    const m = String(targetDate.getMonth() + 1).padStart(2, '0');
    const d = String(targetDate.getDate()).padStart(2, '0');
    const start = `${y}${m}${d}T090000`;
    const end = `${y}${m}${d}T100000`;

    const title = `[ServisinKita] ${remItem.label} - ${remItem.vehicle.name}`;
    const details = `Pengingat ${remItem.label} untuk ${remItem.vehicle.name}.\n${remItem.detailText}\n\nCatat hasilnya di aplikasi ServisinKita.`;
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: title,
      dates: `${start}/${end}`,
      details
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  }

  function maybeNotifyDueReminders(forceTest = false) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const allDue = [];
    data.vehicles.forEach((v) => {
      getVehicleReminders(v).forEach((r) => {
        if (r.status === 'overdue' || r.status === 'soon') allDue.push(r);
      });
    });

    const today = getTodayLocal();
    if (!forceTest) {
      try {
        if (localStorage.getItem(NOTIF_LAST_DAY_KEY) === today) return;
      } catch (e) {
        // Ignore
      }
    }

    if (allDue.length === 0) {
      if (forceTest) {
        new Notification('Servisinkita — Pengingat Aktif', {
          body: 'Semua jadwal ganti oli dan servis masih aman.',
          icon: './icons/icon-192.png?v=2'
        });
      }
      return;
    }

    const preview = allDue
      .slice(0, 3)
      .map((r) => `${r.vehicle.name} (${r.label})`)
      .join(', ');
    new Notification(`Waktunya Perawatan (${allDue.length} jadwal)`, {
      body: `${preview}${allDue.length > 3 ? ', dll.' : ''}. Ketuk untuk buka Servisinkita.`,
      icon: './icons/icon-192.png?v=2'
    });
    try {
      localStorage.setItem(NOTIF_LAST_DAY_KEY, today);
    } catch (e) {
      // Ignore
    }
  }

  /* ---------------- Bottom Sheet Helpers ---------------- */
  function openSheet(overlay) {
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeSheet(overlay) {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    const anyOpen = document.querySelector('.sheet-overlay.open');
    if (!anyOpen) {
      document.body.style.overflow = '';
    }
  }

  function openConfirm({ title, message, confirmLabel, isDanger = true, onConfirm }) {
    el.confirmTitle.textContent = title;
    el.confirmMessage.textContent = message;
    el.btnConfirmAction.textContent = confirmLabel || 'Ya, Lanjutkan';
    el.btnConfirmAction.className = isDanger ? 'btn-danger' : 'btn-primary';
    confirmCallback = onConfirm;
    openSheet(el.confirmSheetOverlay);
  }

  /* ---------------- Rendering ---------------- */
  function renderAll() {
    renderVehicleChips();
    renderNavBadges();
    renderYearOptions();
    renderSummaryCard();
    renderReminders();
    renderTimeline();
    renderTodos();
    renderVehicles();
    renderBackupStats();
    updateFabVisibility();
  }

  function renderNavBadges() {
    const totalActivePr = data.todos.filter((t) => !t.done).length;
    if (totalActivePr > 0) {
      el.navPrBadge.textContent = totalActivePr > 99 ? '99+' : String(totalActivePr);
      el.navPrBadge.classList.remove('hidden');
    } else {
      el.navPrBadge.classList.add('hidden');
    }
  }

  function renderVehicleChips() {
    const totalActivePr = data.todos.filter((t) => !t.done).length;
    const anyOverdue = data.vehicles.some((v) => vehicleHasOverdue(v.id));

    let html = `
      <button type="button" class="vehicle-chip ${ui.selectedVehicleId === 'all' ? 'active' : ''}" data-vehicle-chip="all">
        ${anyOverdue ? '<span class="chip-alert-dot" title="Ada jadwal jatuh tempo"></span>' : ''}
        <span>Semua Unit</span>
        ${totalActivePr > 0 ? `<span class="chip-badge">${totalActivePr}</span>` : ''}
      </button>
    `;

    data.vehicles.forEach((v) => {
      const prCount = data.todos.filter((t) => !t.done && t.vehicleId === v.id).length;
      const isOverdue = vehicleHasOverdue(v.id);
      const isActive = ui.selectedVehicleId === v.id;
      html += `
        <button type="button" class="vehicle-chip ${isActive ? 'active' : ''}" data-vehicle-chip="${escapeHtml(v.id)}">
          ${isOverdue ? '<span class="chip-alert-dot" title="Jadwal oli/servis jatuh tempo"></span>' : ''}
          <span>${escapeHtml(v.name)}</span>
          ${prCount > 0 ? `<span class="chip-badge">${prCount}</span>` : ''}
        </button>
      `;
    });

    el.vehicleChips.innerHTML = html;
    updateChipScrollAffordance();
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(updateChipScrollAffordance);
    }
  }

  function updateChipScrollAffordance() {
    if (!el.vehicleChips || !el.chipBarWrap) return;
    const bar = el.vehicleChips;
    const maxScroll = Math.max(0, bar.scrollWidth - bar.clientWidth);
    const hasOverflow = maxScroll > 4;
    const canLeft = hasOverflow && bar.scrollLeft > 6;
    const canRight = hasOverflow && bar.scrollLeft < maxScroll - 6;

    el.chipBarWrap.classList.toggle('can-scroll-left', canLeft);
    el.chipBarWrap.classList.toggle('can-scroll-right', canRight);

    if (el.btnChipScrollLeft) el.btnChipScrollLeft.classList.toggle('hidden', !canLeft);
    if (el.btnChipScrollRight) el.btnChipScrollRight.classList.toggle('hidden', !canRight);

    if (el.chipScrollIndicator && el.chipScrollThumb) {
      el.chipScrollIndicator.classList.toggle('hidden', !hasOverflow);
      if (hasOverflow) {
        const visibleRatio = Math.max(0.24, Math.min(0.85, bar.clientWidth / bar.scrollWidth));
        const trackW = el.chipScrollIndicator.clientWidth || 56;
        const thumbW = Math.round(trackW * visibleRatio);
        const progress = maxScroll > 0 ? bar.scrollLeft / maxScroll : 0;
        const offsetX = Math.round((trackW - thumbW) * progress);
        el.chipScrollThumb.style.width = `${thumbW}px`;
        el.chipScrollThumb.style.transform = `translateX(${offsetX}px)`;
      }
    }
  }

  function renderReminders() {
    if (data.vehicles.length === 0) {
      el.reminderSection.innerHTML = '';
      return;
    }

    const items = getScopedReminders();
    const overdueCount = items.filter((i) => i.status === 'overdue').length;
    const soonCount = items.filter((i) => i.status === 'soon').length;

    let panelClass = 'reminder-panel';
    let bellClass = 'reminder-bell';
    let subtitle = 'Semua jadwal oli & servis masih aman';

    if (overdueCount > 0) {
      panelClass += ' has-overdue';
      bellClass += ' overdue';
      subtitle = `${overdueCount} jadwal sudah waktunya ganti oli / servis`;
    } else if (soonCount > 0) {
      panelClass += ' has-soon';
      bellClass += ' soon';
      subtitle = `${soonCount} jadwal segera jatuh tempo`;
    }

    el.reminderSection.innerHTML = `
      <div class="${panelClass}">
        <button type="button" class="reminder-head" id="btnToggleReminders" aria-expanded="${ui.remindersExpanded}">
          <div class="reminder-head-left">
            <div class="${bellClass}" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
              </svg>
            </div>
            <div>
              <h2 class="reminder-head-title">Pengingat Oli &amp; Servis</h2>
              <p class="reminder-head-sub">${escapeHtml(subtitle)}</p>
            </div>
          </div>
          <div class="reminder-head-right">
            <svg class="chevron-icon" style="transform: rotate(${ui.remindersExpanded ? '180deg' : '0deg'});" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </div>
        </button>

        ${
          ui.remindersExpanded
            ? `
          <div class="reminder-body">
            ${items
              .map((item) => {
                const gcalUrl = buildGoogleCalendarUrl(item);
                return `
                <div class="reminder-item-card ${item.status}">
                  <div class="rem-top-row">
                    <div class="rem-title-group">
                      <span class="unit-tag">${escapeHtml(item.vehicle.name)}</span>
                      <span class="rem-type-label">${escapeHtml(item.label)}</span>
                    </div>
                    <span class="rem-status-pill ${item.status}">${escapeHtml(item.statusText)}</span>
                  </div>
                  <div class="rem-meta">${escapeHtml(item.detailText)}</div>
                  <div class="rem-progress-track">
                    <div class="rem-progress-fill ${item.status}" style="width: ${item.progressPct}%;"></div>
                  </div>
                  <div class="rem-actions">
                    <button
                      type="button"
                      class="btn-rem-primary ${item.status === 'overdue' ? 'overdue' : ''}"
                      data-quick-log-vehicle="${escapeHtml(item.vehicle.id)}"
                      data-quick-log-cat="${escapeHtml(item.category)}"
                    >
                      Catat ${escapeHtml(item.label)}
                    </button>
                    <a
                      href="${escapeHtml(gcalUrl)}"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="btn-rem-secondary"
                      title="Tambahkan pengingat ke Google Calendar HP"
                    >
                      Kalender HP
                    </a>
                  </div>
                </div>
              `;
              })
              .join('')}

            <div class="reminder-footer-bar">
              <span style="font-size:0.75rem;color:var(--text-muted);">Deteksi otomatis dari riwayat</span>
              <button type="button" class="btn-mini-setting" id="btnOpenReminderSettings">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="3"/>
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                </svg>
                <span>Atur Jadwal</span>
              </button>
            </div>
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  function getVehicleFilteredLogs() {
    if (ui.selectedVehicleId === 'all') return data.logs;
    return data.logs.filter((l) => l.vehicleId === ui.selectedVehicleId);
  }

  function getFilteredLogs() {
    const q = ui.searchQuery.trim().toLowerCase();
    return getVehicleFilteredLogs()
      .filter((log) => {
        if (ui.selectedYear !== 'all') {
          const year = (log.date || '').slice(0, 4);
          if (year !== ui.selectedYear) return false;
        }
        if (!q) return true;
        const vName = getVehicleName(log.vehicleId).toLowerCase();
        const dateStr = `${log.date || ''} ${formatDateId(log.date).toLowerCase()}`;
        const notesStr = (log.notes || '').toLowerCase();
        const odoStr = log.odometer ? String(log.odometer) : '';
        const itemsStr = (log.items || []).map((i) => (i.name || '').toLowerCase()).join(' ');
        return (
          vName.includes(q) ||
          dateStr.includes(q) ||
          notesStr.includes(q) ||
          odoStr.includes(q) ||
          itemsStr.includes(q)
        );
      })
      .slice()
      .sort((a, b) => {
        const cmp = (b.date || '').localeCompare(a.date || '');
        if (cmp !== 0) return cmp;
        return (b.id || '').localeCompare(a.id || '');
      });
  }

  function renderYearOptions() {
    const yearsSet = new Set();
    getVehicleFilteredLogs().forEach((l) => {
      if (l.date && l.date.length >= 4) yearsSet.add(l.date.slice(0, 4));
    });
    const years = Array.from(yearsSet).sort((a, b) => b.localeCompare(a));

    if (ui.selectedYear !== 'all' && !yearsSet.has(ui.selectedYear)) {
      ui.selectedYear = 'all';
    }

    let options = '<option value="all">Semua Thn</option>';
    years.forEach((y) => {
      options += `<option value="${y}" ${ui.selectedYear === y ? 'selected' : ''}>${y}</option>`;
    });
    el.yearFilter.innerHTML = options;
  }

  function renderSummaryCard() {
    const logs = getFilteredLogs();
    const totalCost = logs.reduce((sum, l) => sum + getLogTotal(l), 0);
    const totalVisits = logs.length;
    const activePrs = data.todos.filter(
      (t) => !t.done && (ui.selectedVehicleId === 'all' || t.vehicleId === ui.selectedVehicleId)
    ).length;

    const unitLabel =
      ui.selectedVehicleId === 'all'
        ? `${data.vehicles.length} Unit`
        : getVehicleName(ui.selectedVehicleId);
    const scopeLabel =
      ui.selectedYear === 'all'
        ? 'Total Pengeluaran Servis'
        : `Pengeluaran Tahun ${ui.selectedYear}`;

    el.summaryCard.innerHTML = `
      <div class="summary-top">
        <div>
          <div class="summary-label">${escapeHtml(scopeLabel)}</div>
          <div class="summary-total">${formatRupiah(totalCost)}</div>
        </div>
        <span class="summary-unit-pill">${escapeHtml(unitLabel)}</span>
      </div>
      <div class="summary-metrics">
        <div class="metric-box">
          <span class="metric-val">${totalVisits}</span>
          <span class="metric-lbl">Kunjungan</span>
        </div>
        <button type="button" class="metric-box" id="btnJumpToPr">
          <span class="metric-val ${activePrs > 0 ? 'has-pr' : ''}">${activePrs}</span>
          <span class="metric-lbl">PR Aktif &rsaquo;</span>
        </button>
        <div class="metric-box">
          <span class="metric-val">${logs.reduce((acc, l) => acc + (l.items ? l.items.length : 0), 0)}</span>
          <span class="metric-lbl">Total Item</span>
        </div>
      </div>
    `;

    const jumpBtn = document.getElementById('btnJumpToPr');
    if (jumpBtn) {
      jumpBtn.addEventListener('click', () => switchTab('pr'));
    }
  }

  function renderTimeline() {
    const logs = getFilteredLogs();
    const hasFilter = ui.searchQuery.trim() !== '' || ui.selectedYear !== 'all';

    if (hasFilter) {
      el.filterInfoRow.classList.remove('hidden');
      el.filterInfoRow.innerHTML = `
        <span>Menampilkan <strong>${logs.length}</strong> riwayat servis</span>
        <button type="button" class="link-btn" id="btnResetFilters">Reset Filter</button>
      `;
      document.getElementById('btnResetFilters').addEventListener('click', () => {
        ui.searchQuery = '';
        ui.selectedYear = 'all';
        el.searchInput.value = '';
        el.btnClearSearch.classList.add('hidden');
        renderAll();
      });
    } else {
      el.filterInfoRow.classList.add('hidden');
      el.filterInfoRow.innerHTML = '';
    }

    if (logs.length === 0) {
      el.timelineList.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <polyline points="12 6 12 12 16 14"/>
            </svg>
          </div>
          <h3>${hasFilter ? 'Riwayat tidak ditemukan' : 'Belum ada riwayat servis'}</h3>
          <p>${
            hasFilter
              ? 'Coba kata kunci lain atau ubah filter tahun dan kendaraan.'
              : 'Ketuk tombol "+ Catat Servis" di bawah untuk mulai mencatat perawatan kendaraan.'
          }</p>
        </div>
      `;
      return;
    }

    el.timelineList.innerHTML = logs
      .map((log) => {
        const expanded = ui.expandedLogIds.has(log.id);
        const total = getLogTotal(log);
        const items = log.items || [];
        const headline = items.length > 0 ? items[0].name : 'Servis kendaraan';
        const extraCount = items.length - 1;
        const subline =
          extraCount > 0
            ? `+ ${extraCount} item lainnya: ${items
                .slice(1, 3)
                .map((i) => i.name)
                .join(', ')}${items.length > 3 ? '...' : ''}`
            : log.notes || 'Ketuk untuk lihat detail & ubah';

        return `
          <article class="log-card ${expanded ? 'expanded' : ''}" data-log-card="${escapeHtml(log.id)}">
            <button type="button" class="log-card-trigger" data-toggle-log="${escapeHtml(log.id)}" aria-expanded="${expanded}">
              <div class="log-card-top">
                <div class="log-meta-left">
                  <span class="date-badge">${escapeHtml(formatDateId(log.date))}</span>
                  <span class="unit-tag">${escapeHtml(getVehicleName(log.vehicleId))}</span>
                  ${
                    log.odometer
                      ? `<span class="odo-tag">${Number(log.odometer).toLocaleString('id-ID')} km</span>`
                      : ''
                  }
                </div>
                <svg class="chevron-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </div>
              <div class="log-summary-main">
                <div>
                  <h3 class="log-headline">${escapeHtml(headline)}</h3>
                  <p class="log-subline">${escapeHtml(subline)}</p>
                </div>
                <div class="log-cost-col">
                  <div class="log-total-cost ${total === 0 ? 'zero' : ''}">
                    ${total > 0 ? formatRupiah(total) : 'Tanpa nominal'}
                  </div>
                  <span class="log-item-count">${items.length} item</span>
                </div>
              </div>
            </button>

            <div class="log-detail">
              <ul class="detail-items-list">
                ${items
                  .map(
                    (item) => `
                  <li class="detail-item-row">
                    <span class="detail-item-name">${escapeHtml(item.name)}</span>
                    <span class="detail-item-cost ${!item.cost ? 'zero' : ''}">
                      ${item.cost > 0 ? formatRupiah(item.cost) : '-'}
                    </span>
                  </li>
                `
                  )
                  .join('')}
              </ul>
              ${
                log.notes
                  ? `<div class="detail-note-box"><strong>Catatan:</strong> ${escapeHtml(log.notes)}</div>`
                  : ''
              }
              <div class="detail-actions">
                <button type="button" class="btn-card-action" data-edit-log="${escapeHtml(log.id)}">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                  </svg>
                  <span>Edit</span>
                </button>
                <button type="button" class="btn-card-action" data-copy-log="${escapeHtml(log.id)}">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                  </svg>
                  <span>Salin</span>
                </button>
                <button type="button" class="btn-card-action danger" data-delete-log="${escapeHtml(log.id)}">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                    <path d="M10 11v6"/><path d="M14 11v6"/>
                  </svg>
                  <span>Hapus</span>
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderTodos() {
    const vehicleTodos = data.todos.filter(
      (t) => ui.selectedVehicleId === 'all' || t.vehicleId === ui.selectedVehicleId
    );
    const activeTodos = vehicleTodos
      .filter((t) => !t.done)
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    const doneTodos = vehicleTodos
      .filter((t) => t.done)
      .sort((a, b) => (b.completedAt || b.createdAt || '').localeCompare(a.completedAt || a.createdAt || ''));

    el.countPrActive.textContent = String(activeTodos.length);
    el.countPrDone.textContent = String(doneTodos.length);

    el.segPrActive.classList.toggle('active', ui.prFilter === 'active');
    el.segPrDone.classList.toggle('active', ui.prFilter === 'done');

    const list = ui.prFilter === 'active' ? activeTodos : doneTodos;

    if (list.length === 0) {
      el.todoList.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
          </div>
          <h3>${ui.prFilter === 'active' ? 'Semua PR beres!' : 'Belum ada PR yang selesai'}</h3>
          <p>${
            ui.prFilter === 'active'
              ? 'Tidak ada daftar komponen yang menunggu diganti untuk unit yang dipilih.'
              : 'PR yang sudah diselesaikan akan muncul di sini sebagai arsip.'
          }</p>
        </div>
      `;
      return;
    }

    el.todoList.innerHTML = list
      .map((todo) => {
        if (!todo.done) {
          return `
            <article class="todo-card">
              <div class="todo-top">
                <span class="unit-tag">${escapeHtml(getVehicleName(todo.vehicleId))}</span>
                <span class="todo-date">Dicatat ${escapeHtml(formatDateId(todo.createdAt))}</span>
              </div>
              <p class="todo-text">${escapeHtml(todo.text)}</p>
              <div class="todo-actions">
                <button type="button" class="btn-complete-pr" data-convert-todo="${escapeHtml(todo.id)}">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                  <span>Selesai &amp; Masuk Riwayat</span>
                </button>
                <button type="button" class="btn-icon-square" data-edit-todo="${escapeHtml(todo.id)}" aria-label="Edit PR">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                  </svg>
                </button>
                <button type="button" class="btn-icon-square danger" data-delete-todo="${escapeHtml(todo.id)}" aria-label="Hapus PR">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                  </svg>
                </button>
              </div>
            </article>
          `;
        }

        return `
          <article class="todo-card done">
            <div class="todo-top">
              <span class="unit-tag">${escapeHtml(getVehicleName(todo.vehicleId))}</span>
              <span class="todo-date">Selesai ${escapeHtml(formatDateId(todo.completedAt || todo.createdAt))}</span>
            </div>
            <p class="todo-text">${escapeHtml(todo.text)}</p>
            <div class="todo-actions">
              <button type="button" class="btn-card-action" data-reopen-todo="${escapeHtml(todo.id)}">
                <span>Aktifkan Lagi</span>
              </button>
              <button type="button" class="btn-icon-square danger" data-delete-todo="${escapeHtml(todo.id)}" aria-label="Hapus PR">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                </svg>
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function getVehicleIconSvg(type) {
    if (type === 'Mobil') {
      return `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 17h14v-5l-2-5H7l-2 5v5z"/>
          <circle cx="7.5" cy="17.5" r="2"/>
          <circle cx="16.5" cy="17.5" r="2"/>
        </svg>
      `;
    }
    if (type === 'Lainnya') {
      return `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="3"/>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
        </svg>
      `;
    }
    return `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="5.5" cy="17.5" r="3.5"/>
        <circle cx="18.5" cy="17.5" r="3.5"/>
        <path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm-3 11.5V14l-3-3 4-3 2 3h2"/>
      </svg>
    `;
  }

  function renderVehicles() {
    if (data.vehicles.length === 0) {
      el.vehicleList.innerHTML = `
        <div class="empty-state">
          <h3>Garasi masih kosong</h3>
          <p>Tambahkan motor atau mobil pertama Anda untuk mulai mencatat riwayat servis.</p>
        </div>
      `;
      return;
    }

    el.vehicleList.innerHTML = data.vehicles
      .map((v) => {
        const logs = data.logs.filter((l) => l.vehicleId === v.id);
        const totalCost = logs.reduce((sum, l) => sum + getLogTotal(l), 0);
        const activePr = data.todos.filter((t) => !t.done && t.vehicleId === v.id).length;
        const [oilRem, srvRem] = getVehicleReminders(v);

        return `
          <article class="vehicle-card">
            <div class="vehicle-card-head">
              <div class="vehicle-identity">
                <div class="vehicle-avatar">${getVehicleIconSvg(v.type)}</div>
                <div>
                  <h3 class="vehicle-name">${escapeHtml(v.name)}</h3>
                  <div class="vehicle-badges">
                    <span class="pill-soft">${escapeHtml(v.type || 'Motor')}</span>
                    ${v.plate ? `<span class="pill-plate">${escapeHtml(v.plate)}</span>` : ''}
                  </div>
                </div>
              </div>
            </div>

            <div class="vehicle-rem-strip">
              <span class="v-rem-badge ${oilRem.status}">Oli: ${escapeHtml(oilRem.statusText)}</span>
              <span class="v-rem-badge ${srvRem.status}">Servis: ${escapeHtml(srvRem.statusText)}</span>
            </div>

            ${v.notes ? `<div class="vehicle-note">${escapeHtml(v.notes)}</div>` : ''}

            <div class="vehicle-stats-grid">
              <div class="v-stat">
                <span class="v-stat-val emerald">${formatRupiah(totalCost)}</span>
                <span class="v-stat-lbl">Total Biaya</span>
              </div>
              <div class="v-stat">
                <span class="v-stat-val">${logs.length}x</span>
                <span class="v-stat-lbl">Servis</span>
              </div>
              <div class="v-stat">
                <span class="v-stat-val ${activePr > 0 ? 'amber' : ''}">${activePr}</span>
                <span class="v-stat-lbl">PR Aktif</span>
              </div>
            </div>

            <div class="vehicle-card-actions">
              <button type="button" class="btn-card-action" data-view-vehicle="${escapeHtml(v.id)}">
                <span>Riwayat</span>
              </button>
              <button type="button" class="btn-card-action" data-config-reminder="${escapeHtml(v.id)}">
                <span>Pengingat</span>
              </button>
              <button type="button" class="btn-icon-square" data-edit-vehicle="${escapeHtml(v.id)}" aria-label="Edit kendaraan">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                </svg>
              </button>
              <button type="button" class="btn-icon-square danger" data-delete-vehicle="${escapeHtml(v.id)}" aria-label="Hapus kendaraan">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                </svg>
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderBackupStats() {
    const rawSize = new Blob([JSON.stringify(data)]).size;
    const kb = (rawSize / 1024).toFixed(1);
    const activePr = data.todos.filter((t) => !t.done).length;

    el.storageStatsCard.innerHTML = `
      <div class="storage-pill-row">
        <div>
          <h3 style="margin:0;font-size:0.96rem;font-weight:800;">Penyimpanan Perangkat</h3>
          <p style="margin:2px 0 0;font-size:0.78rem;color:var(--text-muted);">Auto-save lokal (${kb} KB)</p>
        </div>
        <span class="unit-tag">Aktif</span>
      </div>
      <div class="storage-grid">
        <div class="v-stat">
          <span class="v-stat-val">${data.vehicles.length}</span>
          <span class="v-stat-lbl">Kendaraan</span>
        </div>
        <div class="v-stat">
          <span class="v-stat-val emerald">${data.logs.length}</span>
          <span class="v-stat-lbl">Riwayat</span>
        </div>
        <div class="v-stat">
          <span class="v-stat-val amber">${activePr}</span>
          <span class="v-stat-lbl">PR Aktif</span>
        </div>
      </div>
    `;
  }

  function switchTab(tabName) {
    ui.activeTab = tabName;
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.dataset.tab === tabName);
    });
    document.querySelectorAll('.nav-item').forEach((btn) => {
      const active = btn.dataset.nav === tabName;
      btn.classList.toggle('active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    updateFabVisibility();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function updateFabVisibility() {
    const show = ui.activeTab === 'riwayat' || ui.activeTab === 'pr';
    el.btnFabAddService.classList.toggle('hidden', !show);
  }

  /* ---------------- Service Log Sheet ---------------- */
  function populateVehicleSelect(selectEl, preferredId) {
    selectEl.innerHTML = data.vehicles
      .map((v) => `<option value="${escapeHtml(v.id)}">${escapeHtml(v.name)} (${escapeHtml(v.type)})</option>`)
      .join('');
    if (preferredId && data.vehicles.some((v) => v.id === preferredId)) {
      selectEl.value = preferredId;
    } else if (ui.selectedVehicleId !== 'all' && data.vehicles.some((v) => v.id === ui.selectedVehicleId)) {
      selectEl.value = ui.selectedVehicleId;
    }
  }

  function syncTagToggleUI() {
    el.tagToggleOil.classList.toggle('active', ui.serviceTags.oil);
    el.tagToggleService.classList.toggle('active', ui.serviceTags.service);
  }

  function autoDetectFormTags() {
    const rows = Array.from(el.serviceItemsContainer.querySelectorAll('.service-item-row'));
    const items = rows.map((r) => ({ name: r.querySelector('.item-name-input').value }));
    const detected = detectTagsFromItems(items, el.serviceNotes.value);
    if (!ui.serviceTagManual.oil) ui.serviceTags.oil = detected.includes('oil');
    if (!ui.serviceTagManual.service) ui.serviceTags.service = detected.includes('service');
    syncTagToggleUI();
  }

  function addServiceItemRow(name = '', cost = '') {
    const row = document.createElement('div');
    row.className = 'service-item-row';
    row.innerHTML = `
      <input
        type="text"
        class="form-control item-name-input"
        placeholder="Nama part / jasa..."
        value="${escapeHtml(name)}"
        required
      >
      <div class="cost-input-wrap">
        <span class="cost-prefix">Rp</span>
        <input
          type="text"
          inputmode="numeric"
          class="form-control cost-input item-cost-input"
          placeholder="0"
          value="${cost ? formatNumberDots(cost) : ''}"
        >
      </div>
      <button type="button" class="btn-remove-item" aria-label="Hapus baris item">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round">
          <line x1="18" y1="6" x2="6" y2="18"/>
          <line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    `;

    const nameInput = row.querySelector('.item-name-input');
    nameInput.addEventListener('input', autoDetectFormTags);

    const costInput = row.querySelector('.item-cost-input');
    costInput.addEventListener('input', () => {
      costInput.value = formatNumberDots(costInput.value);
      updateLiveTotal();
    });

    row.querySelector('.btn-remove-item').addEventListener('click', () => {
      if (el.serviceItemsContainer.children.length > 1) {
        row.remove();
        refreshItemRowLayout();
        updateLiveTotal();
        autoDetectFormTags();
      }
    });

    el.serviceItemsContainer.appendChild(row);
    refreshItemRowLayout();
    updateLiveTotal();
    return row;
  }

  function refreshItemRowLayout() {
    const rows = Array.from(el.serviceItemsContainer.children);
    const isSingle = rows.length <= 1;
    rows.forEach((r) => {
      r.classList.toggle('single', isSingle);
      const btn = r.querySelector('.btn-remove-item');
      if (btn) btn.classList.toggle('hidden', isSingle);
    });
  }

  function updateLiveTotal() {
    const inputs = el.serviceItemsContainer.querySelectorAll('.item-cost-input');
    let sum = 0;
    inputs.forEach((inp) => {
      sum += parseNumeric(inp.value);
    });
    el.serviceLiveTotal.textContent = formatRupiah(sum);
  }

  function openAddServiceSheet({ log = null, fromTodo = null, quickReminder = null } = {}) {
    if (data.vehicles.length === 0) {
      showToast('Tambahkan kendaraan dulu di tab Kendaraan.');
      switchTab('kendaraan');
      return;
    }

    el.serviceItemsContainer.innerHTML = '';
    el.serviceFromTodoId.value = '';
    el.convertingPrBanner.classList.add('hidden');
    ui.serviceTags = { oil: false, service: false };
    ui.serviceTagManual = { oil: false, service: false };

    if (log) {
      el.serviceSheetTitle.textContent = 'Edit Riwayat Servis';
      el.btnSaveService.textContent = 'Simpan Perubahan';
      el.serviceLogId.value = log.id;
      populateVehicleSelect(el.serviceVehicle, log.vehicleId);
      el.serviceDate.value = log.date || getTodayLocal();
      el.serviceOdometer.value = log.odometer ? formatNumberDots(log.odometer) : '';
      el.serviceNotes.value = log.notes || '';
      const items = log.items && log.items.length > 0 ? log.items : [{ name: '', cost: 0 }];
      items.forEach((item) => addServiceItemRow(item.name, item.cost || ''));
      const tags = Array.isArray(log.tags) ? log.tags : detectTagsFromItems(items, log.notes || '');
      ui.serviceTags.oil = tags.includes('oil');
      ui.serviceTags.service = tags.includes('service');
      ui.serviceTagManual = { oil: true, service: true };
    } else if (fromTodo) {
      el.serviceSheetTitle.textContent = 'Selesaikan PR ke Riwayat';
      el.btnSaveService.textContent = 'Selesai & Simpan Riwayat';
      el.serviceLogId.value = '';
      el.serviceFromTodoId.value = fromTodo.id;
      populateVehicleSelect(el.serviceVehicle, fromTodo.vehicleId);
      el.serviceDate.value = getTodayLocal();
      el.serviceOdometer.value = '';
      el.serviceNotes.value = '';
      el.convertingPrText.innerHTML = `Menyelesaikan PR: <strong>${escapeHtml(fromTodo.text)}</strong>. Masukkan harga &amp; tanggal penggantiannya.`;
      el.convertingPrBanner.classList.remove('hidden');
      const row = addServiceItemRow(fromTodo.text, '');
      autoDetectFormTags();
      setTimeout(() => {
        const costField = row.querySelector('.item-cost-input');
        if (costField) costField.focus();
      }, 260);
    } else if (quickReminder) {
      const isOil = quickReminder.category === 'oil';
      el.serviceSheetTitle.textContent = isOil ? 'Catat Ganti Oli' : 'Catat Servis Rutin';
      el.btnSaveService.textContent = 'Simpan & Reset Pengingat';
      el.serviceLogId.value = '';
      populateVehicleSelect(el.serviceVehicle, quickReminder.vehicleId);
      el.serviceDate.value = getTodayLocal();
      el.serviceOdometer.value = '';
      el.serviceNotes.value = '';
      const row = addServiceItemRow(isOil ? 'Ganti oli mesin' : 'Service rutin', '');
      ui.serviceTags = { oil: isOil, service: !isOil };
      ui.serviceTagManual = { oil: isOil, service: !isOil };
      setTimeout(() => {
        const costField = row.querySelector('.item-cost-input');
        if (costField) costField.focus();
      }, 260);
    } else {
      el.serviceSheetTitle.textContent = 'Catat Servis Baru';
      el.btnSaveService.textContent = 'Simpan Riwayat';
      el.serviceLogId.value = '';
      populateVehicleSelect(el.serviceVehicle);
      el.serviceDate.value = getTodayLocal();
      el.serviceOdometer.value = '';
      el.serviceNotes.value = '';
      addServiceItemRow('', '');
    }

    syncTagToggleUI();
    openSheet(el.serviceSheetOverlay);
  }

  function handleServiceFormSubmit(e) {
    e.preventDefault();
    const vehicleId = el.serviceVehicle.value;
    const date = el.serviceDate.value || getTodayLocal();
    const odometerNum = parseNumeric(el.serviceOdometer.value);
    const notes = el.serviceNotes.value.trim();

    const rows = Array.from(el.serviceItemsContainer.querySelectorAll('.service-item-row'));
    const items = [];
    rows.forEach((row) => {
      const name = row.querySelector('.item-name-input').value.trim();
      const cost = parseNumeric(row.querySelector('.item-cost-input').value);
      if (name) {
        items.push({ name, cost });
      }
    });

    if (items.length === 0) {
      showToast('Isi minimal satu nama sparepart atau jasa.');
      const firstInput = el.serviceItemsContainer.querySelector('.item-name-input');
      if (firstInput) firstInput.focus();
      return;
    }

    const tags = [];
    if (ui.serviceTags.oil) tags.push('oil');
    if (ui.serviceTags.service) tags.push('service');

    const editId = el.serviceLogId.value;
    const fromTodoId = el.serviceFromTodoId.value;
    let savedLogId = editId;

    if (editId) {
      const idx = data.logs.findIndex((l) => l.id === editId);
      if (idx !== -1) {
        data.logs[idx] = {
          ...data.logs[idx],
          vehicleId,
          date,
          odometer: odometerNum > 0 ? odometerNum : null,
          notes,
          tags,
          items
        };
      }
      showToast('Riwayat servis diperbarui.');
    } else {
      savedLogId = genId('log');
      data.logs.unshift({
        id: savedLogId,
        vehicleId,
        date,
        odometer: odometerNum > 0 ? odometerNum : null,
        notes,
        tags,
        items
      });

      if (fromTodoId) {
        const todo = data.todos.find((t) => t.id === fromTodoId);
        if (todo) {
          todo.done = true;
          todo.completedAt = date;
        }
        ui.expandedLogIds.add(savedLogId);
        showToast('PR selesai & masuk ke riwayat servis!');
      } else {
        ui.expandedLogIds.add(savedLogId);
        showToast('Riwayat tersimpan & jadwal pengingat diperbarui.');
      }
    }

    saveData();
    closeSheet(el.serviceSheetOverlay);
    if (fromTodoId) {
      switchTab('riwayat');
    }
    renderAll();
  }

  /* ---------------- PR / Todo Sheet ---------------- */
  function openTodoSheet(todo = null) {
    if (data.vehicles.length === 0) {
      showToast('Tambahkan kendaraan dulu di tab Kendaraan.');
      switchTab('kendaraan');
      return;
    }
    if (todo) {
      el.todoSheetTitle.textContent = 'Edit PR Sparepart';
      el.todoId.value = todo.id;
      populateVehicleSelect(el.todoVehicle, todo.vehicleId);
      el.todoText.value = todo.text;
      el.todoDate.value = todo.createdAt || getTodayLocal();
    } else {
      el.todoSheetTitle.textContent = 'Tambah PR Sparepart';
      el.todoId.value = '';
      populateVehicleSelect(el.todoVehicle);
      el.todoText.value = '';
      el.todoDate.value = getTodayLocal();
    }
    openSheet(el.todoSheetOverlay);
    setTimeout(() => el.todoText.focus(), 250);
  }

  function handleTodoFormSubmit(e) {
    e.preventDefault();
    const vehicleId = el.todoVehicle.value;
    const text = el.todoText.value.trim();
    const createdAt = el.todoDate.value || getTodayLocal();

    if (!text) {
      showToast('Tulis nama komponen yang perlu diganti.');
      el.todoText.focus();
      return;
    }

    const editId = el.todoId.value;
    if (editId) {
      const idx = data.todos.findIndex((t) => t.id === editId);
      if (idx !== -1) {
        data.todos[idx] = { ...data.todos[idx], vehicleId, text, createdAt };
      }
      showToast('Daftar PR diperbarui.');
    } else {
      data.todos.unshift({
        id: genId('pr'),
        vehicleId,
        text,
        createdAt,
        done: false
      });
      ui.prFilter = 'active';
      showToast('PR sparepart ditambahkan.');
    }

    saveData();
    closeSheet(el.todoSheetOverlay);
    renderAll();
  }

  /* ---------------- Vehicle Sheet ---------------- */
  function setVehicleTypeUI(type) {
    el.vehicleType.value = type;
    el.vehicleTypeSelector.querySelectorAll('.type-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.type === type);
    });
  }

  function openVehicleSheet(vehicle = null) {
    const rem = normalizeReminders(vehicle && vehicle.reminders);
    if (vehicle) {
      el.vehicleSheetTitle.textContent = 'Edit Kendaraan';
      el.vehicleId.value = vehicle.id;
      el.vehicleName.value = vehicle.name || '';
      setVehicleTypeUI(vehicle.type || 'Motor');
      el.vehiclePlate.value = vehicle.plate || '';
      el.vehicleNotes.value = vehicle.notes || '';
    } else {
      el.vehicleSheetTitle.textContent = 'Tambah Kendaraan';
      el.vehicleId.value = '';
      el.vehicleName.value = '';
      setVehicleTypeUI('Motor');
      el.vehiclePlate.value = '';
      el.vehicleNotes.value = '';
    }
    el.vehicleOilMonths.value = String(rem.oilMonths);
    el.vehicleOilKm.value = rem.oilKm ? formatNumberDots(rem.oilKm) : '';
    el.vehicleServiceMonths.value = String(rem.serviceMonths);
    el.vehicleServiceKm.value = rem.serviceKm ? formatNumberDots(rem.serviceKm) : '';
    openSheet(el.vehicleSheetOverlay);
    setTimeout(() => el.vehicleName.focus(), 250);
  }

  function handleVehicleFormSubmit(e) {
    e.preventDefault();
    const name = el.vehicleName.value.trim();
    const type = el.vehicleType.value || 'Motor';
    const plate = el.vehiclePlate.value.trim().toUpperCase();
    const notes = el.vehicleNotes.value.trim();
    const reminders = normalizeReminders({
      oilMonths: Number(el.vehicleOilMonths.value),
      oilKm: parseNumeric(el.vehicleOilKm.value),
      serviceMonths: Number(el.vehicleServiceMonths.value),
      serviceKm: parseNumeric(el.vehicleServiceKm.value)
    });

    if (!name) {
      showToast('Nama kendaraan wajib diisi.');
      el.vehicleName.focus();
      return;
    }

    const editId = el.vehicleId.value;
    if (editId) {
      const idx = data.vehicles.findIndex((v) => v.id === editId);
      if (idx !== -1) {
        data.vehicles[idx] = { ...data.vehicles[idx], name, type, plate, notes, reminders };
      }
      showToast('Data kendaraan diperbarui.');
    } else {
      data.vehicles.push({
        id: genId('veh'),
        name,
        type,
        plate,
        notes,
        reminders
      });
      showToast(`${name} ditambahkan ke garasi.`);
    }

    saveData();
    closeSheet(el.vehicleSheetOverlay);
    renderAll();
  }

  /* ---------------- Reminder Settings Sheet ---------------- */
  function updateNotifStatusUI() {
    if (!('Notification' in window)) {
      el.notifStatusDesc.textContent = 'Browser ini belum mendukung notifikasi. Gunakan tombol "Kalender HP".';
      el.btnEnableNotif.classList.add('hidden');
      return;
    }
    el.btnEnableNotif.classList.remove('hidden');
    if (Notification.permission === 'granted') {
      el.notifStatusDesc.textContent = 'Aktif! HP akan mengingatkan saat ada jadwal jatuh tempo.';
      el.btnEnableNotif.textContent = 'Tes Notif';
    } else if (Notification.permission === 'denied') {
      el.notifStatusDesc.textContent = 'Notifikasi diblokir di setelan Chrome. Gunakan tombol "Kalender HP".';
      el.btnEnableNotif.textContent = 'Diblokir';
    } else {
      el.notifStatusDesc.textContent = 'Aktifkan agar muncul pengingat saat aplikasi dibuka.';
      el.btnEnableNotif.textContent = 'Aktifkan';
    }
  }

  function loadReminderFormForVehicle(vehicleId) {
    const v = getVehicleById(vehicleId) || data.vehicles[0];
    if (!v) return;
    const rem = normalizeReminders(v.reminders);
    el.reminderVehicleId.value = v.id;
    el.reminderVehicleSelect.value = v.id;
    el.remOilMonths.value = String(rem.oilMonths);
    el.remOilKm.value = rem.oilKm ? formatNumberDots(rem.oilKm) : '';
    el.remServiceMonths.value = String(rem.serviceMonths);
    el.remServiceKm.value = rem.serviceKm ? formatNumberDots(rem.serviceKm) : '';
  }

  function openReminderSettingsSheet(preferredVehicleId) {
    if (data.vehicles.length === 0) {
      showToast('Tambahkan kendaraan dulu.');
      return;
    }
    populateVehicleSelect(el.reminderVehicleSelect, preferredVehicleId);
    loadReminderFormForVehicle(el.reminderVehicleSelect.value);
    updateNotifStatusUI();
    openSheet(el.reminderSheetOverlay);
  }

  function handleReminderFormSubmit(e) {
    e.preventDefault();
    const vId = el.reminderVehicleSelect.value;
    const idx = data.vehicles.findIndex((v) => v.id === vId);
    if (idx === -1) return;

    data.vehicles[idx].reminders = normalizeReminders({
      oilMonths: Number(el.remOilMonths.value),
      oilKm: parseNumeric(el.remOilKm.value),
      serviceMonths: Number(el.remServiceMonths.value),
      serviceKm: parseNumeric(el.remServiceKm.value)
    });

    saveData();
    closeSheet(el.reminderSheetOverlay);
    renderAll();
    showToast(`Jadwal pengingat ${data.vehicles[idx].name} disimpan.`);
  }

  /* ---------------- Backup / Share Utilities ---------------- */
  function triggerFileDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportJson() {
    const filename = `servisinkita-backup-${getTodayLocal()}.json`;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    triggerFileDownload(blob, filename);
    showToast(`Backup ${filename} diunduh.`);
  }

  function escapeCsvCell(val) {
    const str = String(val ?? '');
    if (/[",\r\n;]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function buildCsvContent(sourceData) {
    const headers = [
      'Tipe', 'Kendaraan', 'Jenis', 'Plat', 'Tanggal',
      'Odometer', 'Item_atau_PR', 'Biaya', 'Status_PR',
      'Kategori', 'Catatan', 'ID_Grup'
    ];
    const rows = [headers.join(',')];
    const vehicleMap = new Map();
    (sourceData.vehicles || []).forEach((v) => vehicleMap.set(v.id, v));

    // 1. Vehicles metadata rows (preserves notes, plate, and custom reminders)
    (sourceData.vehicles || []).forEach((v) => {
      const rem = normalizeReminders(v.reminders);
      const remSpec = `oil:${rem.oilMonths}m/${rem.oilKm}km;srv:${rem.serviceMonths}m/${rem.serviceKm}km`;
      rows.push([
        'KENDARAAN',
        v.name || '',
        v.type || 'Motor',
        v.plate || '',
        '',
        '',
        '',
        '',
        '',
        remSpec,
        v.notes || '',
        v.id || ''
      ].map(escapeCsvCell).join(','));
    });

    // 2. Service Logs (newest first, 1 row per item)
    const sortedLogs = (sourceData.logs || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    sortedLogs.forEach((log) => {
      const v = vehicleMap.get(log.vehicleId) || { name: 'Kendaraan', type: 'Motor', plate: '' };
      const tags = (Array.isArray(log.tags) ? log.tags : detectTagsFromItems(log.items || [], log.notes || '')).join(';');
      const items = log.items && log.items.length > 0 ? log.items : [{ name: 'Servis kendaraan', cost: 0 }];
      items.forEach((item) => {
        rows.push([
          'SERVIS',
          v.name || '',
          v.type || 'Motor',
          v.plate || '',
          log.date || '',
          log.odometer || '',
          item.name || '',
          Number(item.cost) || 0,
          '',
          tags,
          log.notes || '',
          log.id || ''
        ].map(escapeCsvCell).join(','));
      });
    });

    // 3. Maintenance PR / To-Dos
    (sourceData.todos || []).forEach((todo) => {
      const v = vehicleMap.get(todo.vehicleId) || { name: 'Kendaraan', type: 'Motor', plate: '' };
      rows.push([
        'PR',
        v.name || '',
        v.type || 'Motor',
        v.plate || '',
        todo.createdAt || '',
        '',
        todo.text || '',
        '',
        todo.done ? 'Selesai' : 'Aktif',
        '',
        todo.completedAt || '',
        todo.id || ''
      ].map(escapeCsvCell).join(','));
    });

    return '\uFEFF' + rows.join('\r\n');
  }

  function exportCsv() {
    const filename = `servisinkita-backup-${getTodayLocal()}.csv`;
    const csv = buildCsvContent(data);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    triggerFileDownload(blob, filename);
    showToast(`Backup ${filename} diunduh.`);
  }

  function parseCsvRows(text) {
    const cleaned = String(text || '').replace(/^\uFEFF/, '');
    const firstLine = cleaned.split(/\r?\n/, 1)[0] || '';
    const commaCount = (firstLine.match(/,/g) || []).length;
    const semiCount = (firstLine.match(/;/g) || []).length;
    const delim = semiCount > commaCount ? ';' : ',';

    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (inQuotes) {
        if (ch === '"') {
          if (cleaned[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === delim) {
        row.push(field);
        field = '';
      } else if (ch === '\r') {
        if (cleaned[i + 1] === '\n') i++;
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else if (ch === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
    if (field.length > 0 || row.length > 0) {
      row.push(field);
      rows.push(row);
    }
    return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
  }

  function parseReminderSpec(spec) {
    const rem = { ...DEFAULT_REMINDERS };
    if (!spec) return rem;
    const oilM = spec.match(/oil:(\d+)m\/(\d+)km/i);
    if (oilM) {
      rem.oilMonths = Number(oilM[1]) || rem.oilMonths;
      rem.oilKm = Number(oilM[2]) || 0;
    }
    const srvM = spec.match(/srv:(\d+)m\/(\d+)km/i);
    if (srvM) {
      rem.serviceMonths = Number(srvM[1]) || rem.serviceMonths;
      rem.serviceKm = Number(srvM[2]) || 0;
    }
    return rem;
  }

  function parseCsvToData(text) {
    const rows = parseCsvRows(text);
    if (rows.length < 2) return null;

    const headerMap = {};
    rows[0].forEach((h, idx) => {
      headerMap[h.trim().toLowerCase().replace(/\s+/g, '_')] = idx;
    });

    const col = (r, keys) => {
      for (let i = 0; i < keys.length; i++) {
        const idx = headerMap[keys[i]];
        if (idx !== undefined && r[idx] !== undefined) return r[idx].trim();
      }
      return '';
    };

    if (headerMap['kendaraan'] === undefined && headerMap['item_atau_pr'] === undefined && headerMap['item'] === undefined) {
      return null;
    }

    const vehicles = [];
    const vehiclesByKey = new Map();
    const todos = [];
    const logsMap = new Map();

    function ensureVehicle(name, type, plate, preferredId) {
      const cleanName = name || 'Kendaraan';
      const key = cleanName.toLowerCase();
      if (vehiclesByKey.has(key)) {
        const existing = vehiclesByKey.get(key);
        if (plate && !existing.plate) existing.plate = plate;
        if (type && !existing.type) existing.type = type;
        return existing;
      }
      const v = {
        id: preferredId || genId('veh'),
        name: cleanName,
        type: type || 'Motor',
        plate: plate || '',
        notes: '',
        reminders: { ...DEFAULT_REMINDERS }
      };
      vehicles.push(v);
      vehiclesByKey.set(key, v);
      return v;
    }

    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      const tipe = (col(r, ['tipe', 'type']) || 'SERVIS').toUpperCase();
      const vName = col(r, ['kendaraan', 'unit', 'vehicle']);
      const vType = col(r, ['jenis']);
      const vPlate = col(r, ['plat', 'plate']);
      const dateStr = col(r, ['tanggal', 'date']);
      const odoStr = col(r, ['odometer', 'km']);
      const itemText = col(r, ['item_atau_pr', 'item', 'sparepart', 'keterangan']);
      const costNum = parseNumeric(col(r, ['biaya', 'harga', 'cost']));
      const statusPr = col(r, ['status_pr', 'status']);
      const kategori = col(r, ['kategori', 'tags']);
      const catatan = col(r, ['catatan', 'notes']);
      const groupId = col(r, ['id_grup', 'id']);

      if (!vName && !itemText) continue;

      if (tipe === 'KENDARAAN') {
        const v = ensureVehicle(vName, vType, vPlate, groupId);
        if (vType) v.type = vType;
        if (vPlate) v.plate = vPlate;
        if (catatan) v.notes = catatan;
        if (kategori) v.reminders = parseReminderSpec(kategori);
        continue;
      }

      const v = ensureVehicle(vName, vType, vPlate);

      if (tipe === 'PR' || tipe === 'TODO') {
        if (!itemText) continue;
        const done = /selesai|done|true|ya/i.test(statusPr);
        const todoObj = {
          id: groupId || genId('pr'),
          vehicleId: v.id,
          text: itemText,
          createdAt: dateStr || getTodayLocal(),
          done
        };
        if (done && catatan) todoObj.completedAt = catatan;
        todos.push(todoObj);
        continue;
      }

      // Default: SERVIS
      if (!itemText) continue;
      const logKey = groupId || `${v.id}::${dateStr || getTodayLocal()}`;
      if (!logsMap.has(logKey)) {
        const explicitTags = kategori
          ? kategori.split(/[;|,]/).map((s) => s.trim().toLowerCase()).filter((t) => t === 'oil' || t === 'service')
          : [];
        logsMap.set(logKey, {
          id: groupId || genId('log'),
          vehicleId: v.id,
          date: dateStr || getTodayLocal(),
          odometer: parseNumeric(odoStr) || null,
          notes: catatan || '',
          tags: explicitTags,
          items: []
        });
      }
      const logEntry = logsMap.get(logKey);
      logEntry.items.push({ name: itemText, cost: costNum });
      if (catatan && !logEntry.notes) logEntry.notes = catatan;
      const odoVal = parseNumeric(odoStr);
      if (odoVal > 0 && !logEntry.odometer) logEntry.odometer = odoVal;
    }

    const logs = Array.from(logsMap.values()).map((l) => ({
      ...l,
      tags: l.tags.length > 0 ? l.tags : detectTagsFromItems(l.items, l.notes)
    }));

    if (vehicles.length === 0 && logs.length === 0 && todos.length === 0) return null;
    return normalizeData({ vehicles, todos, logs });
  }

  function copyTextToClipboard(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => showToast(successMsg))
        .catch(() => fallbackCopy(text, successMsg));
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg);
    } catch (err) {
      showToast('Gagal menyalin teks.');
    }
    ta.remove();
  }

  function formatSingleLogWa(log) {
    const lines = [
      `*Riwayat Servis — ${getVehicleName(log.vehicleId)}*`,
      `Tanggal: ${formatDateId(log.date)}`
    ];
    if (log.odometer) lines.push(`Odometer: ${Number(log.odometer).toLocaleString('id-ID')} km`);
    lines.push('');
    (log.items || []).forEach((item) => {
      lines.push(`• ${item.name}${item.cost > 0 ? ` (${formatRupiah(item.cost)})` : ''}`);
    });
    const total = getLogTotal(log);
    if (total > 0) {
      lines.push('');
      lines.push(`*Total: ${formatRupiah(total)}*`);
    }
    if (log.notes) lines.push(`Catatan: ${log.notes}`);
    return lines.join('\n');
  }

  function buildFullWaSummary() {
    const targetVehicles =
      ui.selectedVehicleId === 'all'
        ? data.vehicles
        : data.vehicles.filter((v) => v.id === ui.selectedVehicleId);

    const lines = ['*BUKU SERVIS — SERVISINKITA*', ''];
    targetVehicles.forEach((v) => {
      const logs = data.logs
        .filter((l) => l.vehicleId === v.id)
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      const total = logs.reduce((s, l) => s + getLogTotal(l), 0);
      lines.push(`*${v.name}* (${logs.length}x servis • Total ${formatRupiah(total)})`);
      logs.forEach((l) => {
        const itemSummary = (l.items || [])
          .map((i) => `${i.name}${i.cost > 0 ? ` ${formatRupiah(i.cost)}` : ''}`)
          .join(', ');
        lines.push(`- ${formatDateId(l.date)}: ${itemSummary}`);
      });
      const prs = data.todos.filter((t) => !t.done && t.vehicleId === v.id);
      if (prs.length > 0) {
        lines.push(`  PR aktif: ${prs.map((p) => p.text).join('; ')}`);
      }
      lines.push('');
    });
    return lines.join('\n').trim();
  }

  function handleImportFile(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const rawText = String(reader.result || '');
        const isCsvFile = /\.csv$/i.test(file.name) || (!rawText.trim().startsWith('{') && rawText.includes(','));
        let parsed = null;
        let formatLabel = 'JSON';

        if (isCsvFile) {
          formatLabel = 'CSV';
          parsed = parseCsvToData(rawText);
        } else {
          const jsonObj = JSON.parse(rawText);
          if (isValidSchema(jsonObj)) parsed = normalizeData(jsonObj);
        }

        if (!parsed) {
          showToast(`Format file ${formatLabel} tidak dikenali.`);
          return;
        }
        openConfirm({
          title: `Pulihkan Data (${formatLabel})?`,
          message: `File berisi ${parsed.vehicles.length} kendaraan, ${parsed.logs.length} riwayat servis, dan ${parsed.todos.length} daftar PR. Data saat ini akan diganti.`,
          confirmLabel: 'Pulihkan Data',
          isDanger: false,
          onConfirm: () => {
            data = normalizeData(parsed);
            ui.selectedVehicleId = 'all';
            ui.expandedLogIds.clear();
            saveData();
            renderAll();
            showToast(`Data berhasil dipulihkan dari ${formatLabel}!`);
          }
        });
      } catch (err) {
        showToast('Gagal membaca file backup.');
      }
    };
    reader.readAsText(file);
  }

  /* ---------------- Event Listeners ---------------- */
  function bindEvents() {
    // Bottom Navigation
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.nav));
    });

    // Vehicle Filter Chips
    el.vehicleChips.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-vehicle-chip]');
      if (!chip) return;
      ui.selectedVehicleId = chip.dataset.vehicleChip;
      renderAll();
      const activeEl = el.vehicleChips.querySelector('.vehicle-chip.active');
      if (activeEl && activeEl.scrollIntoView) {
        activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });

    el.vehicleChips.addEventListener('scroll', updateChipScrollAffordance, { passive: true });
    window.addEventListener('resize', updateChipScrollAffordance);

    if (el.btnChipScrollLeft) {
      el.btnChipScrollLeft.addEventListener('click', () => {
        el.vehicleChips.scrollBy({ left: -170, behavior: 'smooth' });
      });
    }
    if (el.btnChipScrollRight) {
      el.btnChipScrollRight.addEventListener('click', () => {
        el.vehicleChips.scrollBy({ left: 170, behavior: 'smooth' });
      });
    }

    // Reminder Section Interactions (delegated)
    el.reminderSection.addEventListener('click', (e) => {
      if (e.target.closest('#btnToggleReminders')) {
        ui.remindersExpanded = !ui.remindersExpanded;
        renderReminders();
        return;
      }

      if (e.target.closest('#btnOpenReminderSettings')) {
        openReminderSettingsSheet(ui.selectedVehicleId !== 'all' ? ui.selectedVehicleId : undefined);
        return;
      }

      const quickBtn = e.target.closest('[data-quick-log-vehicle]');
      if (quickBtn) {
        openAddServiceSheet({
          quickReminder: {
            vehicleId: quickBtn.dataset.quickLogVehicle,
            category: quickBtn.dataset.quickLogCat
          }
        });
      }
    });

    // Search & Year
    el.searchInput.addEventListener('input', () => {
      ui.searchQuery = el.searchInput.value;
      el.btnClearSearch.classList.toggle('hidden', ui.searchQuery.length === 0);
      renderSummaryCard();
      renderTimeline();
    });

    el.btnClearSearch.addEventListener('click', () => {
      ui.searchQuery = '';
      el.searchInput.value = '';
      el.btnClearSearch.classList.add('hidden');
      renderSummaryCard();
      renderTimeline();
      el.searchInput.focus();
    });

    el.yearFilter.addEventListener('change', () => {
      ui.selectedYear = el.yearFilter.value;
      renderSummaryCard();
      renderTimeline();
    });

    // Offline Pill
    el.btnOfflineInfo.addEventListener('click', () => {
      showToast('Data tersimpan otomatis di HP (offline-first).');
    });

    // Dark / Light Mode Toggle
    function applyTheme(theme, persist = false) {
      const isDark = theme === 'dark';
      if (isDark) {
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
      if (el.metaThemeColor) {
        el.metaThemeColor.setAttribute('content', isDark ? '#0b1120' : '#1D4ED8');
      }
      if (el.btnToggleTheme) {
        el.btnToggleTheme.setAttribute(
          'aria-label',
          isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'
        );
      }
      if (persist) {
        try {
          localStorage.setItem(THEME_KEY, theme);
        } catch (e) {}
      }
    }

    if (el.btnToggleTheme) {
      el.btnToggleTheme.addEventListener('click', () => {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const next = isDark ? 'light' : 'dark';
        applyTheme(next, true);
        showToast(next === 'dark' ? 'Mode gelap aktif.' : 'Mode terang aktif.');
      });
    }

    applyTheme(
      document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light',
      false
    );

    // Timeline Interactions (delegated)
    el.timelineList.addEventListener('click', (e) => {
      const toggleBtn = e.target.closest('[data-toggle-log]');
      if (toggleBtn) {
        const id = toggleBtn.dataset.toggleLog;
        if (ui.expandedLogIds.has(id)) ui.expandedLogIds.delete(id);
        else ui.expandedLogIds.add(id);
        renderTimeline();
        return;
      }

      const editBtn = e.target.closest('[data-edit-log]');
      if (editBtn) {
        const log = data.logs.find((l) => l.id === editBtn.dataset.editLog);
        if (log) openAddServiceSheet({ log });
        return;
      }

      const copyBtn = e.target.closest('[data-copy-log]');
      if (copyBtn) {
        const log = data.logs.find((l) => l.id === copyBtn.dataset.copyLog);
        if (log) copyTextToClipboard(formatSingleLogWa(log), 'Ringkasan servis disalin.');
        return;
      }

      const deleteBtn = e.target.closest('[data-delete-log]');
      if (deleteBtn) {
        const logId = deleteBtn.dataset.deleteLog;
        const log = data.logs.find((l) => l.id === logId);
        if (!log) return;
        openConfirm({
          title: 'Hapus Riwayat Servis?',
          message: `Riwayat ${getVehicleName(log.vehicleId)} tanggal ${formatDateId(log.date)} akan dihapus permanen.`,
          confirmLabel: 'Hapus',
          isDanger: true,
          onConfirm: () => {
            data.logs = data.logs.filter((l) => l.id !== logId);
            ui.expandedLogIds.delete(logId);
            saveData();
            renderAll();
            showToast('Riwayat servis dihapus.');
          }
        });
      }
    });

    // PR Segmented Control & Delegated Actions
    document.querySelectorAll('[data-pr-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.prFilter = btn.dataset.prFilter;
        renderTodos();
      });
    });

    el.btnOpenAddTodo.addEventListener('click', () => openTodoSheet());

    el.todoList.addEventListener('click', (e) => {
      const convertBtn = e.target.closest('[data-convert-todo]');
      if (convertBtn) {
        const todo = data.todos.find((t) => t.id === convertBtn.dataset.convertTodo);
        if (todo) openAddServiceSheet({ fromTodo: todo });
        return;
      }

      const editBtn = e.target.closest('[data-edit-todo]');
      if (editBtn) {
        const todo = data.todos.find((t) => t.id === editBtn.dataset.editTodo);
        if (todo) openTodoSheet(todo);
        return;
      }

      const reopenBtn = e.target.closest('[data-reopen-todo]');
      if (reopenBtn) {
        const todo = data.todos.find((t) => t.id === reopenBtn.dataset.reopenTodo);
        if (todo) {
          todo.done = false;
          delete todo.completedAt;
          saveData();
          renderAll();
          showToast('PR diaktifkan kembali.');
        }
        return;
      }

      const deleteBtn = e.target.closest('[data-delete-todo]');
      if (deleteBtn) {
        const id = deleteBtn.dataset.deleteTodo;
        const todo = data.todos.find((t) => t.id === id);
        if (!todo) return;
        openConfirm({
          title: 'Hapus PR Sparepart?',
          message: `"${todo.text}" akan dihapus dari daftar PR.`,
          confirmLabel: 'Hapus',
          isDanger: true,
          onConfirm: () => {
            data.todos = data.todos.filter((t) => t.id !== id);
            saveData();
            renderAll();
            showToast('PR dihapus.');
          }
        });
      }
    });

    // Vehicles Delegated Actions
    el.btnOpenAddVehicle.addEventListener('click', () => openVehicleSheet());

    el.vehicleList.addEventListener('click', (e) => {
      const viewBtn = e.target.closest('[data-view-vehicle]');
      if (viewBtn) {
        ui.selectedVehicleId = viewBtn.dataset.viewVehicle;
        switchTab('riwayat');
        renderAll();
        return;
      }

      const remBtn = e.target.closest('[data-config-reminder]');
      if (remBtn) {
        openReminderSettingsSheet(remBtn.dataset.configReminder);
        return;
      }

      const editBtn = e.target.closest('[data-edit-vehicle]');
      if (editBtn) {
        const v = getVehicleById(editBtn.dataset.editVehicle);
        if (v) openVehicleSheet(v);
        return;
      }

      const deleteBtn = e.target.closest('[data-delete-vehicle]');
      if (deleteBtn) {
        const v = getVehicleById(deleteBtn.dataset.deleteVehicle);
        if (!v) return;
        const logCount = data.logs.filter((l) => l.vehicleId === v.id).length;
        const prCount = data.todos.filter((t) => t.vehicleId === v.id).length;
        openConfirm({
          title: `Hapus ${v.name}?`,
          message: `Menghapus unit ini juga akan menghapus ${logCount} riwayat servis dan ${prCount} catatan PR miliknya.`,
          confirmLabel: 'Hapus Unit',
          isDanger: true,
          onConfirm: () => {
            data.vehicles = data.vehicles.filter((item) => item.id !== v.id);
            data.logs = data.logs.filter((l) => l.vehicleId !== v.id);
            data.todos = data.todos.filter((t) => t.vehicleId !== v.id);
            if (ui.selectedVehicleId === v.id) ui.selectedVehicleId = 'all';
            saveData();
            renderAll();
            showToast(`${v.name} dihapus.`);
          }
        });
      }
    });

    // FAB & Service Form
    el.btnFabAddService.addEventListener('click', () => openAddServiceSheet());
    el.btnAddServiceItem.addEventListener('click', () => {
      const row = addServiceItemRow('', '');
      const nameField = row.querySelector('.item-name-input');
      if (nameField) nameField.focus();
    });

    [el.serviceOdometer, el.vehicleOilKm, el.vehicleServiceKm, el.remOilKm, el.remServiceKm].forEach((inp) => {
      if (!inp) return;
      inp.addEventListener('input', () => {
        inp.value = formatNumberDots(inp.value);
      });
    });

    el.tagToggleOil.addEventListener('click', () => {
      ui.serviceTags.oil = !ui.serviceTags.oil;
      ui.serviceTagManual.oil = true;
      syncTagToggleUI();
    });

    el.tagToggleService.addEventListener('click', () => {
      ui.serviceTags.service = !ui.serviceTags.service;
      ui.serviceTagManual.service = true;
      syncTagToggleUI();
    });

    el.serviceForm.addEventListener('submit', handleServiceFormSubmit);
    el.todoForm.addEventListener('submit', handleTodoFormSubmit);
    el.vehicleForm.addEventListener('submit', handleVehicleFormSubmit);
    el.reminderForm.addEventListener('submit', handleReminderFormSubmit);

    el.reminderVehicleSelect.addEventListener('change', () => {
      loadReminderFormForVehicle(el.reminderVehicleSelect.value);
    });

    el.btnEnableNotif.addEventListener('click', async () => {
      if (!('Notification' in window)) return;
      if (Notification.permission === 'granted') {
        maybeNotifyDueReminders(true);
        showToast('Notifikasi dikirim.');
        return;
      }
      if (Notification.permission === 'denied') {
        showToast('Aktifkan izin notifikasi di setelan browser Chrome.');
        return;
      }
      try {
        const res = await Notification.requestPermission();
        updateNotifStatusUI();
        if (res === 'granted') {
          maybeNotifyDueReminders(true);
          showToast('Notifikasi pengingat diaktifkan!');
        }
      } catch (err) {
        showToast('Gagal mengaktifkan notifikasi.');
      }
    });

    el.vehicleTypeSelector.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-type]');
      if (btn) setVehicleTypeUI(btn.dataset.type);
    });

    // Backup Actions
    el.btnExportJson.addEventListener('click', exportJson);
    if (el.btnExportCsv) {
      el.btnExportCsv.addEventListener('click', exportCsv);
    }
    el.btnCopyWaSummary.addEventListener('click', () => {
      copyTextToClipboard(buildFullWaSummary(), 'Ringkasan riwayat WA disalin!');
    });
    el.btnImportJson.addEventListener('click', () => el.importFileInput.click());
    el.importFileInput.addEventListener('change', handleImportFile);
    el.btnResetSeed.addEventListener('click', () => {
      openConfirm({
        title: 'Reset ke Data Contoh?',
        message: 'Seluruh data saat ini akan diganti dengan data contoh penggunaan. Pastikan sudah backup JSON jika tidak ingin kehilangan catatan Anda.',
        confirmLabel: 'Ya, Reset',
        isDanger: true,
        onConfirm: () => {
          data = cloneSeed();
          ui.selectedVehicleId = 'all';
          ui.searchQuery = '';
          ui.selectedYear = 'all';
          ui.expandedLogIds.clear();
          el.searchInput.value = '';
          el.btnClearSearch.classList.add('hidden');
          saveData();
          renderAll();
          showToast('Data dikembalikan ke data contoh.');
        }
      });
    });

    el.btnClearAllData.addEventListener('click', () => {
      openConfirm({
        title: 'Kosongkan Semua Data?',
        message: 'Semua kendaraan, riwayat servis, dan PR di perangkat ini akan dihapus agar Anda bisa mulai mencatat dari kosong.',
        confirmLabel: 'Kosongkan',
        isDanger: true,
        onConfirm: () => {
          data = { vehicles: [], todos: [], logs: [] };
          ui.selectedVehicleId = 'all';
          ui.searchQuery = '';
          ui.selectedYear = 'all';
          ui.expandedLogIds.clear();
          el.searchInput.value = '';
          el.btnClearSearch.classList.add('hidden');
          saveData();
          renderAll();
          showToast('Semua data dikosongkan.');
        }
      });
    });

    // Confirm Sheet Action
    el.btnConfirmAction.addEventListener('click', () => {
      const cb = confirmCallback;
      confirmCallback = null;
      closeSheet(el.confirmSheetOverlay);
      if (typeof cb === 'function') cb();
    });

    // Close Sheet via Close Buttons or Backdrop
    document.querySelectorAll('[data-close-sheet]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.closeSheet);
        if (target) closeSheet(target);
      });
    });

    document.querySelectorAll('.sheet-overlay').forEach((overlay) => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeSheet(overlay);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.sheet-overlay.open').forEach((overlay) => closeSheet(overlay));
      }
    });

    // PWA Install Prompt & Standalone Detection
    function isStandaloneMode() {
      return (
        (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
        window.navigator.standalone === true
      );
    }

    function updateInstallButtonsUI() {
      const installed = isStandaloneMode();
      if (el.btnHeaderInstall) {
        el.btnHeaderInstall.classList.toggle('hidden', installed);
      }
      if (el.btnSheetInstallNow) {
        el.btnSheetInstallNow.classList.toggle('hidden', installed || !deferredInstallPrompt);
      }
      if (installed && el.btnInstallPwa && el.installCardDesc) {
        el.btnInstallPwa.classList.add('hidden');
        el.installCardDesc.textContent = 'ServisinKita sudah terpasang di HP Anda dan siap dipakai kapan saja, termasuk saat offline.';
      }
    }

    async function handleInstallClick() {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        if (choice && choice.outcome === 'accepted') {
          closeSheet(el.installSheetOverlay);
          showToast('ServisinKita sedang dipasang ke layar HP!');
          updateInstallButtonsUI();
        }
        return;
      }
      openSheet(el.installSheetOverlay);
    }

    if (el.btnHeaderInstall) {
      el.btnHeaderInstall.addEventListener('click', handleInstallClick);
    }
    if (el.btnInstallPwa) {
      el.btnInstallPwa.addEventListener('click', handleInstallClick);
    }
    if (el.btnSheetInstallNow) {
      el.btnSheetInstallNow.addEventListener('click', handleInstallClick);
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      updateInstallButtonsUI();
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      closeSheet(el.installSheetOverlay);
      if (el.btnHeaderInstall) el.btnHeaderInstall.classList.add('hidden');
      if (el.btnInstallPwa) el.btnInstallPwa.classList.add('hidden');
      if (el.btnSheetInstallNow) el.btnSheetInstallNow.classList.add('hidden');
      if (el.installCardDesc) {
        el.installCardDesc.textContent = 'ServisinKita berhasil dipasang di layar utama HP Anda!';
      }
      showToast('ServisinKita berhasil dipasang di HP!');
    });

    updateInstallButtonsUI();

    // Auto-open install sheet when opened from README "?install=1" link
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('install') === '1' && !isStandaloneMode()) {
        setTimeout(() => openSheet(el.installSheetOverlay), 350);
        if (window.history && window.history.replaceState) {
          params.delete('install');
          const cleanUrl = window.location.pathname + (params.toString() ? `?${params.toString()}` : '') + window.location.hash;
          window.history.replaceState({}, '', cleanUrl);
        }
      }
    } catch (e) {}
  }

  /* ---------------- Service Worker ---------------- */
  function registerServiceWorker() {
    if ('serviceWorker' in navigator && (location.protocol === 'http:' || location.protocol === 'https:')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Ignore registration errors in restricted contexts
      });
    }
  }

  /* ---------------- Init ---------------- */
  data = loadData();
  bindEvents();
  renderAll();
  registerServiceWorker();
  maybeNotifyDueReminders(false);
})();
