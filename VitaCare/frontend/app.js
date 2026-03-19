/* ═══════════════════════════════════════════════════════════════════════
   VitaCare — Frontend Application Logic
   ═══════════════════════════════════════════════════════════════════════ */

// ── API Base URLs (changed at runtime via Nginx reverse-proxy / env) ──
const API = {
  users:        '/api/users',
  pharmacy:     '/api/pharmacy',
  appointments: '/api/appointments',
  records:      '/api/records',
};

// ── Helpers ──────────────────────────────────────────────────────────
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

async function apiCall(url, options = {}) {
  try {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  } catch (err) {
    showToast(err.message, 'error');
    throw err;
  }
}

// ── Navigation ───────────────────────────────────────────────────────
const navItems = document.querySelectorAll('.nav-item');
const tabs     = document.querySelectorAll('.tab-content');
const title    = document.getElementById('page-title');

const tabTitles = {
  dashboard:    'Dashboard',
  users:        'User Management',
  pharmacy:     'Pharmacy Inventory',
  appointments: 'Appointments',
  records:      'Health Records',
};

function switchTab(tabName) {
  navItems.forEach(n => n.classList.toggle('active', n.dataset.tab === tabName));
  tabs.forEach(t => t.classList.toggle('active', t.id === `tab-${tabName}`));
  title.textContent = tabTitles[tabName] || 'Dashboard';

  // Load data for the tab
  if (tabName === 'dashboard')    loadDashboard();
  if (tabName === 'users')        loadUsers();
  if (tabName === 'pharmacy')     loadPharmacy();
  if (tabName === 'appointments') loadAppointments();
  if (tabName === 'records')      loadRecords();
}

navItems.forEach(item => {
  item.addEventListener('click', () => switchTab(item.dataset.tab));
});

// ── Sidebar toggle (mobile) ─────────────────────────────────────────
const hamburger = document.getElementById('hamburger');
const sidebar   = document.getElementById('sidebar');
hamburger.addEventListener('click', () => sidebar.classList.toggle('open'));

// ── Toggle Form Helpers ──────────────────────────────────────────────
function setupFormToggle(btnOpen, btnClose, card) {
  document.getElementById(btnOpen).addEventListener('click',  () => {
    document.getElementById(card).style.display = 'block';
  });
  document.getElementById(btnClose).addEventListener('click', () => {
    document.getElementById(card).style.display = 'none';
  });
}

setupFormToggle('btn-add-user',        'btn-close-user-form',        'user-form-card');
setupFormToggle('btn-add-medicine',    'btn-close-medicine-form',    'medicine-form-card');
setupFormToggle('btn-add-appointment', 'btn-close-appointment-form', 'appointment-form-card');
setupFormToggle('btn-add-record',      'btn-close-record-form',      'record-form-card');

// ═══════════════════════════════════════════════════════════════════════
// DASHBOARD
// ═══════════════════════════════════════════════════════════════════════
async function loadDashboard() {
  // Stats
  try {
    const users = await apiCall(API.users);
    document.getElementById('total-users').textContent = Array.isArray(users) ? users.length : 0;
  } catch { document.getElementById('total-users').textContent = '–'; }

  try {
    const meds = await apiCall(API.pharmacy);
    document.getElementById('total-medicines').textContent = Array.isArray(meds) ? meds.length : 0;
  } catch { document.getElementById('total-medicines').textContent = '–'; }

  try {
    const appts = await apiCall(API.appointments);
    document.getElementById('total-appointments').textContent = Array.isArray(appts) ? appts.length : 0;
  } catch { document.getElementById('total-appointments').textContent = '–'; }

  try {
    const recs = await apiCall(API.records);
    document.getElementById('total-records').textContent = Array.isArray(recs) ? recs.length : 0;
  } catch { document.getElementById('total-records').textContent = '–'; }

  // Health checks
  checkHealth();
}

async function checkHealth() {
  const checks = [
    { id: 'health-user',        url: `${API.users}/health` },
    { id: 'health-pharmacy',    url: `${API.pharmacy}/health` },
    { id: 'health-appointment', url: `${API.appointments}/health` },
    { id: 'health-record',      url: `${API.records}/health` },
  ];

  for (const c of checks) {
    const el = document.getElementById(c.id);
    try {
      await fetch(c.url);
      el.textContent = 'Online';
      el.className = 'health-status online';
    } catch {
      el.textContent = 'Offline';
      el.className = 'health-status offline';
    }
  }
}

document.getElementById('btn-check-health').addEventListener('click', checkHealth);

// ═══════════════════════════════════════════════════════════════════════
// USERS
// ═══════════════════════════════════════════════════════════════════════
async function loadUsers() {
  try {
    const users = await apiCall(API.users);
    const tbody = document.getElementById('users-tbody');
    if (!users.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No users found. Click "Register User" to add one.</td></tr>';
      return;
    }
    tbody.innerHTML = users.map(u => `
      <tr>
        <td><strong>${u.name}</strong></td>
        <td>${u.email}</td>
        <td><span class="badge badge-completed">${u.role}</span></td>
        <td>${new Date(u.createdAt).toLocaleDateString()}</td>
        <td><button class="btn btn-danger" onclick="deleteUser('${u._id}')">Delete</button></td>
      </tr>
    `).join('');
  } catch {
    document.getElementById('users-tbody').innerHTML = '<tr><td colspan="5" class="empty-state">Could not load users. Is the service running?</td></tr>';
  }
}

document.getElementById('user-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiCall(`${API.users}/register`, {
      method: 'POST',
      body: JSON.stringify({
        name:     document.getElementById('user-name').value,
        email:    document.getElementById('user-email').value,
        password: document.getElementById('user-password').value,
        role:     document.getElementById('user-role').value,
        phone:    document.getElementById('user-phone').value,
      }),
    });
    showToast('User registered successfully!');
    document.getElementById('user-form').reset();
    document.getElementById('user-form-card').style.display = 'none';
    loadUsers();
  } catch { /* toast already shown */ }
});

async function deleteUser(id) {
  if (!confirm('Delete this user?')) return;
  try {
    await apiCall(`${API.users}/${id}`, { method: 'DELETE' });
    showToast('User deleted');
    loadUsers();
  } catch {}
}

// ═══════════════════════════════════════════════════════════════════════
// PHARMACY
// ═══════════════════════════════════════════════════════════════════════
async function loadPharmacy() {
  try {
    const meds = await apiCall(API.pharmacy);
    const tbody = document.getElementById('pharmacy-tbody');
    if (!meds.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No medicines found. Click "Add Medicine" to get started.</td></tr>';
      return;
    }
    tbody.innerHTML = meds.map(m => `
      <tr>
        <td><strong>${m.name}</strong></td>
        <td>${m.brand}</td>
        <td style="text-transform:capitalize">${m.category}</td>
        <td>₹${m.price.toFixed(2)}</td>
        <td>${m.stock}</td>
        <td><span class="badge ${m.prescription ? 'badge-rx' : 'badge-otc'}">${m.prescription ? 'Rx' : 'OTC'}</span></td>
        <td><button class="btn btn-danger" onclick="deleteMedicine('${m._id}')">Delete</button></td>
      </tr>
    `).join('');
  } catch {
    document.getElementById('pharmacy-tbody').innerHTML = '<tr><td colspan="7" class="empty-state">Could not load medicines. Is the service running?</td></tr>';
  }
}

document.getElementById('medicine-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiCall(API.pharmacy, {
      method: 'POST',
      body: JSON.stringify({
        name:         document.getElementById('med-name').value,
        brand:        document.getElementById('med-brand').value,
        category:     document.getElementById('med-category').value,
        price:        parseFloat(document.getElementById('med-price').value),
        stock:        parseInt(document.getElementById('med-stock').value),
        prescription: document.getElementById('med-prescription').value === 'true',
        description:  document.getElementById('med-description').value,
      }),
    });
    showToast('Medicine added successfully!');
    document.getElementById('medicine-form').reset();
    document.getElementById('medicine-form-card').style.display = 'none';
    loadPharmacy();
  } catch {}
});

async function deleteMedicine(id) {
  if (!confirm('Delete this medicine?')) return;
  try {
    await apiCall(`${API.pharmacy}/${id}`, { method: 'DELETE' });
    showToast('Medicine deleted');
    loadPharmacy();
  } catch {}
}

// ═══════════════════════════════════════════════════════════════════════
// APPOINTMENTS
// ═══════════════════════════════════════════════════════════════════════
async function loadAppointments() {
  try {
    const appts = await apiCall(API.appointments);
    const tbody = document.getElementById('appointments-tbody');
    if (!appts.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No appointments found. Click "Book Appointment" to create one.</td></tr>';
      return;
    }
    tbody.innerHTML = appts.map(a => `
      <tr>
        <td><strong>${a.patientName}</strong></td>
        <td>${a.doctorName}</td>
        <td style="text-transform:capitalize">${a.department}</td>
        <td>${new Date(a.date).toLocaleDateString()}</td>
        <td>${a.time}</td>
        <td><span class="badge badge-${a.status}">${a.status}</span></td>
        <td>
          ${a.status === 'scheduled' ? `<button class="btn btn-sm btn-outline" onclick="updateAppointmentStatus('${a._id}','completed')">✓ Done</button>` : ''}
          <button class="btn btn-danger" onclick="deleteAppointment('${a._id}')">Delete</button>
        </td>
      </tr>
    `).join('');
  } catch {
    document.getElementById('appointments-tbody').innerHTML = '<tr><td colspan="7" class="empty-state">Could not load appointments. Is the service running?</td></tr>';
  }
}

document.getElementById('appointment-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiCall(API.appointments, {
      method: 'POST',
      body: JSON.stringify({
        patientName:  document.getElementById('appt-patient').value,
        patientEmail: document.getElementById('appt-email').value,
        doctorName:   document.getElementById('appt-doctor').value,
        department:   document.getElementById('appt-department').value,
        date:         document.getElementById('appt-date').value,
        time:         document.getElementById('appt-time').value,
        notes:        document.getElementById('appt-notes').value,
      }),
    });
    showToast('Appointment booked successfully!');
    document.getElementById('appointment-form').reset();
    document.getElementById('appointment-form-card').style.display = 'none';
    loadAppointments();
  } catch {}
});

async function updateAppointmentStatus(id, status) {
  try {
    await apiCall(`${API.appointments}/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    showToast(`Appointment marked as ${status}`);
    loadAppointments();
  } catch {}
}

async function deleteAppointment(id) {
  if (!confirm('Delete this appointment?')) return;
  try {
    await apiCall(`${API.appointments}/${id}`, { method: 'DELETE' });
    showToast('Appointment deleted');
    loadAppointments();
  } catch {}
}

// ═══════════════════════════════════════════════════════════════════════
// HEALTH RECORDS
// ═══════════════════════════════════════════════════════════════════════
async function loadRecords() {
  try {
    const recs = await apiCall(API.records);
    const tbody = document.getElementById('records-tbody');
    if (!recs.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No health records found. Click "New Record" to create one.</td></tr>';
      return;
    }
    tbody.innerHTML = recs.map(r => `
      <tr>
        <td><strong>${r.patientName}</strong></td>
        <td>${r.age}</td>
        <td><span class="badge badge-scheduled">${r.bloodGroup}</span></td>
        <td>${r.diagnosis}</td>
        <td>${r.doctorName}</td>
        <td>${new Date(r.recordDate).toLocaleDateString()}</td>
        <td><button class="btn btn-danger" onclick="deleteRecord('${r._id}')">Delete</button></td>
      </tr>
    `).join('');
  } catch {
    document.getElementById('records-tbody').innerHTML = '<tr><td colspan="7" class="empty-state">Could not load records. Is the service running?</td></tr>';
  }
}

document.getElementById('record-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const medications = document.getElementById('rec-medications').value
      .split(',').map(s => s.trim()).filter(Boolean);

    await apiCall(API.records, {
      method: 'POST',
      body: JSON.stringify({
        patientName:  document.getElementById('rec-patient').value,
        patientEmail: document.getElementById('rec-email').value,
        age:          parseInt(document.getElementById('rec-age').value),
        bloodGroup:   document.getElementById('rec-blood').value,
        diagnosis:    document.getElementById('rec-diagnosis').value,
        doctorName:   document.getElementById('rec-doctor').value,
        treatment:    document.getElementById('rec-treatment').value,
        medications,
        notes:        document.getElementById('rec-notes').value,
      }),
    });
    showToast('Health record created successfully!');
    document.getElementById('record-form').reset();
    document.getElementById('record-form-card').style.display = 'none';
    loadRecords();
  } catch {}
});

async function deleteRecord(id) {
  if (!confirm('Delete this record?')) return;
  try {
    await apiCall(`${API.records}/${id}`, { method: 'DELETE' });
    showToast('Record deleted');
    loadRecords();
  } catch {}
}

// ── Initial Load ─────────────────────────────────────────────────────
loadDashboard();
