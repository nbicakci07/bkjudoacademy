import pkg from 'pg';
const { Pool } = pkg;
import { GymData } from '../types.js';

// Construct PostgreSQL Pool safely from environment variables without hardcoded secrets
const connectionString = process.env.DATABASE_URL;

// Support SSL configuration for cloud / remote PostgreSQL servers
const isSslRequired =
  process.env.PGSSL === 'true' ||
  process.env.PGSSLMODE === 'require' ||
  (connectionString && connectionString.includes('sslmode=require'));

const sslConfig = isSslRequired ? { rejectUnauthorized: false } : false;

export const pool = new Pool(
  connectionString
    ? {
        connectionString,
        ssl: sslConfig,
        connectionTimeoutMillis: 3000,
        idleTimeoutMillis: 10000,
      }
    : {
        host: process.env.PGHOST || '127.0.0.1',
        port: Number(process.env.PGPORT) || 5432,
        user: process.env.PGUSER || 'postgres',
        password: process.env.PGPASSWORD || '',
        database: process.env.PGDATABASE || 'bkjudoacademy',
        ssl: sslConfig,
        connectionTimeoutMillis: 3000,
        idleTimeoutMillis: 10000,
      }
);

// Prevent unhandled errors from crashing the Node.js process
pool.on('error', (err) => {
  console.warn('⚠️ PostgreSQL Pool boşta istemci uyarısı (yakalandı):', err.message);
});

let isDbInitialized = false;
let isDbConnected = false;
let dbLastError: string | null = null;

export function getDbStatus() {
  return {
    isConnected: isDbConnected,
    lastError: dbLastError,
    host: process.env.PGHOST || '127.0.0.1',
    database: process.env.PGDATABASE || 'bkjudoacademy',
  };
}

/**
 * Initializes required PostgreSQL tables on server boot
 */
export async function initDatabase(): Promise<boolean> {
  try {
    const client = await pool.connect();
    try {
      // 1. Table for full application state (JSONB storage for seamless updates)
      await client.query(`
        CREATE TABLE IF NOT EXISTS gym_app_state (
          id VARCHAR(50) PRIMARY KEY,
          data_json JSONB NOT NULL,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
      `);

      // 2. Table for security & activity logs
      await client.query(`
        CREATE TABLE IF NOT EXISTS logs (
          id SERIAL PRIMARY KEY,
          action VARCHAR(100) NOT NULL,
          role VARCHAR(50) NOT NULL,
          user_name VARCHAR(150) NOT NULL,
          branch_id VARCHAR(50) DEFAULT 'all',
          details TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
      `);

      isDbInitialized = true;
      isDbConnected = true;
      dbLastError = null;
      console.log('✅ PostgreSQL veritabanı tabloları başarıyla doğrulandı / oluşturuldu.');
      return true;
    } finally {
      client.release();
    }
  } catch (err: any) {
    isDbConnected = false;
    dbLastError = err.message || String(err);
    console.warn('⚠️ PostgreSQL bağlantısı kurulamadı veya henüz yapılandırılmadı (Yerel yedek bellek kullanılacak):', dbLastError);
    return false;
  }
}

/**
 * Loads GymData state from PostgreSQL
 */
export async function getGymDataFromPg(): Promise<GymData | null> {
  try {
    const res = await pool.query('SELECT data_json FROM gym_app_state WHERE id = $1', ['main_state']);
    isDbConnected = true;
    dbLastError = null;
    if (res.rows.length > 0 && res.rows[0].data_json) {
      const data = res.rows[0].data_json;
      return typeof data === 'string' ? JSON.parse(data) : data;
    }
  } catch (err: any) {
    isDbConnected = false;
    dbLastError = err.message || String(err);
    console.warn('PostgreSQL okuma hatası:', err.message);
  }
  return null;
}

/**
 * Saves GymData state to PostgreSQL
 */
export async function saveGymDataToPg(data: GymData): Promise<boolean> {
  try {
    const jsonStr = JSON.stringify(data);
    await pool.query(
      `INSERT INTO gym_app_state (id, data_json, updated_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (id) 
       DO UPDATE SET data_json = EXCLUDED.data_json, updated_at = NOW();`,
      ['main_state', jsonStr]
    );

    // Sync relational tables for analytical SQL queries
    await syncRelationalTables(data);
    isDbConnected = true;
    dbLastError = null;
    return true;
  } catch (err: any) {
    isDbConnected = false;
    dbLastError = err.message || String(err);
    console.warn('PostgreSQL kaydetme hatası:', err.message);
    return false;
  }
}

/**
 * Syncs JSON GymData records into individual normalized PostgreSQL tables
 */
async function syncRelationalTables(data: GymData) {
  try {
    const client = await pool.connect();
    try {
      // Create normalized relational tables if not exist
      await client.query(`
        CREATE TABLE IF NOT EXISTS branches (
          id VARCHAR(50) PRIMARY KEY,
          name VARCHAR(150) NOT NULL,
          code VARCHAR(50),
          city VARCHAR(100),
          address TEXT,
          phone VARCHAR(50),
          manager_name VARCHAR(150),
          gemini_api_key TEXT
        );
        ALTER TABLE branches ADD COLUMN IF NOT EXISTS gemini_api_key TEXT;

        CREATE TABLE IF NOT EXISTS members (
          id VARCHAR(50) PRIMARY KEY,
          branch_id VARCHAR(50),
          full_name VARCHAR(150) NOT NULL,
          tc_no VARCHAR(20),
          phone VARCHAR(50),
          email VARCHAR(150),
          emergency_contact_name VARCHAR(150),
          emergency_contact_phone VARCHAR(50),
          emergency_contact_tc_no VARCHAR(20),
          emergency_contact_birth_date VARCHAR(50)
        );
        ALTER TABLE members ADD COLUMN IF NOT EXISTS emergency_contact_name VARCHAR(150);
        ALTER TABLE members ADD COLUMN IF NOT EXISTS emergency_contact_phone VARCHAR(50);
        ALTER TABLE members ADD COLUMN IF NOT EXISTS emergency_contact_tc_no VARCHAR(20);
        ALTER TABLE members ADD COLUMN IF NOT EXISTS emergency_contact_birth_date VARCHAR(50);

        CREATE TABLE IF NOT EXISTS instructors (
          id VARCHAR(50) PRIMARY KEY,
          branch_id VARCHAR(50),
          name VARCHAR(150) NOT NULL,
          title VARCHAR(100),
          phone VARCHAR(50),
          email VARCHAR(150)
        );

        CREATE TABLE IF NOT EXISTS payments (
          id VARCHAR(50) PRIMARY KEY,
          branch_id VARCHAR(50),
          member_id VARCHAR(50),
          member_name VARCHAR(150),
          total_amount NUMERIC(12, 2) DEFAULT 0,
          status VARCHAR(50) DEFAULT 'pending'
        );
        ALTER TABLE payments ADD COLUMN IF NOT EXISTS paid_installments INT DEFAULT 0;
        ALTER TABLE payments ADD COLUMN IF NOT EXISTS total_installments INT DEFAULT 1;
        ALTER TABLE payments ADD COLUMN IF NOT EXISTS paid_amount NUMERIC(12, 2) DEFAULT 0;
        ALTER TABLE payments ADD COLUMN IF NOT EXISTS due_date VARCHAR(50);
        ALTER TABLE payments ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50);
        ALTER TABLE payments ADD COLUMN IF NOT EXISTS history_json JSONB;

        CREATE TABLE IF NOT EXISTS payment_installments (
          id VARCHAR(100) PRIMARY KEY,
          payment_id VARCHAR(50),
          branch_id VARCHAR(50),
          member_id VARCHAR(50),
          member_name VARCHAR(150),
          installment_no INT,
          amount NUMERIC(12, 2) DEFAULT 0,
          due_date VARCHAR(50),
          paid_date VARCHAR(50),
          status VARCHAR(50)
        );

        CREATE TABLE IF NOT EXISTS expenses (
          id VARCHAR(50) PRIMARY KEY,
          branch_id VARCHAR(50),
          title VARCHAR(150) NOT NULL,
          amount NUMERIC(12, 2) DEFAULT 0,
          category VARCHAR(100),
          date VARCHAR(50)
        );

        CREATE TABLE IF NOT EXISTS contact_messages (
          id VARCHAR(50) PRIMARY KEY,
          branch_id VARCHAR(50),
          full_name VARCHAR(150),
          phone VARCHAR(50),
          message TEXT,
          date VARCHAR(50),
          is_read BOOLEAN DEFAULT FALSE
        );
      `);

      // 1. Sync Branches
      const branchIds = (data.branches || []).map((b) => b.id);
      if (branchIds.length > 0) {
        const ph = branchIds.map((_, i) => `$${i + 1}`).join(', ');
        await client.query(`DELETE FROM branches WHERE id NOT IN (${ph})`, branchIds);
      } else {
        await client.query('DELETE FROM branches');
      }
      for (const b of data.branches || []) {
        await client.query(
          `INSERT INTO branches (id, name, code, city, address, phone, manager_name, gemini_api_key)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name, code = EXCLUDED.code, city = EXCLUDED.city,
           address = EXCLUDED.address, phone = EXCLUDED.phone, manager_name = EXCLUDED.manager_name,
           gemini_api_key = EXCLUDED.gemini_api_key;`,
          [b.id, b.name, b.code || '', b.city || '', b.address || '', b.phone || '', b.managerName || '', b.geminiApiKey || '']
        );
      }

      // 2. Sync Members
      const memberIds = (data.members || []).map((m) => m.id);
      if (memberIds.length > 0) {
        const ph = memberIds.map((_, i) => `$${i + 1}`).join(', ');
        await client.query(`DELETE FROM members WHERE id NOT IN (${ph})`, memberIds);
      } else {
        await client.query('DELETE FROM members');
      }
      for (const m of data.members || []) {
        await client.query(
          `INSERT INTO members (id, branch_id, full_name, tc_no, phone, email, emergency_contact_name, emergency_contact_phone, emergency_contact_tc_no, emergency_contact_birth_date)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           ON CONFLICT (id) DO UPDATE SET
           branch_id = EXCLUDED.branch_id, full_name = EXCLUDED.full_name,
           tc_no = EXCLUDED.tc_no, phone = EXCLUDED.phone, email = EXCLUDED.email,
           emergency_contact_name = EXCLUDED.emergency_contact_name,
           emergency_contact_phone = EXCLUDED.emergency_contact_phone,
           emergency_contact_tc_no = EXCLUDED.emergency_contact_tc_no,
           emergency_contact_birth_date = EXCLUDED.emergency_contact_birth_date;`,
          [
            m.id,
            m.branchId || '',
            m.fullName || '',
            m.tcNo || '',
            m.phone || '',
            m.email || '',
            m.emergencyContactName || '',
            m.emergencyContactPhone || '',
            m.emergencyContactTcNo || '',
            m.emergencyContactBirthDate || '',
          ]
        );
      }

      // 3. Sync Instructors
      const instructorIds = (data.instructors || []).map((ins) => ins.id);
      if (instructorIds.length > 0) {
        const ph = instructorIds.map((_, i) => `$${i + 1}`).join(', ');
        await client.query(`DELETE FROM instructors WHERE id NOT IN (${ph})`, instructorIds);
      } else {
        await client.query('DELETE FROM instructors');
      }
      for (const ins of data.instructors || []) {
        await client.query(
          `INSERT INTO instructors (id, branch_id, name, title, phone, email)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO UPDATE SET
           branch_id = EXCLUDED.branch_id, name = EXCLUDED.name,
           title = EXCLUDED.title, phone = EXCLUDED.phone, email = EXCLUDED.email;`,
          [ins.id, ins.branchId || '', ins.fullName || '', ins.title || '', ins.phone || '', ins.email || '']
        );
      }

      // 4. Sync Payments & Installments
      const paymentIds = (data.payments || []).map((p) => p.id);
      if (paymentIds.length > 0) {
        const ph = paymentIds.map((_, i) => `$${i + 1}`).join(', ');
        await client.query(`DELETE FROM payments WHERE id NOT IN (${ph})`, paymentIds);
        await client.query(`DELETE FROM payment_installments WHERE payment_id NOT IN (${ph})`, paymentIds);
      } else {
        await client.query('DELETE FROM payments');
        await client.query('DELETE FROM payment_installments');
      }

      for (const p of data.payments || []) {
        const paidAmount = (p.history || [])
          .filter((h) => h.status === 'paid')
          .reduce((sum, h) => sum + (Number(h.amount) || 0), 0) || (p.status === 'paid' ? p.totalAmount : 0);

        await client.query(
          `INSERT INTO payments (id, branch_id, member_id, member_name, total_amount, status, paid_installments, total_installments, paid_amount, due_date, payment_method, history_json)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
           ON CONFLICT (id) DO UPDATE SET
           branch_id = EXCLUDED.branch_id, member_id = EXCLUDED.member_id,
           member_name = EXCLUDED.member_name, total_amount = EXCLUDED.total_amount, status = EXCLUDED.status,
           paid_installments = EXCLUDED.paid_installments, total_installments = EXCLUDED.total_installments,
           paid_amount = EXCLUDED.paid_amount, due_date = EXCLUDED.due_date,
           payment_method = EXCLUDED.payment_method, history_json = EXCLUDED.history_json;`,
          [
            p.id,
            p.branchId || '',
            p.memberId || '',
            p.memberName || '',
            p.totalAmount || 0,
            p.status || 'pending',
            p.paidInstallments || 0,
            p.totalInstallments || 1,
            paidAmount,
            p.dueDate || '',
            p.paymentMethod || 'Nakit',
            JSON.stringify(p.history || []),
          ]
        );

        // Sync individual installment rows
        if (p.history && p.history.length > 0) {
          const histIds = p.history.map((h) => h.id);
          const phHist = histIds.map((_, i) => `$${i + 2}`).join(', ');
          await client.query(`DELETE FROM payment_installments WHERE payment_id = $1 AND id NOT IN (${phHist})`, [p.id, ...histIds]);

          for (const h of p.history) {
            await client.query(
              `INSERT INTO payment_installments (id, payment_id, branch_id, member_id, member_name, installment_no, amount, due_date, paid_date, status)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
               ON CONFLICT (id) DO UPDATE SET
               payment_id = EXCLUDED.payment_id, branch_id = EXCLUDED.branch_id,
               member_id = EXCLUDED.member_id, member_name = EXCLUDED.member_name,
               installment_no = EXCLUDED.installment_no, amount = EXCLUDED.amount,
               due_date = EXCLUDED.due_date, paid_date = EXCLUDED.paid_date, status = EXCLUDED.status;`,
              [
                h.id,
                p.id,
                p.branchId || '',
                p.memberId || '',
                p.memberName || '',
                h.installmentNo || 1,
                h.amount || 0,
                h.dueDate || '',
                h.paidDate || '',
                h.status || 'pending',
              ]
            );
          }
        }
      }

      // 5. Sync Expenses
      const expenseIds = (data.expenses || []).map((e) => e.id);
      if (expenseIds.length > 0) {
        const ph = expenseIds.map((_, i) => `$${i + 1}`).join(', ');
        await client.query(`DELETE FROM expenses WHERE id NOT IN (${ph})`, expenseIds);
      } else {
        await client.query('DELETE FROM expenses');
      }
      for (const exp of data.expenses || []) {
        await client.query(
          `INSERT INTO expenses (id, branch_id, title, amount, category, date)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO UPDATE SET
           branch_id = EXCLUDED.branch_id, title = EXCLUDED.title,
           amount = EXCLUDED.amount, category = EXCLUDED.category, date = EXCLUDED.date;`,
          [exp.id, exp.branchId || '', exp.title || '', exp.amount || 0, exp.category || '', exp.date || '']
        );
      }

      // 6. Sync Contact Messages
      const msgIds = (data.contactMessages || []).map((m) => m.id);
      if (msgIds.length > 0) {
        const ph = msgIds.map((_, i) => `$${i + 1}`).join(', ');
        await client.query(`DELETE FROM contact_messages WHERE id NOT IN (${ph})`, msgIds);
      } else {
        await client.query('DELETE FROM contact_messages');
      }
      for (const msg of data.contactMessages || []) {
        await client.query(
          `INSERT INTO contact_messages (id, branch_id, full_name, phone, message, date, is_read)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (id) DO UPDATE SET
           branch_id = EXCLUDED.branch_id, full_name = EXCLUDED.full_name,
           phone = EXCLUDED.phone, message = EXCLUDED.message, date = EXCLUDED.date, is_read = EXCLUDED.is_read;`,
          [msg.id, msg.branchId || '', msg.fullName || '', msg.phone || '', msg.message || '', msg.date || '', !!msg.isRead]
        );
      }
    } finally {
      client.release();
    }
  } catch (err: any) {
    console.warn('İlişkisel tablo senkronizasyonu uyarısı:', err.message);
  }
}

/**
 * Clears all security logs from PostgreSQL
 */
export async function clearSecurityLogsPg(): Promise<boolean> {
  try {
    await pool.query('TRUNCATE TABLE logs RESTART IDENTITY');
    return true;
  } catch (err: any) {
    console.warn('Güvenlik logları temizleme hatası:', err.message);
    return false;
  }
}

/**
 * Saves a security log entry into PostgreSQL
 */
export async function addSecurityLogPg(log: {
  action: string;
  role: string;
  userName: string;
  branchId?: string;
  details?: string;
}): Promise<boolean> {
  try {
    await pool.query(
      `INSERT INTO logs (action, role, user_name, branch_id, details, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [log.action, log.role, log.userName, log.branchId || 'all', log.details || '']
    );
    return true;
  } catch (err: any) {
    console.warn('Güvenlik logu ekleme hatası:', err.message);
    return false;
  }
}

/**
 * Fetches recent security logs from PostgreSQL
 */
export async function getSecurityLogsPg(): Promise<any[]> {
  try {
    const res = await pool.query('SELECT action, role, user_name, branch_id, details, created_at FROM logs ORDER BY created_at DESC LIMIT 100');
    return res.rows.map((r) => ({
      action: r.action,
      role: r.role,
      user_name: r.user_name,
      branch_id: r.branch_id,
      details: r.details,
      created_at: r.created_at,
    }));
  } catch (err: any) {
    console.warn('Güvenlik logları okuma hatası:', err.message);
    return [];
  }
}
