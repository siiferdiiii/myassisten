/**
 * keywordLibrary
 * Maps keywords to specific sub-categories.
 * Key must be lower case.
 */
const keywordLibrary = {
    // === MAKANAN & MINUMAN ===
    // Berat
    "nasi": "Makan",
    "bubur": "Makan",
    "soto": "Makan",
    "mie": "Makan",
    "bakso": "Makan",
    "baso": "Makan",
    "sate": "Makan",
    "ayam": "Makan",
    "bebek": "Makan",
    "ikan": "Makan",
    "seafood": "Makan",
    "pecel": "Makan",
    "gado": "Makan",
    "rendang": "Makan",
    "gulai": "Makan",
    "kari": "Makan",
    "geprek": "Makan",
    "penyet": "Makan",
    "warteg": "Makan",
    "padang": "Makan",
    "steak": "Makan",
    "burger": "Makan",
    "pizza": "Makan",
    "sushi": "Makan",
    "hokben": "Makan",
    "kfc": "Makan",
    "mcd": "Makan",
    "aw": "Makan",
    "burger king": "Makan",

    // Ringan / Jajan
    "es": "Jajan",
    "kopi": "Jajan",
    "teh": "Jajan",
    "susu": "Jajan",
    "boba": "Jajan",
    "chatime": "Jajan",
    "mixue": "Jajan",
    "janji jiwa": "Jajan",
    "kenangan": "Jajan",
    "starbucks": "Jajan",
    "kue": "Jajan",
    "roti": "Jajan",
    "donat": "Jajan",
    "martabak": "Jajan",
    "cilok": "Jajan",
    "cimol": "Jajan",
    "seblak": "Jajan",
    "gorengan": "Jajan",
    "siomay": "Jajan",
    "batagor": "Jajan",
    "cireng": "Jajan",
    "snack": "Jajan",
    "coklat": "Jajan",
    "keripik": "Jajan",

    // === TRANSPORTASI ===
    "bensin": "Transport",
    "pertalite": "Transport",
    "pertamax": "Transport",
    "solar": "Transport",
    "shell": "Transport",
    "parkir": "Transport",
    "tol": "Transport",
    "grab": "Transport",
    "gojek": "Transport",
    "gocar": "Transport",
    "goride": "Transport",
    "uber": "Transport",
    "maxim": "Transport",
    "indrive": "Transport",
    "angkot": "Transport",
    "bus": "Transport",
    "busway": "Transport",
    "kereta": "Transport",
    "krl": "Transport",
    "mrt": "Transport",
    "lrt": "Transport",
    "ojek": "Transport",
    "service": "Transport",
    "bengkel": "Transport",
    "tambal": "Transport",

    // === KEBUTUHAN POKOK / BELANJA ===
    "belanja": "Belanja",
    "supermarket": "Belanja",
    "minimarket": "Belanja",
    "indomaret": "Belanja",
    "alfamart": "Belanja",
    "alfamidi": "Belanja",
    "pasar": "Belanja",
    "sayur": "Belanja",
    "buah": "Belanja",
    "daging": "Belanja",
    "bumbu": "Belanja",
    "beras": "Belanja",
    "minyak": "Belanja",
    "gula": "Belanja",
    "garam": "Belanja",
    "telur": "Belanja",
    "susu anak": "Belanja",
    "popok": "Belanja",
    "pampers": "Belanja",
    "sabun": "Belanja",
    "shampoo": "Belanja",
    "odol": "Belanja",
    "sikat": "Belanja",
    "tissue": "Belanja",
    "deterjen": "Belanja",
    "pewangi": "Belanja",
    "skincare": "Belanja",
    "makeup": "Belanja",

    // === TAGIHAN / UTILITIES ===
    "listrik": "Tagihan",
    "token": "Tagihan",
    "pln": "Tagihan",
    "air": "Tagihan",
    "pdam": "Tagihan",
    "internet": "Tagihan",
    "wifi": "Tagihan",
    "indihome": "Tagihan",
    "biznet": "Tagihan",
    "pulsa": "Tagihan",
    "kuota": "Tagihan",
    "paket data": "Tagihan",
    "telkomsel": "Tagihan",
    "xl": "Tagihan",
    "indosat": "Tagihan",
    "tri": "Tagihan",
    "smartfren": "Tagihan",
    "netflix": "Tagihan",
    "spotify": "Tagihan",
    "youtube": "Tagihan",
    "bpjs": "Tagihan",
    "asuransi": "Tagihan",
    "cicilan": "Tagihan",
    "kpr": "Tagihan",
    "sewa": "Tagihan",
    "kos": "Tagihan",
    "kontrakan": "Tagihan",

    // === LIFESTYLE / HIBURAN ===
    "nonton": "Hiburan",
    "bioskop": "Hiburan",
    "cinema": "Hiburan",
    "xxi": "Hiburan",
    "cgv": "Hiburan",
    "game": "Hiburan",
    "topup": "Hiburan",
    "steam": "Hiburan",
    "valorant": "Hiburan",
    "ml": "Hiburan",
    "ff": "Hiburan",
    "pubg": "Hiburan",
    "buku": "Hiburan",
    "mainan": "Hiburan",
    "hobi": "Hiburan",
    "gym": "Hiburan",
    "olahraga": "Hiburan",
    "futsal": "Hiburan",
    "badminton": "Hiburan",

    // === PEMASUKAN ===
    "gaji": "Gaji",
    "salary": "Gaji",
    "upah": "Gaji",
    "honor": "Gaji",
    "bonus": "Bonus",
    "thr": "Bonus",
    "insentif": "Bonus",
    "hadiah": "Bonus",
    "cashback": "Bonus",
    "dividen": "Investasi",
    "profit": "Investasi",
    "cuan": "Investasi",
    "jual": "Penjualan",
    "laba": "Penjualan",
    "omset": "Penjualan",
    "tarik": "Tarik Tunai",
    "transfer": "Transfer"
};

/**
 * Maps keywords to Transaction Type.
 */
const typeKeywords = {
    "beli": "expense",
    "bayar": "expense",
    "keluar": "expense",
    "bikin": "expense",
    "sewa": "expense",
    "isi": "expense",
    "topup": "expense",
    "transfer ke": "expense",
    "kalah": "expense",
    "rugi": "expense",

    "dapat": "income",
    "terima": "income",
    "masuk": "income",
    "gaji": "income",
    "jual": "income",
    "menang": "income",
    "untung": "income",
    "cuan": "income",
    "transfer dari": "income"
};

/**
 * Maps keywords to Wallet Names.
 */
const walletKeywords = {
    "cash": "Cash",
    "tunai": "Cash",
    "dompet": "Cash",
    "bca": "BCA",
    "mandiri": "Mandiri",
    "bri": "BRI",
    "bni": "BNI",
    "jago": "Jago",
    "seabank": "SeaBank",
    "gopay": "GoPay",
    "ovo": "OVO",
    "dana": "DANA",
    "shopeepay": "ShopeePay",
    "linkaja": "LinkAja"
};

/**
 * Default Initial Wallets if none exist
 */
const defaultWallets = [
    { id: 'w1', name: 'Cash', balance: 0, type: 'cash' },
    { id: 'w2', name: 'BCA', balance: 0, type: 'bank' },
    { id: 'w3', name: 'GoPay', balance: 0, type: 'ewallet' }
];

/**
 * Default Budgets (Monthly)
 */
const defaultBudgets = {
    "Makan": 1500000,
    "Jajan": 500000,
    "Transport": 500000,
    "Belanja": 1000000,
    "Tagihan": 1000000,
    "Hiburan": 500000,
    "Lainnya": 500000
};

const categoryIcons = {
    'Makan': '🍔', 'Minum': '🥤', 'Transport': '🚌', 'Bensin': '⛽',
    'Belanja': '🛍️', 'Tagihan': '🧾', 'Hiburan': '🎬', 'Kesehatan': '💊',
    'Pendidikan': '📚', 'Gaji': '💰', 'Bonus': '🎉', 'Investasi': '📈',
    'Sedekah': '🤲', 'Lainnya': '💸'
};
