import {Tags} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import {Notice} from '../components/ui';
import {ComercialTabelas} from './ComercialTabelas';
import './fiados-premium.css';
import './comercial-premium.css';
export function ComercialPage(){
 const {user}=useAuth();
 if(!['PROPRIETARIO','ADMINISTRADOR','GERENTE'].includes(user?.cargo??''))return <Notice message="Gestão comercial restrita aos gestores." />;
 return <div className="fd-page"><header className="fd-header"><span className="fd-header-icon"><Tags size={24}/></span><div className="fd-heading"><h1>Gestão Comercial</h1><p>Gerencie as condições comerciais da distribuidora.</p></div></header><ComercialTabelas/></div>;
}
