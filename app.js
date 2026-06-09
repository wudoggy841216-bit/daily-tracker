const STORAGE_KEY = 'daily-tracker-records';

const dateInput = document.getElementById('date-input');
const btnDone = document.getElementById('btn-done');
const btnNotDone = document.getElementById('btn-not-done');
const countInput = document.getElementById('count-input');
const countGroup = document.getElementById('count-group');
const saveBtn = document.getElementById('save-btn');
const cancelBtn = document.getElementById('cancel-btn');
const formHint = document.getElementById('form-hint');
const recordList = document.getElementById('record-list');
const monthFilter = document.getElementById('month-filter');
const calendarEl = document.getElementById('calendar');
const calTodayBtn = document.getElementById('cal-today');
const calPrev = document.getElementById('cal-prev');
const calNext = document.getElementById('cal-next');

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

let isDone = true;
let editingId = null;
let selectedDate = todayString();
let calendarYear = new Date().getFullYear();
let calendarMonth = new Date().getMonth();

function todayString() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDate(dateStr) {
  const [y, m, d] = dateStr.split('-');
  return `${y}/${m}/${d}`;
}

function dateKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function recordsMap() {
  const map = {};
  loadRecords().forEach((r) => {
    map[r.date] = r;
  });
  return map;
}

function scrollToForm() {
  document.querySelector('.form-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function getRecordByDate(date) {
  return loadRecords().find((r) => r.date === date) || null;
}

function syncCalendarToDate(dateStr) {
  const [y, m] = dateStr.split('-').map(Number);
  calendarYear = y;
  calendarMonth = m - 1;
}

function updateFormUI() {
  const date = dateInput.value;
  const record = getRecordByDate(date);

  if (record) {
    saveBtn.textContent = '更新紀錄';
    const detail = record.done ? `有做 ${record.count} 次` : '沒做';
    formHint.textContent = `正在編輯 ${formatDate(date)}（${detail}）`;
  } else {
    saveBtn.textContent = '儲存紀錄';
    formHint.textContent = `新增 ${formatDate(date)} 的紀錄`;
  }
}

function selectDate(date, options = {}) {
  const { scroll = false } = options;
  selectedDate = date;
  dateInput.value = date;

  const record = getRecordByDate(date);
  if (record) {
    editingId = record.id;
    setStatus(record.done);
    countInput.value = record.done ? record.count : 1;
  } else {
    editingId = null;
    setStatus(true);
    countInput.value = 1;
  }

  updateFormUI();
  renderCalendar();
  renderList();
  if (scroll) scrollToForm();
}

function loadRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function persistRecords(records) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    return true;
  } catch {
    alert('無法儲存紀錄，可能是瀏覽器儲存空間已滿或處於隱私模式。');
    return false;
  }
}

function saveRecord(data) {
  const records = loadRecords();
  const index = records.findIndex((r) => r.id === data.id);
  if (index >= 0) {
    records[index] = data;
  } else {
    records.push(data);
  }
  return persistRecords(records);
}

function deleteRecord(id) {
  const records = loadRecords().filter((r) => r.id !== id);
  return persistRecords(records);
}

function setStatus(done) {
  isDone = done;
  btnDone.classList.toggle('active', done);
  btnNotDone.classList.toggle('active', !done);
  countInput.disabled = !done;
  countGroup.style.opacity = done ? '1' : '0.5';
  if (!done) {
    countInput.value = 0;
  } else if (Number(countInput.value) < 1) {
    countInput.value = 1;
  }
}

function resetForm() {
  editingId = null;
  syncCalendarToDate(todayString());
  selectDate(todayString());
}

function renderCalendar() {
  const map = recordsMap();
  const today = todayString();

  calTodayBtn.textContent = `${calendarYear} 年 ${calendarMonth + 1} 月`;
  calendarEl.innerHTML = '';

  WEEKDAYS.forEach((name, i) => {
    const label = document.createElement('div');
    label.className = `cal-weekday${i === 0 ? ' sun' : ''}`;
    label.textContent = name;
    calendarEl.appendChild(label);
  });

  const firstDay = new Date(calendarYear, calendarMonth, 1).getDay();
  const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();

  for (let i = 0; i < firstDay; i++) {
    const empty = document.createElement('div');
    empty.className = 'cal-day empty';
    empty.setAttribute('aria-hidden', 'true');
    calendarEl.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const key = dateKey(calendarYear, calendarMonth, day);
    const record = map[key];
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'cal-day';
    cell.dataset.date = key;

    if (key === today) {
      cell.classList.add('today');
    }

    if (key === selectedDate) {
      cell.classList.add('selected');
    }

    if (record) {
      cell.classList.add(record.done ? 'has-done' : 'has-not-done');
    }

    const num = document.createElement('span');
    num.className = 'cal-day-num';
    num.textContent = day;
    cell.appendChild(num);

    if (record) {
      const info = document.createElement('span');
      info.className = 'cal-day-info';
      info.textContent = record.done ? `${record.count}次` : '沒做';
      cell.appendChild(info);
    }

    cell.addEventListener('click', () => {
      selectDate(key, { scroll: true });
    });

    calendarEl.appendChild(cell);
  }
}

function updateMonthFilter(records) {
  const months = new Set(records.map((r) => r.date.slice(0, 7)));
  const sorted = [...months].sort().reverse();
  const current = monthFilter.value;

  monthFilter.innerHTML = '<option value="">全部</option>';
  sorted.forEach((m) => {
    const [y, mo] = m.split('-');
    const opt = document.createElement('option');
    opt.value = m;
    opt.textContent = `${y} 年 ${parseInt(mo, 10)} 月`;
    monthFilter.appendChild(opt);
  });

  if (current && sorted.includes(current)) {
    monthFilter.value = current;
  }
}

function renderList() {
  let records = loadRecords().sort((a, b) => b.date.localeCompare(a.date));
  updateMonthFilter(records);

  const filterMonth = monthFilter.value;
  if (filterMonth) {
    records = records.filter((r) => r.date.startsWith(filterMonth));
  }

  if (records.length === 0) {
    recordList.innerHTML = '<p class="empty-msg">尚無紀錄，請在上方新增。</p>';
    return;
  }

  recordList.innerHTML = '';
  records.forEach((record) => {
    const item = document.createElement('div');
    item.className = 'record-item';
    if (record.date === selectedDate) {
      item.classList.add('selected');
    }
    item.dataset.id = record.id;

    const dateEl = document.createElement('span');
    dateEl.className = 'record-date';
    dateEl.textContent = formatDate(record.date);

    const statusEl = document.createElement('span');
    statusEl.className = `record-status ${record.done ? 'done' : 'not-done'}`;
    statusEl.textContent = record.done ? '有做' : '沒做';

    const countEl = document.createElement('span');
    countEl.className = 'record-count';
    countEl.textContent = record.done ? `${record.count} 次` : '—';

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn-delete';
    deleteBtn.type = 'button';
    deleteBtn.textContent = '刪除';
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (confirm('確定要刪除這筆紀錄嗎？')) {
        deleteRecord(record.id);
        if (editingId === record.id) {
          editingId = null;
        }
        if (selectedDate === record.date) {
          selectDate(record.date);
        } else {
          renderList();
          renderCalendar();
          updateFormUI();
        }
      }
    });

    item.addEventListener('click', () => {
      syncCalendarToDate(record.date);
      selectDate(record.date, { scroll: true });
    });

    item.append(dateEl, statusEl, countEl, deleteBtn);
    recordList.appendChild(item);
  });
}

function bindForm() {
  btnDone.addEventListener('click', () => setStatus(true));
  btnNotDone.addEventListener('click', () => setStatus(false));

  dateInput.addEventListener('change', () => {
    if (dateInput.value) {
      syncCalendarToDate(dateInput.value);
      selectDate(dateInput.value);
    }
  });

  saveBtn.addEventListener('click', () => {
    const date = dateInput.value;
    if (!date) {
      alert('請選擇日期。');
      return;
    }

    const count = isDone ? Math.max(1, parseInt(countInput.value, 10) || 1) : 0;

    if (editingId && editingId !== date) {
      deleteRecord(editingId);
    }

    const record = {
      id: date,
      date,
      done: isDone,
      count,
      updatedAt: new Date().toISOString(),
    };

    if (saveRecord(record)) {
      editingId = date;
      syncCalendarToDate(date);
      selectDate(date);
    }
  });

  cancelBtn.addEventListener('click', resetForm);

  monthFilter.addEventListener('change', renderList);

  calPrev.addEventListener('click', () => {
    calendarMonth -= 1;
    if (calendarMonth < 0) {
      calendarMonth = 11;
      calendarYear -= 1;
    }
    renderCalendar();
  });

  calNext.addEventListener('click', () => {
    calendarMonth += 1;
    if (calendarMonth > 11) {
      calendarMonth = 0;
      calendarYear += 1;
    }
    renderCalendar();
  });

  calTodayBtn.addEventListener('click', () => {
    syncCalendarToDate(todayString());
    selectDate(todayString(), { scroll: true });
  });
}

bindForm();
selectDate(todayString());
