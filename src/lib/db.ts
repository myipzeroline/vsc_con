import 'server-only';
import mysql from 'mysql2/promise';
const globalDb=globalThis as unknown as {vscPool?:mysql.Pool};
export const db=globalDb.vscPool??mysql.createPool({host:process.env.DB_HOST,port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME,connectionLimit:8,connectTimeout:10000,charset:'utf8mb4', ...(process.env.DB_SSL_CA?{ssl:{ca:process.env.DB_SSL_CA,rejectUnauthorized:true}}:{})});
if(process.env.NODE_ENV!=='production')globalDb.vscPool=db;
