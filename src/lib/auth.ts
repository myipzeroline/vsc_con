import 'server-only';
import {cookies} from 'next/headers';
import {createHash,randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
import type {RowDataPacket} from 'mysql2';
import {db} from './db';
export const cookieName='vsc_session';
export const tokenHash=(s:string)=>createHash('sha256').update(s).digest('hex');
export function hashPassword(p:string){const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(p,salt,64).toString('hex');}
export function verifyPassword(p:string,stored:string){try{const [salt,hash]=stored.split(':');const actual=Buffer.from(hash,'hex'),expected=scryptSync(p,salt,64);return actual.length===expected.length&&timingSafeEqual(actual,expected);}catch{return false;}}
export async function getAdmin(){const token=(await cookies()).get(cookieName)?.value;if(!token)return null;const [rows]=await db.query<RowDataPacket[]>('SELECT a.id,a.email FROM vsc_sessions s JOIN vsc_admins a ON a.id=s.admin_id WHERE s.token_hash=? AND s.expires_at>NOW()',[tokenHash(token)]);return rows[0] as {id:number;email:string}|undefined;}
export async function createSession(adminId:number){const token=randomBytes(32).toString('hex');await db.query('DELETE FROM vsc_sessions WHERE expires_at<NOW()');await db.query('INSERT INTO vsc_sessions (token_hash,admin_id,expires_at) VALUES (?,?,DATE_ADD(NOW(),INTERVAL 8 HOUR))',[tokenHash(token),adminId]);(await cookies()).set(cookieName,token,{httpOnly:true,secure:process.env.SITE_URL?.startsWith('https://')||false,sameSite:'strict',path:'/',maxAge:28800});}
export async function logout(){const jar=await cookies();const token=jar.get(cookieName)?.value;if(token)await db.query('DELETE FROM vsc_sessions WHERE token_hash=?',[tokenHash(token)]);jar.delete(cookieName);}
export function sameOrigin(request:Request){const origin=request.headers.get('origin');return !!origin&&origin===new URL(process.env.SITE_URL||request.url).origin;}
