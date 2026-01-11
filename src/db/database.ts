import * as SQLite from 'expo-sqlite';

// Define the shape of a transaction
export interface Transaction {
    id: number;
    title: string;
    amount: number;
    currency: string;
    type: 'expense' | 'subscription' | 'income'; // <--- Added 'income'
    category: string;
    date: string;
    frequency?: string;
    next_renewal?: string;
    active: number;
    special_logic?: string; // New field: 'last_day', 'exact_date', etc.
}

// Lazy load the database
let db: SQLite.SQLiteDatabase | null = null;

const getDB = () => {
    if (!db) {
        // Open the DB only when accessed
        db = SQLite.openDatabaseSync('outgo.db');
    }
    return db;
};

export const initDB = () => {
    const db = getDB();
    // Add column if not exists (quick migration hack for dev)
    try {
        db.execSync('ALTER TABLE transactions ADD COLUMN special_logic TEXT');
    } catch (e) { /* Column likely exists */ }

    db.execSync(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT '$',
      type TEXT NOT NULL,
      category TEXT,
      date TEXT NOT NULL,
      frequency TEXT,
      next_renewal TEXT,
      active INTEGER DEFAULT 1,
      special_logic TEXT -- <--- NEW COLUMN
    );
  `);
};

export const addTransaction = (
    title: string,
    amount: number,
    currency: string,
    type: 'expense' | 'subscription' | 'income',
    category: string,
    date: Date,
    frequency: string = 'one-time',
    specialLogic: string = 'exact_date' // <--- New Param
) => {
    const database = getDB();
    const dateString = date.toISOString();
    let nextRenewal = null;

    // --- SMART RENEWAL LOGIC ---
    if ((type === 'subscription' || type === 'income') && frequency !== 'one-time') {
        const d = new Date(date);

        if (specialLogic === 'last_day') {
            // Move to last day of NEXT month
            d.setMonth(d.getMonth() + 2, 0);
        } else {
            // Standard Logic
            if (frequency === 'Monthly') d.setMonth(d.getMonth() + 1);
            if (frequency === 'Quarterly') d.setMonth(d.getMonth() + 3);
            if (frequency === 'Yearly') d.setFullYear(d.getFullYear() + 1);
        }
        nextRenewal = d.toISOString();
    }

    database.runSync(
        `INSERT INTO transactions (title, amount, currency, type, category, date, frequency, next_renewal, special_logic) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [title, amount, currency, type, category, dateString, frequency, nextRenewal, specialLogic]
    );
};

export const getTransactions = (): Transaction[] => {
    try {
        const database = getDB();
        return database.getAllSync('SELECT * FROM transactions ORDER BY date DESC') as Transaction[];
    } catch (error) {
        console.error('❌ Error fetching transactions:', error);
        return [];
    }
};

export const deleteTransaction = (id: number) => {
    try {
        const database = getDB();
        database.runSync('DELETE FROM transactions WHERE id = ?', [id]);
    } catch (error) {
        console.error('❌ Error deleting transaction:', error);
    }
};