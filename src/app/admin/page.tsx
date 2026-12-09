import {getAdmin} from '@/lib/auth';
import {AdminPanel} from '@/components/admin-panel';
import {assistantEnabled} from '@/lib/assistant';
import {LoginForm} from '@/components/login-form';
import './legacy-base.css';
import './admin.css';
export const dynamic='force-dynamic';
export const metadata={title:'หลังบ้าน | Vessuwan Construction',robots:{index:false,follow:false}};
export default async function Admin(){const admin=await getAdmin();return admin?<AdminPanel email={admin.email} ai={assistantEnabled()}/>:<LoginForm/>;}
