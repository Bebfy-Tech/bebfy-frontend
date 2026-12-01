import {Tags} from 'lucide-react';
import {useState} from 'react';
import {useAuth} from '../contexts/AuthContext';
import {Notice} from '../components/ui';
import {ComercialTabelas} from './ComercialTabelas';
import {ComercialCadastros} from './ComercialCadastros';
import {ComercialOrcamentos} from './ComercialOrcamentos';
import './fiados-premium.css';
import './comercial-premium.css';
type Aba='tabelas'|'clientes'|'vendedores'|'orcamentos';
export function ComercialPage(){
 const {user,modules}=useAuth();const [aba,setAba]=useState<Aba>('tabelas');
 if(!['PROPRIETARIO','ADMINISTRADOR','GERENTE'].includes(user?.cargo??''))return <Notice message="Gestão comercial restrita aos gestores." />;
 return <div className="fd-page"><header className="fd-header"><span className="fd-header-icon"><Tags size={24}/></span><div className="fd-heading"><h1>Gestão Comercial</h1><p>Gerencie as condições comerciais da distribuidora.</p></div></header><nav className="ca-actions" aria-label="Seções comerciais">{([['tabelas','Tabelas de preços'],['clientes','Clientes B2B'],['vendedores','Vendedores'],['orcamentos','Orçamentos']] as [Aba,string][]).filter(([v])=>v!=='orcamentos'||modules.PEDIDOS_ATACADO).map(([v,label])=><button key={v} className={aba===v?'fd-primary':'fd-secondary'} aria-pressed={aba===v} onClick={()=>setAba(v)}>{label}</button>)}</nav>{aba==='tabelas'?<ComercialTabelas/>:aba==='orcamentos'?(modules.PEDIDOS_ATACADO?<ComercialOrcamentos/>:<Notice message="Módulo de pedidos desativado."/>):<ComercialCadastros key={aba} aba={aba}/>}</div>;
}
