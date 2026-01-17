// State
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let wallets = JSON.parse(localStorage.getItem('wallets')) || defaultWallets;
let budgets = JSON.parse(localStorage.getItem('budgets')) || defaultBudgets;
let monthlyIncome = parseFloat(localStorage.getItem('monthlyIncome')) || 0;

// DOM Maps
const views = {
    chat: document.getElementById('view-chat'),
    dashboard: document.getElementById('view-dashboard'),
    history: document.getElementById('view-history'),
    settings: document.getElementById('view-settings')
};

const navBtns = {
    chat: document.getElementById('nav-chat'),
    dashboard: document.getElementById('nav-dashboard'),
    history: document.getElementById('nav-history'),
    settings: document.getElementById('nav-settings')
};

// Globals
let selectedWalletId = wallets[0].id;
let currentDashboardFilter = '7d';

// Chart Colors (Tailwind-ish)
const chartColors = ['#F43F5E', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#64748B'];

// Init
document.addEventListener('DOMContentLoaded', () => {
    updateDashboard();
    renderWalletSelector();
    renderHistory();
    populateCategoryFilter();
    initStats(transactions);
});

// Navigation
Object.keys(navBtns).forEach(key => {
    navBtns[key].addEventListener('click', () => {
        // Active Nav State
        Object.values(navBtns).forEach(btn => btn.classList.remove('active'));
        navBtns[key].classList.add('active');

        // Active View State
        Object.values(views).forEach(v => {
            v.classList.remove('active');
            v.classList.add('hidden');
        });
        views[key].classList.remove('hidden');
        setTimeout(() => views[key].classList.add('active'), 10); // Fade in

        // Refresh Data
        if (key === 'dashboard') updateDashboard();
        if (key === 'history') renderHistory();
        if (key === 'settings') renderSettings();
    });
});

// ================= CHAT ================= //
function renderWalletSelector() {
    const el = document.getElementById('wallet-selector');
    el.innerHTML = '';
    wallets.forEach(w => {
        const btn = document.createElement('button');
        btn.className = `wallet-chip ${w.id === selectedWalletId ? 'active' : ''}`;
        btn.innerText = w.name;
        btn.onclick = () => { selectedWalletId = w.id; renderWalletSelector(); };
        el.appendChild(btn);
    });
}

document.getElementById('chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('message-input');
    const text = input.value.trim();
    if (!text) return;

    addBubble(text, 'user');
    input.value = '';

    const results = parseMessage(text); // Now returns Array
    let successCount = 0;
    let wallet;

    // Determine Wallet once (assume all items go to same wallet for now, or per item logic)
    // Global selected wallet
    wallet = wallets.find(w => w.id === selectedWalletId);

    // Check for wallet override in the FULL text (Global override)
    for (const [key, val] of Object.entries(walletKeywords)) {
        if (text.toLowerCase().includes(key)) {
            const found = wallets.find(w => w.name.toLowerCase() === val.toLowerCase());
            if (found) wallet = found;
            break;
        }
    }

    results.forEach(data => {
        if (data.amount === 0) {
            // Skip or warn? For batch, maybe just warn quietly or skip.
            return;
        }

        // Execute Transaction
        if (data.type === 'expense') wallet.balance -= data.amount;
        else wallet.balance += data.amount;

        data.walletId = wallet.id;
        data.walletName = wallet.name;
        transactions.unshift(data);
        successCount++;
    });

    if (successCount === 0) {
        setTimeout(() => addBubble("⚠️ Gagal membaca nominal transaksi.", 'system'), 400);
        return;
    }

    saveData();

    // Response
    setTimeout(() => {
        if (results.length === 1 && successCount === 1) {
            // Single Item - Detail Receipt
            const receipt = formatReceiptV7(results[0], wallet);
            addBubble(receipt, 'system');
        } else {
            // Batch Receipt
            let totalAmt = results.reduce((a, b) => a + b.amount, 0);
            let msg = `✅ ${successCount} Transaksi Berhasil\n------------------\n`;
            results.forEach(r => {
                if (r.amount > 0) msg += `${r.category}: ${formatK(r.amount)}\n`;
            });
            msg += `\n💳 ${wallet.name} (Total: ${formatK(totalAmt)})`;
            addBubble(msg, 'system');
        }
    }, 500);
});

function addBubble(text, type) {
    const history = document.getElementById('chat-history');
    const row = document.createElement('div');
    row.className = `message ${type}-message`;
    row.innerHTML = `<div class="bubble">${text}</div>`;
    history.appendChild(row);
    history.scrollTop = history.scrollHeight;
}

function formatReceiptV7(t, wallet) {
    let extra = '';
    if (t.type === 'expense' && budgets[t.category]) {
        const spent = getSpentCategoryThisMonth(t.category);
        const rem = budgets[t.category] - spent;
        extra = `\n📊 Sisa ${t.category}: ${formatK(rem)}`;
    }
    return `✅ Transaksi Berhasil
------------------
${t.category} — ${t.type === 'expense' ? '-' : '+'} ${formatK(t.amount)}
"${t.note}"

💳 ${wallet.name}: ${formatK(wallet.balance)}${extra}`;
}

// ================= DASHBOARD ================= //
function updateDashboard() {
    const txs = getFilteredTransactions(transactions, currentDashboardFilter);

    // Totals
    const inc = txs.filter(t => t.type === 'income').reduce((a, b) => a + b.amount, 0);
    const exp = txs.filter(t => t.type === 'expense').reduce((a, b) => a + b.amount, 0);
    document.getElementById('total-income').innerText = formatRp(inc);
    document.getElementById('total-expense').innerText = formatRp(exp);

    // Assets
    const assets = wallets.reduce((a, b) => a + b.balance, 0);
    document.getElementById('total-assets-display').innerText = formatRp(assets);

    // Render Wallets
    const wContainer = document.getElementById('wallets-container');
    wContainer.innerHTML = '';
    wallets.forEach(w => {
        const card = document.createElement('div');
        card.className = 'wallet-card';
        card.innerHTML = `<div class="wc-name">${w.name}</div><div class="wc-bal">${formatRp(w.balance)}</div>`;
        wContainer.appendChild(card);
    });

    // Render Budgets
    const bContainer = document.getElementById('budgets-list');
    bContainer.innerHTML = '';
    Object.entries(budgets).forEach(([cat, limit]) => {
        const spent = getSpentCategoryThisMonth(cat);
        const pct = Math.min((spent / limit) * 100, 100);
        const cls = pct > 90 ? 'danger' : (pct > 75 ? 'warn' : '');

        const el = document.createElement('div');
        el.className = 'budget-row';
        el.innerHTML = `
            <div class="b-top"><span>${cat}</span><span>${formatK(limit - spent)} left</span></div>
            <div class="b-bar"><div class="b-fill ${cls}" style="width:${pct}%"></div></div>
        `;
        bContainer.appendChild(el);
    });

    // Charts
    renderTrendChart(txs);
    renderStats(txs);

    updateDailySafeSpend(); // V8 Logic
}

// Filters Control
document.getElementById('dashboard-filters').onclick = (e) => {
    if (!e.target.classList.contains('filter-pill')) return;

    document.querySelectorAll('.filter-pill').forEach(b => b.classList.remove('active'));
    e.target.classList.add('active');
    currentDashboardFilter = e.target.dataset.filter;
    updateDashboard();
};

// ================= SMART LOGIC (V8) ================= //
function updateDailySafeSpend() {
    const now = new Date();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysLeft = daysInMonth - now.getDate() + 1; // Include today

    // 1. Calculate Remaining Budget Total
    let totalBudget = 0;
    let totalSpent = 0;
    Object.keys(budgets).forEach(cat => {
        totalBudget += budgets[cat];
        totalSpent += getSpentCategoryThisMonth(cat);
    });

    let remainingBudget = totalBudget - totalSpent;
    if (remainingBudget < 0) remainingBudget = 0;

    // 2. Safe Spend
    const safeDaily = remainingBudget / daysLeft;

    document.getElementById('daily-safe-spend').innerText = formatRp(safeDaily);
}

function checkSmartAlerts(data) {
    if (data.type !== 'expense') return null;

    // Alert 1: Category Danger Zone (>80%)
    if (budgets[data.category]) {
        const limit = budgets[data.category];
        const spent = getSpentCategoryThisMonth(data.category); // This includes the NEW transaction? No, pushing happens before receipt? 
        // We call this AFTER updating state, so 'spent' includes new tx.
        const pct = (spent / limit) * 100;

        if (pct >= 100) return `⚠️ BAHAYA! Budget ${data.category} sudah HABIS! (${pct.toFixed(0)}%)`;
        if (pct >= 80) return `⚠️ Warning: Budget ${data.category} menipis! Sisa ${(100 - pct).toFixed(0)}%`;
    }

    // Alert 2: Wallet Low
    const w = wallets.find(x => x.id === data.walletId || x.name === data.walletName);
    if (w && w.balance < 50000) return `⚠️ Saldo ${w.name} kritis! Sisa ${formatK(w.balance)}`;

    // Alert 3: Early Month Overspending (Smart Alert)
    if (monthlyIncome > 0) {
        const now = new Date();
        const date = now.getDate();
        // Check if date is before the 20th (User request logic)
        if (date <= 20) {
            const currentMonth = now.getMonth();
            // Calculate total expense including the current one
            const totalExpense = transactions
                .filter(t => t.type === 'expense' && new Date(t.date).getMonth() === currentMonth)
                .reduce((a, b) => a + b.amount, 0);

            const threshold = monthlyIncome * 0.5;
            if (totalExpense > threshold) {
                const pct = ((totalExpense / monthlyIncome) * 100).toFixed(0);
                return `⚠️ Warning: Pengeluaranmu sudah ${pct}% pendapatan, padahal belum tanggal 20!`;
            }
        }
    }

    return null;
}

// ================= HISTORY ================= //
function renderHistory() {
    const list = document.getElementById('full-history-list');
    list.innerHTML = '';

    const term = document.getElementById('history-search').value.toLowerCase();
    const typeF = document.getElementById('filter-type').value;
    const catF = document.getElementById('filter-category').value;

    const filtered = transactions.filter(t => {
        if (!t.note.toLowerCase().includes(term) && !t.category.toLowerCase().includes(term)) return false;
        if (typeF !== 'all' && t.type !== typeF) return false;
        if (catF !== 'all' && t.category !== catF) return false;
        return true;
    });

    filtered.forEach(t => {
        const icon = categoryIcons[t.category] || '💸';
        const li = document.createElement('li');
        li.className = 'tx-item-wrapper swipe-container';

        li.innerHTML = `
            <div class="swipe-bg"><div class="del-icon">🗑️ Hapus</div></div>
            <div class="tx-item swipe-content" data-id="${t.id}">
                <div class="tx-left">
                    <span class="tx-cat">${icon} ${t.category}</span>
                    <span class="tx-meta">${t.note} • ${new Date(t.date).toLocaleDateString()}</span>
                </div>
                <div class="tx-right">
                    <div class="tx-amt ${t.type === 'expense' ? 'exp' : 'inc'}">
                        ${t.type === 'expense' ? '-' : '+'} ${formatK(t.amount)}
                    </div>
                </div>
            </div>
        `;
        list.appendChild(li);

        // Swipe Logic
        const content = li.querySelector('.swipe-content');
        let startX, currentX;

        content.addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
        }, { passive: true });

        content.addEventListener('touchmove', (e) => {
            currentX = e.touches[0].clientX;
            const diff = currentX - startX;
            if (diff < 0 && diff > -100) { // Limit swipe range
                content.style.transform = `translateX(${diff}px)`;
            }
        }, { passive: true });

        content.addEventListener('touchend', () => {
            const diff = currentX - startX;
            if (diff < -60) {
                // Trigger Delete
                content.style.transform = `translateX(-100%)`; // Exit animation
                setTimeout(() => deleteTx(t.id), 200);
            } else {
                content.style.transform = `translateX(0)`; // Reset
            }
        });
    });
}
// Listeners... (Preserve existing)
document.getElementById('history-search').addEventListener('input', renderHistory);
document.getElementById('filter-type').addEventListener('change', renderHistory);
document.getElementById('filter-category').addEventListener('change', renderHistory);
// toggle-filter-btn listener preserved

// V9 Input Formatting
function attachMoneyInput(ids) {
    ids.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.type = 'text';
        el.addEventListener('input', (e) => {
            let val = e.target.value.replace(/\D/g, '');
            if (val) e.target.value = parseInt(val).toLocaleString('id-ID');
            else e.target.value = '';
        });
    });
}
document.addEventListener('DOMContentLoaded', () => {
    // ... existing init calls ...
    attachMoneyInput(['new-wallet-balance', 'we-balance', 'monthly-income-target']);

    // Init Monthly Income Input
    const incomeInput = document.getElementById('monthly-income-target');
    if (incomeInput) {
        incomeInput.value = monthlyIncome;
        incomeInput.addEventListener('change', (e) => {
            monthlyIncome = parseFloat(e.target.value) || 0;
            saveData();
        });
    }
});
document.getElementById('history-search').addEventListener('input', renderHistory);
document.getElementById('filter-type').addEventListener('change', renderHistory);
document.getElementById('filter-category').addEventListener('change', renderHistory);
document.getElementById('toggle-filter-btn').addEventListener('click', () => {
    document.getElementById('filter-panel').classList.toggle('hidden');
});

// ================= SETTINGS ================= //
function renderSettings() {
    const wList = document.getElementById('wallet-settings-list');
    wList.innerHTML = '';

    // Reverse to show newest first, or just normal order. Normal order is fine.
    wallets.forEach(w => {
        const card = document.createElement('div');
        card.className = 'wallet-card';
        card.innerHTML = `
            <div class="wc-name">${w.name}</div>
            <div class="wc-bal">${formatRp(w.balance)}</div>
            <button class="wallet-edit-btn" onclick="openWalletEdit('${w.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
            </button>
        `;
        wList.appendChild(card);
    });

    // Budget Settings
    const bList = document.getElementById('budget-settings-list');
    bList.innerHTML = '';
    Object.entries(budgets).forEach(([cat, val]) => {
        const div = document.createElement('div');
        div.className = 'input-group'; // Reuse modal style or custom
        div.style.marginBottom = '10px';
        div.innerHTML = `<label style="font-size:12px;color:#94a3b8">${cat}</label>
        <input type="number" value="${val}" onchange="updateBudget('${cat}', this.value)" 
        style="width:100%;background:#0B1120;border:1px solid rgba(255,255,255,0.1);padding:8px;color:white;border-radius:8px;">`;
        bList.appendChild(div);
    });
}

// Wallet Edit Modal Logic
const weModal = document.getElementById('wallet-edit-modal');
const weId = document.getElementById('we-id');
const weName = document.getElementById('we-name');
const weBalance = document.getElementById('we-balance');

window.openWalletEdit = (id) => {
    const w = wallets.find(x => x.id === id);
    if (!w) return;

    weId.value = w.id;
    weName.value = w.name;
    weBalance.value = w.balance;
    weModal.classList.remove('hidden');
};

document.getElementById('we-cancel').onclick = () => weModal.classList.add('hidden');

document.getElementById('wallet-edit-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = weId.value;
    const idx = wallets.findIndex(x => x.id === id);
    if (idx === -1) return;

    // Strip dots
    const rawBal = weBalance.value.toString().replace(/\./g, '');

    wallets[idx].name = weName.value;
    wallets[idx].balance = parseFloat(rawBal) || 0;

    saveData();
    renderSettings();
    renderWalletSelector();
    updateDashboard();
    weModal.classList.add('hidden');
});

document.getElementById('we-delete').onclick = () => {
    const id = weId.value;
    if (wallets.length <= 1) {
        alert('Tidak bisa menghapus satu-satunya dompet!');
        return;
    }
    if (!confirm('Yakin hapus dompet ini? Transaksi lama akan tetap ada tapi tanpa nama dompet.')) return;

    wallets = wallets.filter(w => w.id !== id);
    if (selectedWalletId === id) selectedWalletId = wallets[0].id;

    saveData();
    renderSettings();
    renderWalletSelector();
    updateDashboard();
    weModal.classList.add('hidden');
    // alert('Dompet dihapus.');
};

// ... info modal handlers ...

document.getElementById('add-wallet-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('new-wallet-name').value;
    // Strip dots
    const rawBal = document.getElementById('new-wallet-balance').value.toString().replace(/\./g, '');
    const bal = parseFloat(rawBal) || 0;

    // ... rest same ...

    const newW = { id: 'w' + Date.now(), name, balance: bal, type: 'custom' };
    wallets.push(newW);
    // Init transaction
    transactions.unshift({
        id: Date.now(), date: new Date().toISOString(), type: 'income',
        category: 'Saldo Awal', amount: bal, note: 'Initial Balance',
        walletId: newW.id, walletName: name
    });
    saveData();

    // Clear inputs
    document.getElementById('new-wallet-name').value = '';
    document.getElementById('new-wallet-balance').value = '';

    renderSettings();
    renderWalletSelector();
    updateDashboard();
    alert('Dompet berhasil dibuat!');
});

window.updateBudget = (cat, val) => {
    budgets[cat] = parseFloat(val);
    saveData();
};

window.deleteTx = (id) => {
    if (!confirm('Hapus permanen?')) return;
    const idx = transactions.findIndex(t => t.id === id);
    if (idx === -1) return;

    // Refund logic
    const t = transactions[idx];
    const w = wallets.find(x => x.id === t.walletId) || wallets.find(x => x.name === t.walletName);
    if (w) {
        if (t.type === 'expense') w.balance += t.amount;
        else w.balance -= t.amount;
    }
    transactions.splice(idx, 1);
    saveData();
    renderHistory();
};

// ================= HELPERS (V7) ================= //
function getFilteredTransactions(txs, filter) {
    const now = new Date();
    const cutoff = new Date();

    if (filter === '7d') cutoff.setDate(now.getDate() - 7);
    if (filter === 'month') cutoff.setDate(1); // 1st of month

    return filter === 'all' ? txs : txs.filter(t => new Date(t.date) >= cutoff);
}

function getSpentCategoryThisMonth(cat) {
    const now = new Date();
    return transactions.filter(t =>
        t.type === 'expense' && t.category === cat &&
        new Date(t.date).getMonth() === now.getMonth()
    ).reduce((a, b) => a + b.amount, 0);
}

function formatK(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'jt';
    if (num >= 1000) return (num / 1000).toFixed(0) + 'rb';
    return num;
}
function formatRp(num) { return 'Rp ' + num.toLocaleString('id-ID'); }

function saveData() {
    localStorage.setItem('transactions', JSON.stringify(transactions));
    localStorage.setItem('wallets', JSON.stringify(wallets));
    localStorage.setItem('budgets', JSON.stringify(budgets));
    localStorage.setItem('monthlyIncome', monthlyIncome.toString());
}

function populateCategoryFilter() {
    const el = document.getElementById('filter-category');
    el.innerHTML = '<option value="all">Semua Kategori</option>';
    Object.keys(budgets).forEach(c => {
        el.innerHTML += `<option value="${c}">${c}</option>`;
    });
}

// Chart Renderers (SVG) moved to minimal implementation inside updateDashboard
function renderTrendChart(txs) {
    const el = document.getElementById('trend-chart-container');
    const days = 7;
    const points = [];
    const labels = [];

    for (let i = days - 1; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        const dayStr = d.toLocaleDateString();
        // Short label: "Mon" or "12/5"
        const label = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'numeric' });
        labels.push(label);

        const sum = txs.filter(t => t.type === 'expense' && new Date(t.date).toLocaleDateString() === dayStr).reduce((a, b) => a + b.amount, 0);
        points.push(sum);
    }

    const max = Math.max(...points, 100); // Avoid div by zero
    const w = 320, h = 160;
    const padding = 30; // space for axis
    const graphH = h - padding;
    const graphW = w - padding; // leave space left maybe? mostly bottom

    const path = points.map((p, i) => {
        const x = (i / (days - 1)) * graphW; // spread across width
        const y = graphH - ((p / max) * graphH);
        return `${x},${y}`;
    }).join(' L ');

    // Generate X Axis Labels
    const xLabels = labels.map((l, i) => {
        const x = (i / (days - 1)) * graphW;
        return `<text x="${x}" y="${h - 5}" text-anchor="${i == 0 ? 'start' : (i == days - 1 ? 'end' : 'middle')}" fill="#64748b" style="font-size:10px">${l}</text>`;
    }).join('');

    // Generate Y Axis Grid/Labels
    const gridLines = [0, 0.5, 1].map(r => {
        const y = graphH - (r * graphH);
        const val = Math.round(r * max);
        return `
            <line x1="0" y1="${y}" x2="${graphW}" y2="${y}" stroke="#334155" stroke-dasharray="4" stroke-width="1" />
            <text x="${w}" y="${y + 3}" text-anchor="end" fill="#64748b" style="font-size:9px">${formatK(val)}</text>
        `;
    }).join('');

    el.innerHTML = `
        <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:100%">
            ${gridLines}
            <path d="M ${path}" stroke="#6366f1" stroke-width="3" fill="none"/>
            ${points.map((p, i) => {
        const x = (i / (days - 1)) * graphW;
        const y = graphH - ((p / max) * graphH);
        return `<circle cx="${x}" cy="${y}" r="3" fill="#6366f1"/>`;
    }).join('')}
            ${xLabels}
        </svg>
    `;
}

function renderBarChart(txs) {
    /* Simplified bar chart similar to V6 */
    const map = {};
    txs.filter(t => t.type === 'expense').forEach(t => map[t.category] = (map[t.category] || 0) + t.amount);
    const sorted = Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5);

    if (!sorted.length) { document.getElementById('bar-chart-container').innerHTML = '<div style="text-align:center;padding-top:50px;color:#94a3b8">No Data</div>'; return; }

    const max = sorted[0][1] || 1;
    let html = '';
    sorted.forEach(([cat, val], i) => {
        const pct = (val / max) * 100;
        html += `<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
            <div style="width:60px;font-size:10px;text-align:right;color:#94a3b8">${cat}</div>
            <div style="flex:1;height:8px;background:#334155;border-radius:4px;overflow:hidden">
                <div style="width:${pct}%;height:100%;background:${chartColors[i % chartColors.length]}"></div>
            </div>
            <div style="font-size:10px;color:#f8fafc">${formatK(val)}</div>
         </div>`;
    });
    document.getElementById('bar-chart-container').innerHTML = `<div style="padding:10px">${html}</div>`;
}

// ================= STATS & CHARTS V10 ================= //
let statsMode = 'expense';

function initStats(txs) {
    // Toggle Handlers
    document.querySelectorAll('.toggle-btn').forEach(btn => {
        btn.onclick = (e) => {
            document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            statsMode = e.target.dataset.type;
            renderStats(txs);
        };
    });
    renderStats(txs);
}

function renderStats(txs) {
    if (!txs) txs = getFilteredTransactions(transactions, currentDashboardFilter);
    const filteredTxs = txs.filter(t => t.type === statsMode);

    // Group Data
    const map = {};
    let total = 0;
    filteredTxs.forEach(t => {
        map[t.category] = (map[t.category] || 0) + t.amount;
        total += t.amount;
    });

    // Update Header
    document.getElementById('stats-total').innerText = formatRp(total);
    document.getElementById('center-label').innerHTML = `<div style="font-size:12px;opacity:0.7">Total ${statsMode === 'expense' ? 'Keluar' : 'Masuk'}</div><div style="font-size:16px;font-weight:bold;margin-top:4px">${formatK(total)}</div>`;

    const sortedMap = Object.entries(map).sort((a, b) => b[1] - a[1]);

    renderDetailedPie(sortedMap, total);
    renderStatsList(sortedMap, total);
}

function renderDetailedPie(sortedMap, total) {
    const el = document.getElementById('main-pie-chart');
    if (total === 0) {
        el.innerHTML = '<svg viewBox="0 0 40 40"><circle r="15.9155" cx="20" cy="20" fill="transparent" stroke="rgba(255,255,255,0.05)" stroke-width="6"/></svg>';
        return;
    }

    let cumulFn = 0;
    const slices = sortedMap.map(([cat, val], i) => {
        const pct = val / total;
        const dash = pct * 100; // circumference is 100 in this specific SVG setup
        const offset = 100 - cumulFn;
        cumulFn += dash;

        const color = chartColors[i % chartColors.length];

        // Using stroke-dasharray technique for donut
        // 2 * pi * r approx 100 for r=15.915
        return `<circle r="15.9155" cx="50%" cy="50%" fill="transparent"
                stroke="${color}" stroke-width="6"
                stroke-dasharray="${dash} ${100 - dash}"
                stroke-dashoffset="${offset}"
                style="transition: all 0.5s ease;">
                <title>${cat}: ${formatK(val)}</title>
                </circle>`;
    }).join('');

    el.innerHTML = `<svg viewBox="0 0 40 40" style="transform: rotate(0deg); width:100%; height:100%">${slices}</svg>`;
}

function renderStatsList(sortedMap, total) {
    const list = document.getElementById('stats-list');
    list.innerHTML = '';

    if (total === 0) {
        list.innerHTML = `<div style="text-align:center;color:#94a3b8;padding:20px;">Belum ada data ${statsMode}</div>`;
        return;
    }

    sortedMap.forEach(([cat, val], i) => {
        const color = chartColors[i % chartColors.length];
        const pct = ((val / total) * 100).toFixed(1);
        const icon = categoryIcons[cat] || '🏷️';

        const item = document.createElement('div');
        item.className = 'stat-item';
        item.innerHTML = `
            <div class="stat-pct-badge" style="background:${color};">${pct}%</div>
            <div class="stat-info">
                <div class="stat-row-top">
                    <div class="stat-name">${icon} ${cat}</div>
                    <div class="stat-amount">${formatRp(val)}</div>
                </div>
                <div class="stat-bar-bg">
                    <div class="stat-bar-fill" style="width:${pct}%; background:${color}"></div>
                </div>
            </div>
        `;
        list.appendChild(item);
    });
}
