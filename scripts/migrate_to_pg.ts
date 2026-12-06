import pkg from 'pg';
const { Pool } = pkg;
import fs from 'fs';
import path from 'path';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('❌ DATABASE_URL ortam değişkeni tanımlı değil. Lütfen .env dosyasını kontrol edin.');
  process.exit(1);
}

const pool = new Pool({
  connectionString,
  connectionTimeoutMillis: 8000,
  ssl: false,
});

async function runMigration() {
  console.log('🚀 Remote PostgreSQL bağlantısı kuruluyor:', connectionString.replace(/:[^:@]+@/, ':****@'));

  const client = await pool.connect();
  try {
    console.log('✅ Bağlantı başarılı!');

    // 1. Tabloları oluştur
    console.log('📦 Tablolar oluşturuluyor...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS gym_app_state (
        id VARCHAR(50) PRIMARY KEY,
        data_json JSONB NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS logs (
        id SERIAL PRIMARY KEY,
        action VARCHAR(100) NOT NULL,
        role VARCHAR(50) NOT NULL,
        user_name VARCHAR(150) NOT NULL,
        branch_id VARCHAR(50) DEFAULT 'all',
        details TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS branches (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        code VARCHAR(50),
        city VARCHAR(100),
        address TEXT,
        phone VARCHAR(50),
        manager_name VARCHAR(150)
      );

      CREATE TABLE IF NOT EXISTS members (
        id VARCHAR(50) PRIMARY KEY,
        branch_id VARCHAR(50),
        full_name VARCHAR(150) NOT NULL,
        tc_no VARCHAR(20),
        phone VARCHAR(50),
        email VARCHAR(150)
      );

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
    `);
    console.log('✅ Tablolar oluşturuldu.');

    // 2. gym_data.json verisini oku
    const dataFilePath = path.join(process.cwd(), 'gym_data.json');
    let gymData: any = null;
    if (fs.existsSync(dataFilePath)) {
      const raw = fs.readFileSync(dataFilePath, 'utf-8');
      gymData = JSON.parse(raw);
      console.log('📄 gym_data.json okundu.');
    } else {
      console.log('⚠️ gym_data.json bulunamadı.');
      return;
    }

    // 3. gym_app_state içine kaydet
    const jsonStr = JSON.stringify(gymData);
    await client.query(
      `INSERT INTO gym_app_state (id, data_json, updated_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (id) 
       DO UPDATE SET data_json = EXCLUDED.data_json, updated_at = NOW();`,
      ['main_state', jsonStr]
    );
    console.log('🎉 Ana uygulama verisi (JSONB) PostgreSQL veritabanına başarıyla yazıldı!');

    // 4. İlişkisel tablolara aktar
    if (gymData.branches && Array.isArray(gymData.branches)) {
      for (const b of gymData.branches) {
        await client.query(
          `INSERT INTO branches (id, name, code, city, address, phone, manager_name)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name, code = EXCLUDED.code, city = EXCLUDED.city,
           address = EXCLUDED.address, phone = EXCLUDED.phone, manager_name = EXCLUDED.manager_name;`,
          [b.id, b.name, b.code || '', b.city || '', b.address || '', b.phone || '', b.managerName || '']
        );
      }
      console.log(`✅ ${gymData.branches.length} şube kaydedildi.`);
    }

    if (gymData.members && Array.isArray(gymData.members)) {
      for (const m of gymData.members) {
        await client.query(
          `INSERT INTO members (id, branch_id, full_name, tc_no, phone, email)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO UPDATE SET
           branch_id = EXCLUDED.branch_id, full_name = EXCLUDED.full_name,
           tc_no = EXCLUDED.tc_no, phone = EXCLUDED.phone, email = EXCLUDED.email;`,
          [m.id, m.branchId || '', m.fullName || '', m.tcNo || '', m.phone || '', m.email || '']
        );
      }
      console.log(`✅ ${gymData.members.length} üye/sporcu kaydedildi.`);
    }

    if (gymData.instructors && Array.isArray(gymData.instructors)) {
      for (const ins of gymData.instructors) {
        await client.query(
          `INSERT INTO instructors (id, branch_id, name, title, phone, email)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO UPDATE SET
           branch_id = EXCLUDED.branch_id, name = EXCLUDED.name,
           title = EXCLUDED.title, phone = EXCLUDED.phone, email = EXCLUDED.email;`,
          [ins.id, ins.branchId || '', ins.fullName || '', ins.title || '', ins.phone || '', ins.email || '']
        );
      }
      console.log(`✅ ${gymData.instructors.length} antrenör kaydedildi.`);
    }

    if (gymData.payments && Array.isArray(gymData.payments)) {
      for (const p of gymData.payments) {
        await client.query(
          `INSERT INTO payments (id, branch_id, member_id, member_name, total_amount, status)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO UPDATE SET
           branch_id = EXCLUDED.branch_id, member_id = EXCLUDED.member_id,
           member_name = EXCLUDED.member_name, total_amount = EXCLUDED.total_amount, status = EXCLUDED.status;`,
          [p.id, p.branchId || '', p.memberId || '', p.memberName || '', p.totalAmount || 0, p.status || 'pending']
        );
      }
      console.log(`✅ ${gymData.payments.length} ödeme kaydı kaydedildi.`);
    }

    console.log('✨ TÜM VERİLER MÜKEMMEL BİR ŞEKİLDE VERİTABANINIZA AKTARILDI!');
  } catch (err: any) {
    console.error('❌ Aktarım Hatası:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

runMigration();
