const STORAGE_KEY = 'invoice-app-data-v1';
const THEME_KEY = 'invoice-app-theme';
const FILTERS_KEY = 'invoice-app-filters-v1';
const APP_BASE_PATH = getAppBasePath();

const state = {
  invoices: [],
  filters: new Set(),
  selectedInvoiceId: null,
  formMode: 'create',
  editingInvoiceId: null,
  trapCleanup: null,
  lastFocusedElement: null,
};

let itemIdCounter = 0;

const elements = {
  body: document.body,
  themeToggle: document.getElementById('themeToggle'),
  themeIcon: document.getElementById('themeIcon'),
  invoiceCount: document.getElementById('invoiceCount'),
  filterToggle: document.getElementById('filterToggle'),
  filterMenu: document.getElementById('filterMenu'),
  filterInputs: Array.from(document.querySelectorAll("#filterMenu input[type='checkbox']")),
  activeFilters: document.getElementById('activeFilters'),
  activeFilterTags: document.getElementById('activeFilterTags'),
  newInvoiceBtn: document.getElementById('newInvoiceBtn'),
  invoiceList: document.getElementById('invoiceList'),
  emptyState: document.getElementById('emptyState'),
  emptyStateTitle: document.getElementById('emptyStateTitle'),
  emptyStateDescription: document.getElementById('emptyStateDescription'),
  listView: document.getElementById('listView'),
  detailView: document.getElementById('detailView'),
  backToList: document.getElementById('backToList'),
  detailStatus: document.getElementById('detailStatus'),
  detailId: document.getElementById('detailId'),
  detailDescription: document.getElementById('detailDescription'),
  detailSenderAddress: document.getElementById('detailSenderAddress'),
  detailCreatedAt: document.getElementById('detailCreatedAt'),
  detailPaymentDue: document.getElementById('detailPaymentDue'),
  detailClientName: document.getElementById('detailClientName'),
  detailClientAddress: document.getElementById('detailClientAddress'),
  detailClientEmail: document.getElementById('detailClientEmail'),
  detailItems: document.getElementById('detailItems'),
  detailTotal: document.getElementById('detailTotal'),
  editInvoiceBtn: document.getElementById('editInvoiceBtn'),
  deleteInvoiceBtn: document.getElementById('deleteInvoiceBtn'),
  processDraftBtn: document.getElementById('processDraftBtn'),
  redraftBtn: document.getElementById('redraftBtn'),
  markPaidBtn: document.getElementById('markPaidBtn'),
  overlay: document.getElementById('overlay'),
  invoiceDrawer: document.getElementById('invoiceDrawer'),
  closeDrawerBtn: document.getElementById('closeDrawerBtn'),
  invoiceForm: document.getElementById('invoiceForm'),
  drawerHeading: document.getElementById('drawerHeading'),
  itemList: document.getElementById('itemList'),
  addItemBtn: document.getElementById('addItemBtn'),
  discardBtn: document.getElementById('discardBtn'),
  saveDraftBtn: document.getElementById('saveDraftBtn'),
  saveSendBtn: document.getElementById('saveSendBtn'),
  archiveEditBtn: document.getElementById('archiveEditBtn'),
  saveChangesBtn: document.getElementById('saveChangesBtn'),
  formError: document.getElementById('formError'),
  deleteModal: document.getElementById('deleteModal'),
  deleteDescription: document.getElementById('deleteDescription'),
  cancelDeleteBtn: document.getElementById('cancelDeleteBtn'),
  confirmDeleteBtn: document.getElementById('confirmDeleteBtn'),
  liveRegion: document.getElementById('liveRegion'),
  fields: {
    senderStreet: document.getElementById('senderStreet'),
    senderCity: document.getElementById('senderCity'),
    senderPostCode: document.getElementById('senderPostCode'),
    senderCountry: document.getElementById('senderCountry'),
    clientName: document.getElementById('clientName'),
    clientEmail: document.getElementById('clientEmail'),
    clientStreet: document.getElementById('clientStreet'),
    clientCity: document.getElementById('clientCity'),
    clientPostCode: document.getElementById('clientPostCode'),
    clientCountry: document.getElementById('clientCountry'),
    createdAt: document.getElementById('createdAt'),
    paymentTerms: document.getElementById('paymentTerms'),
    description: document.getElementById('description'),
  },
};

if (!redirectUnknownPathTo404()) {
  init();
}

function getAppBasePath() {
  const script = document.querySelector("script[src$='app.js']");
  if (!script) {
    return '';
  }

  const scriptUrl = new URL(script.getAttribute('src'), window.location.href);
  const pathname = scriptUrl.pathname;
  const basePath = pathname.endsWith('/app.js') ? pathname.slice(0, -'/app.js'.length) : '';
  return basePath === '/' ? '' : basePath;
}

function redirectUnknownPathTo404() {
  const pathname = window.location.pathname;
  const relativePath =
    APP_BASE_PATH && pathname.startsWith(APP_BASE_PATH)
      ? pathname.slice(APP_BASE_PATH.length) || '/'
      : pathname;

  const known = new Set(['/', '/index.html', '/404.html']);
  if (known.has(relativePath)) {
    return false;
  }

  const target = `${APP_BASE_PATH}/404.html`;
  window.location.replace(target || '/404.html');
  return true;
}

async function init() {
  applyTheme(loadTheme());
  loadFilters();
  syncFilterInputsFromState();
  bindEvents();
  await loadInvoices();
  renderList();
}

function bindEvents() {
  elements.themeToggle.addEventListener('click', toggleTheme);

  elements.filterToggle.addEventListener('click', () => {
    const next = elements.filterMenu.hidden;
    elements.filterMenu.hidden = !next;
    elements.filterToggle.setAttribute('aria-expanded', String(next));
  });

  elements.filterInputs.forEach((checkbox) => {
    checkbox.addEventListener('change', handleFilterChange);
  });

  elements.activeFilterTags.addEventListener('click', (event) => {
    const tagButton = event.target.closest('button[data-filter-tag]');
    if (!tagButton) {
      return;
    }

    const status = tagButton.dataset.filterTag;
    state.filters.delete(status);

    const checkbox = elements.filterInputs.find((input) => input.value === status);
    if (checkbox) {
      checkbox.checked = false;
    }

    saveFilters();
    renderList();
  });

  elements.newInvoiceBtn.addEventListener('click', () => openDrawer('create'));
  elements.backToList.addEventListener('click', showListView);
  elements.editInvoiceBtn.addEventListener('click', () => {
    if (state.selectedInvoiceId) {
      openDrawer('edit', state.selectedInvoiceId);
    }
  });

  elements.deleteInvoiceBtn.addEventListener('click', () => {
    if (state.selectedInvoiceId) {
      openDeleteModal();
    }
  });

  elements.processDraftBtn.addEventListener('click', processSelectedDraft);
  elements.redraftBtn.addEventListener('click', redraftSelectedInvoice);
  elements.archiveEditBtn.addEventListener('click', archiveEditingInvoice);
  elements.markPaidBtn.addEventListener('click', markSelectedAsPaid);

  elements.invoiceList.addEventListener('click', (event) => {
    const rowButton = event.target.closest('button[data-invoice-id]');
    if (!rowButton) {
      return;
    }

    openDetail(rowButton.dataset.invoiceId);
  });

  elements.closeDrawerBtn.addEventListener('click', closeDrawer);
  elements.discardBtn.addEventListener('click', closeDrawer);
  elements.addItemBtn.addEventListener('click', () => {
    appendItemRow();
    updateItemTotals();
  });

  elements.itemList.addEventListener('click', (event) => {
    const deleteButton = event.target.closest('button[data-delete-item]');
    if (!deleteButton) {
      return;
    }

    const row = deleteButton.closest('.item-row');
    row?.remove();
    if (!elements.itemList.children.length) {
      appendItemRow();
    }
    updateItemTotals();
  });

  elements.itemList.addEventListener('input', (event) => {
    if (event.target.matches("input[name='itemQty'], input[name='itemPrice']")) {
      updateItemTotals();
    }
  });

  elements.saveDraftBtn.addEventListener('click', () => {
    submitForm('draft', false);
  });

  elements.invoiceForm.addEventListener('submit', (event) => {
    event.preventDefault();

    if (state.formMode === 'edit') {
      const current = getInvoiceById(state.editingInvoiceId);
      submitForm(current?.status || 'pending', true);
      return;
    }

    submitForm('pending', true);
  });

  elements.overlay.addEventListener('click', () => {
    if (!elements.deleteModal.hidden) {
      closeDeleteModal();
      return;
    }

    if (!elements.invoiceDrawer.hidden) {
      closeDrawer();
    }
  });

  elements.cancelDeleteBtn.addEventListener('click', closeDeleteModal);
  elements.confirmDeleteBtn.addEventListener('click', deleteSelectedInvoice);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!elements.filterMenu.hidden) {
        elements.filterMenu.hidden = true;
        elements.filterToggle.setAttribute('aria-expanded', 'false');
        elements.filterToggle.focus();
        return;
      }

      if (!elements.deleteModal.hidden) {
        closeDeleteModal();
        return;
      }

      if (!elements.invoiceDrawer.hidden) {
        closeDrawer();
      }
    }
  });

  document.addEventListener('click', (event) => {
    if (elements.filterMenu.hidden) {
      return;
    }

    const clickedInside =
      elements.filterMenu.contains(event.target) || elements.filterToggle.contains(event.target);
    if (!clickedInside) {
      elements.filterMenu.hidden = true;
      elements.filterToggle.setAttribute('aria-expanded', 'false');
    }
  });
}

function loadTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === 'dark' || savedTheme === 'light') {
    return savedTheme;
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function loadFilters() {
  const cached = localStorage.getItem(FILTERS_KEY);
  if (!cached) {
    return;
  }

  try {
    const parsed = JSON.parse(cached);
    const allowed = new Set(elements.filterInputs.map((input) => input.value));

    state.filters.clear();
    parsed
      .filter((value) => typeof value === 'string' && allowed.has(value))
      .forEach((value) => state.filters.add(value));
  } catch {
    localStorage.removeItem(FILTERS_KEY);
  }
}

function saveFilters() {
  localStorage.setItem(FILTERS_KEY, JSON.stringify(Array.from(state.filters)));
}

function syncFilterInputsFromState() {
  elements.filterInputs.forEach((input) => {
    input.checked = state.filters.has(input.value);
  });
}

function applyTheme(theme) {
  const isDark = theme === 'dark';
  elements.body.classList.toggle('theme-dark', isDark);
  elements.themeIcon.src = isDark ? 'assets/icon-sun.svg' : 'assets/icon-moon.svg';
  elements.themeToggle.setAttribute(
    'aria-label',
    isDark ? 'Switch to light mode' : 'Switch to dark mode',
  );
  elements.themeToggle.setAttribute('aria-pressed', String(isDark));
}

function toggleTheme() {
  const nextTheme = elements.body.classList.contains('theme-dark') ? 'light' : 'dark';
  localStorage.setItem(THEME_KEY, nextTheme);
  applyTheme(nextTheme);
}

async function loadInvoices() {
  const cached = localStorage.getItem(STORAGE_KEY);
  if (cached) {
    try {
      const parsed = JSON.parse(cached);
      state.invoices = parsed.map(normalizeInvoice);
      return;
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  const response = await fetch('data.json');
  const json = await response.json();
  state.invoices = json.map(normalizeInvoice);
  saveInvoices();
}

function normalizeInvoice(invoice) {
  const normalizedItems = (invoice.items || []).map((item) => {
    const quantity = Number(item.quantity) || 0;
    const price = Number(item.price) || 0;
    return {
      name: String(item.name || 'Untitled Item'),
      quantity,
      price,
      total: roundPrice(quantity * price),
    };
  });

  const createdAt = toISODate(invoice.createdAt) || todayISO();
  const paymentTerms = Number(invoice.paymentTerms) || 30;

  return {
    id: String(invoice.id || generateInvoiceId()),
    createdAt,
    paymentDue: toISODate(invoice.paymentDue) || addDays(createdAt, paymentTerms),
    description: String(invoice.description || 'No description'),
    paymentTerms,
    clientName: String(invoice.clientName || 'Unnamed client'),
    clientEmail: String(invoice.clientEmail || ''),
    status: normalizeStatus(invoice.status),
    senderAddress: normalizeAddress(invoice.senderAddress),
    clientAddress: normalizeAddress(invoice.clientAddress),
    items: normalizedItems,
    total: roundPrice(normalizedItems.reduce((sum, item) => sum + item.total, 0)),
  };
}

function normalizeStatus(status) {
  const valid = ['draft', 'pending', 'paid', 'archived'];
  return valid.includes(status) ? status : 'draft';
}

function normalizeAddress(address) {
  return {
    street: String(address?.street || ''),
    city: String(address?.city || ''),
    postCode: String(address?.postCode || ''),
    country: String(address?.country || ''),
  };
}

function saveInvoices() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.invoices));
}

function renderList() {
  const invoices = getFilteredInvoices();
  const activeInvoices = state.invoices.filter((invoice) => invoice.status !== 'archived');
  elements.invoiceList.innerHTML = '';

  invoices.forEach((invoice) => {
    const listItem = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'invoice-row';
    button.dataset.invoiceId = invoice.id;
    button.setAttribute('aria-label', `Open invoice ${invoice.id} for ${invoice.clientName}`);

    const idCell = document.createElement('p');
    idCell.className = 'invoice-id';
    const idPrefix = document.createElement('span');
    idPrefix.textContent = '#';
    idCell.append(idPrefix, document.createTextNode(invoice.id));

    const dueCell = document.createElement('p');
    dueCell.className = 'muted invoice-due';
    dueCell.textContent = `Due ${formatDate(invoice.paymentDue)}`;

    const clientCell = document.createElement('p');
    clientCell.className = 'muted invoice-client';
    clientCell.textContent = invoice.clientName;

    const totalCell = document.createElement('p');
    totalCell.className = 'invoice-total';
    totalCell.textContent = formatCurrency(invoice.total);

    const statusCell = document.createElement('span');
    statusCell.className = `status-badge status-${invoice.status}`;
    statusCell.textContent = capitalize(invoice.status);

    const arrow = document.createElement('img');
    arrow.className = 'row-arrow';
    arrow.src = 'assets/icon-arrow-right.svg';
    arrow.alt = '';
    arrow.setAttribute('aria-hidden', 'true');

    button.append(idCell, dueCell, clientCell, totalCell, statusCell, arrow);
    listItem.append(button);
    elements.invoiceList.append(listItem);
  });

  const count = invoices.length;
  const noun = count === 1 ? 'invoice' : 'invoices';
  const isSingle = count === 1;
  const qualifier = state.filters.size ? 'filtered' : 'active';
  elements.invoiceCount.textContent = `There ${isSingle ? 'is' : 'are'} ${count} ${qualifier} ${noun}`;

  renderActiveFilterTags();
  updateEmptyState(count, activeInvoices.length);
}

function handleFilterChange() {
  state.filters.clear();

  elements.filterInputs.forEach((input) => {
    if (input.checked) {
      state.filters.add(input.value);
    }
  });

  saveFilters();
  renderList();
}

function getFilteredInvoices() {
  const data = state.invoices.slice();
  if (!state.filters.size) {
    return data.filter((invoice) => invoice.status !== 'archived');
  }

  return data.filter((invoice) => state.filters.has(invoice.status));
}

function renderActiveFilterTags() {
  elements.activeFilterTags.innerHTML = '';

  if (!state.filters.size) {
    elements.activeFilters.hidden = true;
    return;
  }

  const order = ['draft', 'pending', 'paid', 'archived'];
  const sortedFilters = Array.from(state.filters).sort(
    (a, b) => order.indexOf(a) - order.indexOf(b),
  );

  sortedFilters.forEach((status) => {
    const listItem = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `filter-tag status-badge status-${status}`;
    button.dataset.filterTag = status;
    button.setAttribute('aria-label', `Remove ${status} filter`);
    button.textContent = capitalize(status);
    listItem.append(button);
    elements.activeFilterTags.append(listItem);
  });

  elements.activeFilters.hidden = false;
}

function updateEmptyState(filteredCount, activeCount) {
  const hasInvoices = state.invoices.length > 0;
  const hasActiveFilters = state.filters.size > 0;

  if (filteredCount > 0) {
    elements.emptyState.hidden = true;
    return;
  }

  elements.emptyState.hidden = false;

  if (hasActiveFilters) {
    elements.emptyStateTitle.textContent = 'No invoices match these filters';
    elements.emptyStateDescription.textContent =
      'Try removing one or more filters to see matching invoices.';
    return;
  }

  if (!hasInvoices) {
    elements.emptyStateTitle.textContent = 'There is nothing here';
    elements.emptyStateDescription.innerHTML =
      'Create an invoice by clicking the <strong>New Invoice</strong> button and get started.';
    return;
  }

  if (activeCount === 0) {
    elements.emptyStateTitle.textContent = 'All invoices are archived';
    elements.emptyStateDescription.textContent =
      'Archived invoices are hidden by default. Use the filter menu and select Archived to view them.';
    return;
  }

  elements.emptyStateTitle.textContent = 'There is nothing here';
  elements.emptyStateDescription.textContent = 'No invoices are available to display.';
}

function openDetail(id) {
  const invoice = getInvoiceById(id);
  if (!invoice) {
    return;
  }

  state.selectedInvoiceId = id;
  elements.listView.hidden = true;
  elements.detailView.hidden = false;

  elements.detailStatus.className = `status-badge status-${invoice.status}`;
  elements.detailStatus.textContent = capitalize(invoice.status);
  elements.detailId.textContent = `#${invoice.id}`;
  elements.detailDescription.textContent = invoice.description;
  elements.detailSenderAddress.innerHTML = addressToHTML(invoice.senderAddress);
  elements.detailCreatedAt.textContent = formatDate(invoice.createdAt);
  elements.detailPaymentDue.textContent = formatDate(invoice.paymentDue);
  elements.detailClientName.textContent = invoice.clientName;
  elements.detailClientAddress.innerHTML = addressToHTML(invoice.clientAddress);
  elements.detailClientEmail.textContent = invoice.clientEmail || 'No email provided';
  elements.detailTotal.textContent = formatCurrency(invoice.total);

  const isDraft = invoice.status === 'draft';
  const isPending = invoice.status === 'pending';
  const canRedraft = invoice.status === 'pending' || invoice.status === 'archived';

  elements.processDraftBtn.hidden = !isDraft;
  elements.processDraftBtn.disabled = !isDraft;
  elements.processDraftBtn.setAttribute('aria-disabled', String(!isDraft));

  elements.redraftBtn.hidden = !canRedraft;
  elements.redraftBtn.disabled = !canRedraft;
  elements.redraftBtn.setAttribute('aria-disabled', String(!canRedraft));

  elements.markPaidBtn.hidden = !isPending;
  elements.markPaidBtn.disabled = !isPending;
  elements.markPaidBtn.setAttribute('aria-disabled', String(!isPending));

  elements.detailItems.innerHTML = '';
  invoice.items.forEach((item) => {
    const row = document.createElement('tr');

    const name = document.createElement('td');
    name.textContent = item.name;

    const qty = document.createElement('td');
    qty.textContent = String(item.quantity);

    const price = document.createElement('td');
    price.textContent = formatCurrency(item.price);

    const total = document.createElement('td');
    total.textContent = formatCurrency(item.total);

    row.append(name, qty, price, total);
    elements.detailItems.append(row);
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showListView() {
  state.selectedInvoiceId = null;
  elements.detailView.hidden = true;
  elements.listView.hidden = false;
}

function openDrawer(mode, invoiceId = null) {
  state.formMode = mode;
  state.editingInvoiceId = invoiceId;
  state.lastFocusedElement = document.activeElement;

  resetFormError();
  setDrawerMode(mode, invoiceId);

  elements.invoiceDrawer.hidden = false;
  elements.overlay.hidden = false;
  elements.body.classList.add('no-scroll');
  elements.newInvoiceBtn.setAttribute('aria-expanded', 'true');

  startFocusTrap(elements.invoiceDrawer);
  elements.fields.clientName.focus();
}

function setDrawerMode(mode, invoiceId) {
  const isEdit = mode === 'edit';
  const invoice = isEdit ? getInvoiceById(invoiceId) : null;
  elements.saveDraftBtn.hidden = isEdit;
  elements.saveSendBtn.hidden = isEdit;
  const canArchiveInEdit = Boolean(isEdit && invoice && invoice.status !== 'archived');
  elements.archiveEditBtn.hidden = !canArchiveInEdit;
  elements.archiveEditBtn.disabled = !canArchiveInEdit;
  elements.archiveEditBtn.setAttribute('aria-disabled', String(!canArchiveInEdit));
  elements.saveChangesBtn.hidden = !isEdit;
  elements.drawerHeading.textContent = isEdit ? `Edit #${invoiceId}` : 'New Invoice';

  if (isEdit) {
    fillForm(invoice);
    return;
  }

  resetForm();
}

function closeDrawer() {
  if (elements.invoiceDrawer.hidden) {
    return;
  }

  elements.invoiceDrawer.hidden = true;
  if (elements.deleteModal.hidden) {
    elements.overlay.hidden = true;
    elements.body.classList.remove('no-scroll');
  }

  elements.newInvoiceBtn.setAttribute('aria-expanded', 'false');
  stopFocusTrap();
  state.lastFocusedElement?.focus?.();
}

function resetForm() {
  elements.invoiceForm.reset();
  elements.fields.createdAt.value = todayISO();
  elements.fields.paymentTerms.value = '30';
  elements.itemList.innerHTML = '';
  appendItemRow();
  updateItemTotals();
}

function fillForm(invoice) {
  if (!invoice) {
    resetForm();
    return;
  }

  elements.fields.senderStreet.value = invoice.senderAddress.street;
  elements.fields.senderCity.value = invoice.senderAddress.city;
  elements.fields.senderPostCode.value = invoice.senderAddress.postCode;
  elements.fields.senderCountry.value = invoice.senderAddress.country;
  elements.fields.clientName.value = invoice.clientName;
  elements.fields.clientEmail.value = invoice.clientEmail;
  elements.fields.clientStreet.value = invoice.clientAddress.street;
  elements.fields.clientCity.value = invoice.clientAddress.city;
  elements.fields.clientPostCode.value = invoice.clientAddress.postCode;
  elements.fields.clientCountry.value = invoice.clientAddress.country;
  elements.fields.createdAt.value = invoice.createdAt;
  elements.fields.paymentTerms.value = String(invoice.paymentTerms);
  elements.fields.description.value = invoice.description;

  elements.itemList.innerHTML = '';
  if (!invoice.items.length) {
    appendItemRow();
  } else {
    invoice.items.forEach((item) => appendItemRow(item));
  }

  updateItemTotals();
}

function appendItemRow(item = null) {
  const rowIndex = itemIdCounter++;

  const row = document.createElement('div');
  row.className = 'item-row';

  const nameWrap = document.createElement('div');
  const nameLabel = document.createElement('label');
  const nameId = `item-name-${rowIndex}`;
  nameLabel.setAttribute('for', nameId);
  nameLabel.textContent = 'Item Name';
  const nameInput = document.createElement('input');
  nameInput.id = nameId;
  nameInput.name = 'itemName';
  nameInput.value = item?.name || '';
  nameWrap.append(nameLabel, nameInput);

  const qtyWrap = document.createElement('div');
  const qtyLabel = document.createElement('label');
  const qtyId = `item-qty-${rowIndex}`;
  qtyLabel.setAttribute('for', qtyId);
  qtyLabel.textContent = 'Qty.';
  const qtyInput = document.createElement('input');
  qtyInput.id = qtyId;
  qtyInput.name = 'itemQty';
  qtyInput.type = 'number';
  qtyInput.min = '1';
  qtyInput.step = '1';
  qtyInput.value = item ? String(item.quantity ?? 1) : '';
  qtyWrap.append(qtyLabel, qtyInput);

  const priceWrap = document.createElement('div');
  const priceLabel = document.createElement('label');
  const priceId = `item-price-${rowIndex}`;
  priceLabel.setAttribute('for', priceId);
  priceLabel.textContent = 'Price';
  const priceInput = document.createElement('input');
  priceInput.id = priceId;
  priceInput.name = 'itemPrice';
  priceInput.type = 'number';
  priceInput.min = '0';
  priceInput.step = '0.01';
  priceInput.value = item ? String(item.price ?? 0) : '';
  priceWrap.append(priceLabel, priceInput);

  const totalWrap = document.createElement('div');
  const totalLabel = document.createElement('label');
  totalLabel.textContent = 'Total';
  const totalText = document.createElement('p');
  totalText.className = 'line-total';
  totalText.textContent = formatCurrency(item?.total || 0);
  totalWrap.append(totalLabel, totalText);

  const deleteWrap = document.createElement('div');
  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'icon-delete';
  deleteBtn.dataset.deleteItem = 'true';
  deleteBtn.setAttribute('aria-label', 'Remove item');
  const deleteIcon = document.createElement('img');
  deleteIcon.src = 'assets/icon-delete.svg';
  deleteIcon.alt = '';
  deleteIcon.setAttribute('aria-hidden', 'true');
  deleteBtn.append(deleteIcon);
  deleteWrap.append(deleteBtn);

  row.append(nameWrap, qtyWrap, priceWrap, totalWrap, deleteWrap);
  elements.itemList.append(row);
}

function updateItemTotals() {
  const rows = Array.from(elements.itemList.querySelectorAll('.item-row'));
  rows.forEach((row) => {
    const qty = Number(row.querySelector("input[name='itemQty']")?.value || 0);
    const price = Number(row.querySelector("input[name='itemPrice']")?.value || 0);
    const total = roundPrice(qty * price);
    const totalNode = row.querySelector('.line-total');
    if (totalNode) {
      totalNode.textContent = formatCurrency(total);
    }
  });
}

function submitForm(status, strictValidation) {
  resetFormError();

  if (strictValidation && !elements.invoiceForm.reportValidity()) {
    showFormError('Please complete required fields before saving.');
    return;
  }

  const collected = collectItems(strictValidation);
  if (!collected.valid) {
    showFormError(collected.message);
    return;
  }

  const invoice = buildInvoicePayload(status, collected.items);
  if (!invoice) {
    showFormError('Could not build invoice data.');
    return;
  }

  if (state.formMode === 'edit') {
    const index = state.invoices.findIndex((item) => item.id === state.editingInvoiceId);
    if (index >= 0) {
      state.invoices[index] = invoice;
      announce(`Invoice ${invoice.id} updated.`);
    }
  } else {
    state.invoices.unshift(invoice);
    announce(`Invoice ${invoice.id} created.`);
  }

  saveInvoices();
  renderList();
  closeDrawer();

  if (state.formMode === 'edit') {
    openDetail(invoice.id);
  }
}

function collectItems(strictValidation) {
  const rows = Array.from(elements.itemList.querySelectorAll('.item-row'));
  const items = [];

  for (const row of rows) {
    const name = row.querySelector("input[name='itemName']")?.value.trim() || '';
    const qtyRaw = row.querySelector("input[name='itemQty']")?.value || '';
    const priceRaw = row.querySelector("input[name='itemPrice']")?.value || '';

    const isFullyEmpty = !name && qtyRaw === '' && priceRaw === '';
    if (isFullyEmpty) {
      continue;
    }

    const quantity = Number(qtyRaw);
    const price = Number(priceRaw);

    if (strictValidation) {
      const hasBadValues =
        !name ||
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        !Number.isFinite(price) ||
        price < 0;
      if (hasBadValues) {
        return {
          valid: false,
          message: 'Each item needs a name, quantity above 0, and a valid price.',
          items: [],
        };
      }
    }

    const normalizedQuantity = Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
    const normalizedPrice = Number.isFinite(price) && price >= 0 ? price : 0;

    items.push({
      name: name || 'Untitled Item',
      quantity: normalizedQuantity,
      price: normalizedPrice,
      total: roundPrice(normalizedQuantity * normalizedPrice),
    });
  }

  if (strictValidation && !items.length) {
    return {
      valid: false,
      message: 'Add at least one valid item before saving.',
      items: [],
    };
  }

  return { valid: true, message: '', items };
}

function buildInvoicePayload(status, items) {
  const createdAt = toISODate(elements.fields.createdAt.value) || todayISO();
  const paymentTerms = Number(elements.fields.paymentTerms.value) || 30;
  const invoiceId = state.formMode === 'edit' ? state.editingInvoiceId : generateInvoiceId();

  if (!invoiceId) {
    return null;
  }

  return normalizeInvoice({
    id: invoiceId,
    createdAt,
    paymentDue: addDays(createdAt, paymentTerms),
    description: elements.fields.description.value.trim() || 'No description',
    paymentTerms,
    clientName: elements.fields.clientName.value.trim(),
    clientEmail: elements.fields.clientEmail.value.trim(),
    status,
    senderAddress: {
      street: elements.fields.senderStreet.value.trim(),
      city: elements.fields.senderCity.value.trim(),
      postCode: elements.fields.senderPostCode.value.trim(),
      country: elements.fields.senderCountry.value.trim(),
    },
    clientAddress: {
      street: elements.fields.clientStreet.value.trim(),
      city: elements.fields.clientCity.value.trim(),
      postCode: elements.fields.clientPostCode.value.trim(),
      country: elements.fields.clientCountry.value.trim(),
    },
    items,
  });
}

function showFormError(message) {
  elements.formError.textContent = message;
  elements.formError.hidden = false;
}

function resetFormError() {
  elements.formError.hidden = true;
  elements.formError.textContent = '';
}

function openDeleteModal() {
  const invoice = getInvoiceById(state.selectedInvoiceId);
  if (!invoice) {
    return;
  }

  state.lastFocusedElement = document.activeElement;
  elements.deleteDescription.textContent = `Are you sure you want to delete invoice #${invoice.id}? This action cannot be undone.`;
  elements.deleteModal.hidden = false;
  elements.overlay.hidden = false;
  elements.body.classList.add('no-scroll');

  startFocusTrap(elements.deleteModal);
  elements.cancelDeleteBtn.focus();
}

function closeDeleteModal() {
  if (elements.deleteModal.hidden) {
    return;
  }

  elements.deleteModal.hidden = true;
  if (elements.invoiceDrawer.hidden) {
    elements.overlay.hidden = true;
    elements.body.classList.remove('no-scroll');
  }

  stopFocusTrap();
  state.lastFocusedElement?.focus?.();
}

function deleteSelectedInvoice() {
  const id = state.selectedInvoiceId;
  if (!id) {
    return;
  }

  state.invoices = state.invoices.filter((invoice) => invoice.id !== id);
  saveInvoices();
  closeDeleteModal();
  showListView();
  renderList();
  announce(`Invoice ${id} deleted.`);
}

function markSelectedAsPaid() {
  const invoice = getInvoiceById(state.selectedInvoiceId);
  if (!invoice || invoice.status !== 'pending') {
    return;
  }

  invoice.status = 'paid';
  saveInvoices();
  renderList();
  openDetail(invoice.id);
  announce(`Invoice ${invoice.id} marked as paid.`);
}

function processSelectedDraft() {
  const invoice = getInvoiceById(state.selectedInvoiceId);
  if (!invoice || invoice.status !== 'draft') {
    return;
  }

  invoice.status = 'pending';
  saveInvoices();
  renderList();
  openDetail(invoice.id);
  announce(`Draft ${invoice.id} processed and moved to pending.`);
}

function redraftSelectedInvoice() {
  const invoice = getInvoiceById(state.selectedInvoiceId);
  if (!invoice || invoice.status === 'draft') {
    return;
  }

  invoice.status = 'draft';
  saveInvoices();
  renderList();
  openDetail(invoice.id);
  announce(`Invoice ${invoice.id} moved back to draft.`);
}

function archiveEditingInvoice() {
  const invoice = getInvoiceById(state.editingInvoiceId);
  if (!invoice || invoice.status === 'archived') {
    return;
  }

  invoice.status = 'archived';
  saveInvoices();
  renderList();
  closeDrawer();
  openDetail(invoice.id);
  announce(`Invoice ${invoice.id} archived.`);
}

function getInvoiceById(id) {
  return state.invoices.find((invoice) => invoice.id === id);
}

function announce(message) {
  elements.liveRegion.textContent = '';
  window.requestAnimationFrame(() => {
    elements.liveRegion.textContent = message;
  });
}

function startFocusTrap(container) {
  stopFocusTrap();

  const onKeyDown = (event) => {
    if (event.key !== 'Tab') {
      return;
    }

    const focusables = getFocusableElements(container);
    if (!focusables.length) {
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
      return;
    }

    if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  document.addEventListener('keydown', onKeyDown, true);
  state.trapCleanup = () => {
    document.removeEventListener('keydown', onKeyDown, true);
  };
}

function stopFocusTrap() {
  if (state.trapCleanup) {
    state.trapCleanup();
    state.trapCleanup = null;
  }
}

function getFocusableElements(container) {
  const selectors = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    "[tabindex]:not([tabindex='-1'])",
  ].join(',');

  return Array.from(container.querySelectorAll(selectors)).filter((node) => {
    return !node.hasAttribute('hidden') && node.offsetParent !== null;
  });
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) {
    return 'N/A';
  }

  const isoDate = toISODate(value);
  if (!isoDate) {
    return value;
  }

  const parts = parseDateParts(isoDate);
  if (!parts) {
    return value;
  }

  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12));

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function addDays(isoDate, dayCount) {
  const parts = parseDateParts(isoDate);
  if (!parts) {
    return todayISO();
  }

  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12));
  date.setUTCDate(date.getUTCDate() + Number(dayCount));

  return formatDateParts(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

function toISODate(rawDate) {
  if (!rawDate) {
    return '';
  }

  const parts = parseDateParts(rawDate);
  if (parts) {
    return formatDateParts(parts.year, parts.month, parts.day);
  }

  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }

  return formatDateParts(parsed.getFullYear(), parsed.getMonth() + 1, parsed.getDate());
}

function todayISO() {
  const now = new Date();
  return formatDateParts(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

function parseDateParts(rawDate) {
  const text = String(rawDate).trim();
  const match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|T|\s)/);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (!isValidDateParts(year, month, day)) {
    return null;
  }

  return { year, month, day };
}

function isValidDateParts(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

function formatDateParts(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function generateInvoiceId() {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let candidate = '';

  do {
    candidate =
      letters[Math.floor(Math.random() * letters.length)] +
      letters[Math.floor(Math.random() * letters.length)] +
      String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  } while (state.invoices.some((invoice) => invoice.id === candidate));

  return candidate;
}

function addressToHTML(address) {
  const parts = [address.street, address.city, address.postCode, address.country]
    .filter(Boolean)
    .map(escapeHtml);

  return parts.length ? parts.join('<br>') : 'Not provided';
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function roundPrice(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function capitalize(value) {
  if (!value) {
    return '';
  }

  return value[0].toUpperCase() + value.slice(1);
}
