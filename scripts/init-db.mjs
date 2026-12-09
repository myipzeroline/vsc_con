import mysql from 'mysql2/promise';
import fs from 'node:fs/promises';
import {randomBytes,scryptSync} from 'node:crypto';
const db=await mysql.createConnection({host:process.env.DB_HOST,port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME,charset:'utf8mb4'});
const ddl=[
`CREATE TABLE IF NOT EXISTS vsc_settings (id VARCHAR(40) PRIMARY KEY,data LONGTEXT NOT NULL CHECK(JSON_VALID(data)),updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`,
`CREATE TABLE IF NOT EXISTS vsc_content (id VARCHAR(40) PRIMARY KEY,path VARCHAR(700) NOT NULL UNIQUE,title TEXT NOT NULL,category VARCHAR(20) NOT NULL,published BOOLEAN DEFAULT TRUE,sort_order INT DEFAULT 0,data LONGTEXT NOT NULL CHECK(JSON_VALID(data)),updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,INDEX category_published(category,published)) DEFAULT CHARSET=utf8mb4`,
`CREATE TABLE IF NOT EXISTS vsc_admins (id INT PRIMARY KEY AUTO_INCREMENT,email VARCHAR(190) NOT NULL UNIQUE,password_hash VARCHAR(256) NOT NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
`CREATE TABLE IF NOT EXISTS vsc_sessions (token_hash CHAR(64) PRIMARY KEY,admin_id INT NOT NULL,expires_at DATETIME NOT NULL,FOREIGN KEY(admin_id) REFERENCES vsc_admins(id) ON DELETE CASCADE)`,
`CREATE TABLE IF NOT EXISTS vsc_login_attempts (id CHAR(64) PRIMARY KEY,attempts INT NOT NULL DEFAULT 0,reset_at DATETIME NOT NULL)`,
`CREATE TABLE IF NOT EXISTS vsc_revisions (id BIGINT PRIMARY KEY AUTO_INCREMENT,entity_id VARCHAR(40) NOT NULL,data LONGTEXT NOT NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
`CREATE TABLE IF NOT EXISTS vsc_inquiries (id BIGINT PRIMARY KEY AUTO_INCREMENT,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,name VARCHAR(200) NOT NULL,phone VARCHAR(40) NOT NULL,line_id VARCHAR(100) NULL,work_type VARCHAR(40) NOT NULL,area VARCHAR(60) NULL,fill_height VARCHAR(20) NULL,location VARCHAR(300) NULL,timeline VARCHAR(60) NULL,message TEXT NULL,source_page VARCHAR(300) NULL,status VARCHAR(20) NOT NULL DEFAULT 'new',INDEX created (created_at)) DEFAULT CHARSET=utf8mb4`];
for(const q of ddl)await db.query(q);
await db.query('INSERT IGNORE INTO vsc_settings (id,data) VALUES (?,?)',['site',await fs.readFile('data/settings.json','utf8')]);
const imported=JSON.parse(await fs.readFile('data/imported.json','utf8'));
for(const r of imported)await db.query('INSERT IGNORE INTO vsc_content (id,path,title,category,published,sort_order,data) VALUES (?,?,?,?,?,?,?)',[r.id,r.path,r.title,r.category,1,r.sortOrder,JSON.stringify(r)]);
const [admins]=await db.query('SELECT id FROM vsc_admins LIMIT 1');
if(!admins.length){const password=randomBytes(18).toString('base64url'),salt=randomBytes(16).toString('hex');const hash=salt+':'+scryptSync(password,salt,64).toString('hex');const email='admin@vessuwanconstruction.com';await db.query('INSERT INTO vsc_admins (email,password_hash) VALUES (?,?)',[email,hash]);await fs.writeFile('.admin-credentials',`Admin URL: /admin\nEmail: ${email}\nPassword: ${password}\n`,{mode:0o600});console.log('Admin created. Credentials saved privately in .admin-credentials');}
console.log(`Database ready. ${imported.length} source pages imported (existing records preserved).`);await db.end();
