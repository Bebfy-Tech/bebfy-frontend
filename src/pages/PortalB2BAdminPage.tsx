import {PortalB2BCupons} from './PortalB2BCupons';
import {PortalB2BCombos} from './PortalB2BCombos';
import {PortalB2BPromocoes} from './PortalB2BPromocoes';
import {useEffect,useRef,useState} from 'react';
import {Store,Search,RefreshCw,ChevronLeft,ChevronRight,ShieldCheck,UserRound} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import {Modal,Notice,mensagemErro} from '../components/ui';
import {portalAdmin} from '../services/portal-b2b-admin';
import type {CompradorPortal,CompradoresPagina,SituacaoComprador} from '../services/portal-b2b-admin';
import {comercial} from '../services/comercial';
import type {Pagina,Perfil} from '../services/comercial';
import './fiados-premium.css';
import './portal-b2b-admin.css';
import {PortalB2BVitrine} from './PortalB2BVitrine';
import {PortalB2BEstudio} from './PortalB2BEstudio';
import {PortalB2BEntrega} from './PortalB2BEntrega';
const rotulos:Record<SituacaoComprador,string>={PENDENTE:'Pendente',ATIVO:'Ativo',BLOQUEADO:'Bloqueado'};
type Acao='aprovar'|'bloquear'|'financeiro';
function Compradores(){
 const [pagina,setPagina]=useState(1),[busca,setBusca]=useState(''),[q,setQ]=useState(''),[situacao,setSituacao]=useState<SituacaoComprador|''>(''),[refresh,setRefresh]=useState(0);
 const [dados,setDados]=useState<CompradoresPagina>(),[loading,setLoading]=useState(true),[erro,setErro]=useState(''),[ok,setOk]=useState('');
 const [selecionado,setSelecionado]=useState<CompradorPortal>(),[acao,setAcao]=useState<Acao>('aprovar'),[busy,setBusy]=useState(false),[modalErro,setModalErro]=useState('');
 const [perfilBusca,setPerfilBusca]=useState(''),[perfilQ,setPerfilQ]=useState(''),[perfilPagina,setPerfilPagina]=useState(1),[perfis,setPerfis]=useState<Pagina<Perfil>>(),[perfil,setPerfil]=useState<Perfil>(),[perfilLoading,setPerfilLoading]=useState(false);
 const ativo=useRef(false),lock=useRef(false);
 useEffect(()=>{ativo.current=true;return()=>{ativo.current=false}},[]);
 useEffect(()=>{
  const ac=new AbortController();setLoading(true);setDados(undefined);setErro('');
  portalAdmin.compradores(pagina,q,situacao,ac.signal).then(r=>{
   if(ac.signal.aborted)return;
   if(pagina>1&&r.itens.length===0&&r.total<=(pagina-1)*r.limite){setPagina(Math.max(1,Math.ceil(r.total/r.limite)));return}
   setDados(r);
  }).catch(e=>{if(!ac.signal.aborted)setErro(mensagemErro(e))}).finally(()=>{if(!ac.signal.aborted)setLoading(false)});
  return()=>ac.abort();
 },[pagina,q,situacao,refresh]);
 useEffect(()=>{
  if(!selecionado||acao!=='aprovar')return;
  let live=true;setPerfilLoading(true);setPerfis(undefined);
  comercial.clientes(perfilPagina,perfilQ).then(r=>{if(live)setPerfis(r)}).catch(e=>{if(live)setModalErro(mensagemErro(e))}).finally(()=>{if(live)setPerfilLoading(false)});
  return()=>{live=false};
 },[selecionado,acao,perfilPagina,perfilQ]);
 function abrir(c:CompradorPortal,a:Acao){setSelecionado(c);setAcao(a);setModalErro('');setPerfil(undefined);setPerfilBusca('');setPerfilQ('');setPerfilPagina(1);setPerfis(undefined);setOk('')}
 async function confirmar(){
  if(!selecionado||lock.current||acao==='aprovar'&&!perfil)return;
  lock.current=true;setBusy(true);setModalErro('');
  try{
   if(acao==='aprovar')await portalAdmin.aprovar(selecionado,perfil!.id);
   else if(acao==='bloquear')await portalAdmin.bloquear(selecionado);
   else await portalAdmin.financeiro(selecionado,!selecionado.consultaFinanceira);
   if(ativo.current){setSelecionado(undefined);setOk('Alteração registrada com sucesso.');setRefresh(r=>r+1)}
  }catch(e){if(ativo.current){setModalErro(mensagemErro(e));setRefresh(r=>r+1)}}finally{lock.current=false;if(ativo.current)setBusy(false)}
 }
 const titulo=acao==='aprovar'?'Aprovar comprador':acao==='bloquear'?'Bloquear acesso':selecionado?.consultaFinanceira?'Revogar consulta financeira':'Autorizar consulta financeira';
 return <>
  <div className="pb-actions"><button type="button" className="fd-secondary" disabled={loading||busy} onClick={()=>setRefresh(r=>r+1)}><RefreshCw size={15}/> Atualizar compradores</button></div>
  <Notice message={erro} onClose={()=>setErro('')}/><Notice message={ok} success onClose={()=>setOk('')}/>
  <section className="fd-panel pb-panel"><div className="pb-heading"><div><h2>Compradores e acessos</h2><p>Vincule cada conta a um cliente comercial existente.</p></div><ShieldCheck size={20}/></div>
  {dados&&<div className="pb-summary" aria-label="Resumo de compradores">{Object.entries(dados.resumo).map(([k,v])=><span key={k}>{k==='pendentes'?'Pendentes':k==='ativos'?'Ativos':'Bloqueados'} <b>{v}</b></span>)}</div>}
  <form className="pb-filters fd-form" onSubmit={e=>{e.preventDefault();setPagina(1);setQ(busca.trim())}}>
   <label>Pesquisar<div className="fd-search"><Search size={16}/><input aria-label="Nome ou e-mail do comprador" value={busca} maxLength={160} onChange={e=>setBusca(e.target.value)} placeholder="Nome ou e-mail"/></div></label>
   <label>Situação<select value={situacao} onChange={e=>{setSituacao(e.target.value as SituacaoComprador|'');setPagina(1)}}><option value="">Todas</option>{Object.entries(rotulos).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
   <button className="fd-secondary">Pesquisar</button>
  </form>
  {loading?<p role="status" className="pb-empty">Consultando compradores...</p>:dados?<><div className="pb-scroll"><table className="pb-table"><thead><tr>{['Comprador','Cliente vinculado','Situação','Financeiro','Ações'].map(v=><th key={v} scope="col">{v}</th>)}</tr></thead><tbody>{dados.itens.map(c=><tr key={c.id}><td><strong>{c.nome}</strong><small>{c.email}</small>{c.nomeComercial&&<small>{c.nomeComercial}</small>}</td><td>{c.perfil?.cliente.nome??'Não vinculado'}</td><td><span className={'pb-state pb-'+c.situacao.toLowerCase()}>{rotulos[c.situacao]}</span><small>{c.emailConfirmadoEm?'E-mail confirmado':'E-mail não confirmado'}</small></td><td>{c.consultaFinanceira?'Autorizado':'Não autorizado'}</td><td><div className="pb-actions">{c.situacao==='PENDENTE'&&<button type="button" className="fd-primary" disabled={!c.emailConfirmadoEm||busy} onClick={()=>abrir(c,'aprovar')}>Aprovar</button>}{c.situacao==='ATIVO'&&<button type="button" className="fd-secondary" disabled={busy} onClick={()=>abrir(c,'financeiro')}>Permissão financeira</button>}{c.situacao!=='BLOQUEADO'&&<button type="button" className="fd-secondary" disabled={busy} onClick={()=>abrir(c,'bloquear')}>Bloquear</button>}</div></td></tr>)}</tbody></table></div>{!dados.itens.length&&<p className="pb-empty">Nenhum comprador encontrado.</p>}
  <div className="pb-pagination"><span>{dados.total} compradores · Página {pagina} de {Math.max(1,Math.ceil(dados.total/dados.limite))}</span><button type="button" className="fd-secondary" aria-label="Página anterior" disabled={pagina<=1} onClick={()=>setPagina(p=>p-1)}><ChevronLeft size={16}/></button><button type="button" className="fd-secondary" aria-label="Próxima página" disabled={pagina*dados.limite>=dados.total} onClick={()=>setPagina(p=>p+1)}><ChevronRight size={16}/></button></div></>:null}</section>
  {selecionado&&<Modal title={titulo} busy={busy} onClose={()=>setSelecionado(undefined)} wide={acao==='aprovar'}><div className="pb-dialog fd-form"><div className="pb-person"><UserRound size={20}/><div><strong>{selecionado.nome}</strong><small>{selecionado.email}</small></div></div><Notice message={modalErro} onClose={()=>setModalErro('')}/>
  {acao==='aprovar'?<><p>Selecione um perfil comercial ativo com tabela de preços. A aprovação não cria outro cadastro de cliente.</p><form className="pb-filters" onSubmit={e=>{e.preventDefault();setPerfilPagina(1);setPerfilQ(perfilBusca.trim())}}><label>Buscar cliente<input value={perfilBusca} onChange={e=>setPerfilBusca(e.target.value)} maxLength={160}/></label><button type="submit" className="fd-secondary">Buscar</button></form>{perfilLoading?<p role="status">Consultando clientes...</p>:<div className="pb-profiles">{perfis?.itens.map(p=><label className="pb-profile" key={p.id}><input type="radio" name="perfil-b2b" checked={perfil?.id===p.id} disabled={busy||!p.ativo||!p.cliente.ativo||!p.tabela?.ativo} onChange={()=>setPerfil(p)}/><span><strong>{p.cliente.nome}</strong><small>{p.tabela?.nome??'Sem tabela'} · {p.ativo&&p.cliente.ativo&&p.tabela?.ativo?'Ativo':'Indisponível'}</small></span></label>)}{perfis?.itens.length===0&&<p>Nenhum perfil comercial encontrado.</p>}</div>}<div className="pb-pagination"><span>Selecionado: {perfil?.cliente.nome??'Nenhum'}</span><button type="button" className="fd-secondary" disabled={busy||perfilLoading||perfilPagina<=1} onClick={()=>setPerfilPagina(p=>p-1)}><ChevronLeft size={16}/> Anterior</button><button type="button" className="fd-secondary" disabled={busy||perfilLoading||!perfis||perfilPagina*perfis.limite>=perfis.total} onClick={()=>setPerfilPagina(p=>p+1)}>Próxima <ChevronRight size={16}/></button></div></>:acao==='bloquear'?<p>O comprador perderá o acesso ao portal e suas sessões serão revogadas. O cadastro comercial e o histórico permanecerão preservados.</p>:<p>{selecionado.consultaFinanceira?'Revogue o acesso consolidado ao financeiro e aos retornáveis deste cliente.':'Autorize este comprador a consultar o crédito, títulos, pagamentos e retornáveis do cliente vinculado.'}</p>}
  <div className="pb-actions pb-confirm"><button type="button" className="fd-secondary" disabled={busy} onClick={()=>setSelecionado(undefined)}>Voltar</button><button type="button" className="fd-primary" disabled={busy||acao==='aprovar'&&!perfil} onClick={()=>void confirmar()}>{busy?'Salvando...':titulo}</button></div></div></Modal>}
 </>
}
function PortalWorkspace(){
 type Aba="compradores"|"vitrine"|"estudio"|"entrega"|"promocoes"|"combos"|"cupons";
 const [aba,setAba]=useState<Aba>("compradores"),[dirty,setDirty]=useState(false),[busy,setBusy]=useState(false);
 function abrir(a:Aba){if(a===aba||busy)return;if(dirty&&!window.confirm('Sair sem salvar as alterações locais?'))return;setDirty(false);setAba(a)}
 return <div className="fd-page pb-admin"><header className="fd-header"><span className="fd-header-icon"><Store size={23}/></span><div className="fd-heading"><h1>Portal B2B</h1><p>Gerencie sua loja virtual e seus compradores.</p></div></header><nav className="fd-tabs pb-nav" aria-label="Gestão do portal">{([{a:'compradores',n:'Compradores e acessos'},{a:'vitrine',n:'Vitrine digital'},{a:'estudio',n:'Personalização'},{a:'entrega',n:'Entrega e retirada'},{a:'promocoes',n:'Promoções'},{a:'combos',n:'Combos'},{a:'cupons',n:'Cupons'}] as const).map(({a,n})=><button key={a} type="button" disabled={busy} aria-pressed={aba===a} onClick={()=>abrir(a)}>{n}</button>)}</nav>{aba==="compradores"?<Compradores/>:aba==="vitrine"?<PortalB2BVitrine/>:aba==="estudio"?<PortalB2BEstudio onDirty={setDirty} onBusy={setBusy}/>:aba==="entrega"?<PortalB2BEntrega onDirty={setDirty} onBusy={setBusy}/>:aba==="promocoes"?<PortalB2BPromocoes onBusy={setBusy}/>:aba==="combos"?<PortalB2BCombos onBusy={setBusy} onDirty={setDirty}/>:<PortalB2BCupons onBusy={setBusy} onDirty={setDirty}/>}</div>
}
export function PortalB2BAdminPage(){
 const {user,empresa,modules,modulesStatus}=useAuth();
 if(modulesStatus!=='ready'||modules.PORTAL_B2B!==true||!['PROPRIETARIO','ADMINISTRADOR','GERENTE'].includes(user?.cargo??'')||!empresa||!user)return <Notice message="Portal B2B indisponível para este perfil ou módulo."/>; 
 return <PortalWorkspace key={empresa.id+':'+user.id}/>;
}
