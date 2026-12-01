import {useEffect,useState} from 'react';
import {Notice,mensagemErro,dinheiro} from '../components/ui';
import {comercial} from '../services/comercial';
import type {Pagina,Perfil,Vendedor} from '../services/comercial';
import {ComercialPerfilForm,ComercialVendedorForm} from './ComercialCadastrosForm';
import {ComercialCredito} from './ComercialCredito';
import {ComercialClienteDetalhes} from './ComercialClienteDetalhes';
import {ComercialMetas} from './ComercialMetas';
export function ComercialCadastros({aba}:{aba:'clientes'|'vendedores'}){
 const [perfis,setPerfis]=useState<Pagina<Perfil>|null>(null),[vendedores,setVendedores]=useState<Pagina<Vendedor>|null>(null),[page,setPage]=useState(1),[busca,setBusca]=useState(''),[q,setQ]=useState(''),[rev,setRev]=useState(0),[loading,setLoading]=useState(false),[erro,setErro]=useState(''),[ok,setOk]=useState(''),[novo,setNovo]=useState(false),[perfil,setPerfil]=useState<Perfil>(),[vendedor,setVendedor]=useState<Vendedor>();
 useEffect(()=>{let live=true;setLoading(true);setErro('');setPerfis(null);setVendedores(null);const req=aba==='clientes'?comercial.clientes(page,q).then(v=>{if(live)setPerfis(v)}):comercial.vendedores(page,q).then(v=>{if(live)setVendedores(v)});req.catch(e=>{if(live)setErro(mensagemErro(e))}).finally(()=>{if(live)setLoading(false)});return()=>{live=false}},[aba,page,q,rev]);
 const [credito,setCredito]=useState<Perfil>();
 const [detalheCliente,setDetalheCliente]=useState<Perfil>();
 const [metas,setMetas]=useState<Vendedor>();
 const close=()=>{setNovo(false);setPerfil(undefined);setVendedor(undefined);setCredito(undefined);setDetalheCliente(undefined);setMetas(undefined)};
 const saved=()=>{close();setOk('Cadastro comercial salvo.');setRev(v=>v+1)};
 const p=aba==='clientes'?perfis:vendedores;
 const situacao=(ativo:boolean)=><span className={'fd-pill '+(ativo?'green':'neutral')}>{ativo?'Ativo':'Inativo'}</span>;
 return <section className="fd-panel fd-list"><Notice message={erro} onClose={()=>setErro('')}/><Notice message={ok} success onClose={()=>setOk('')}/><div className="fd-list-head"><div><h2>{aba==='clientes'?'Clientes B2B':'Vendedores'}</h2><small>{aba==='clientes'?'Condições comerciais e carteira de clientes.':'Funcionários vinculados à operação comercial.'}</small></div><div className="ca-actions"><button className="fd-secondary" disabled={loading} onClick={()=>setRev(v=>v+1)}>Atualizar</button><button className="fd-primary" onClick={()=>setNovo(true)}>{aba==='clientes'?'Novo perfil B2B':'Novo vendedor'}</button></div></div><form className="ca-search" onSubmit={e=>{e.preventDefault();setPage(1);setQ(busca)}}><label>Pesquisar por nome<input maxLength={120} value={busca} onChange={e=>setBusca(e.target.value)}/></label><button className="fd-secondary">Buscar</button></form>
 {loading?<p className="fd-empty">Carregando...</p>:<>{perfis&&<div className="fd-scroll"><table className="fd-table"><thead><tr>{['Cliente','Segmento','Tabela','Vendedor','Prazo','Pedido mínimo','Situação','Ação'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{perfis.itens.map(x=><tr key={x.id}><td><b>{x.cliente.nome}</b><small>Cód. {x.cliente.codigoCliente}</small></td><td>{x.segmento??'—'}</td><td>{x.tabela?.nome??'Sem tabela'}{x.tabela&&!x.tabela.ativo&&<small>Inativa</small>}</td><td>{x.vendedor?.funcionario.nome??'—'}</td><td>{x.prazoDias?x.prazoDias+' dias':'À vista'}</td><td>{dinheiro(x.pedidoMinimo)}</td><td>{situacao(x.ativo&&x.cliente.ativo)}</td><td><button className="fd-secondary" onClick={()=>setPerfil(x)}>Editar perfil</button> <button className="fd-secondary" onClick={()=>setCredito(x)}>Analisar crédito</button> <button className="fd-secondary" onClick={()=>setDetalheCliente(x)}>Endereços e histórico</button></td></tr>)}</tbody></table></div>}{vendedores&&<div className="fd-scroll"><table className="fd-table"><thead><tr>{['Vendedor','Território','Comissão cadastrada','Situação','Ação'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{vendedores.itens.map(x=><tr key={x.id}><td><b>{x.funcionario.nome}</b><small>Cód. {x.funcionario.codigo??'—'}</small></td><td>{x.territorio??'—'}</td><td>{Number(x.comissaoPercentual).toLocaleString('pt-BR')}%</td><td>{situacao(x.ativo&&x.funcionario.ativo)}</td><td><button className="fd-secondary" onClick={()=>setVendedor(x)}>Editar vendedor</button> <button className="fd-secondary" onClick={()=>setMetas(x)}>Metas e comissões</button></td></tr>)}</tbody></table></div>}{p&&!p.itens.length&&<p className="fd-empty">Nenhum cadastro encontrado.</p>}{p&&<div className="fd-pages"><span>{p.total} registros · Página {page}</span><div><button className="fd-secondary" disabled={page<=1} onClick={()=>setPage(v=>v-1)}>Anterior</button><button className="fd-secondary" disabled={page*p.limite>=p.total} onClick={()=>setPage(v=>v+1)}>Próxima</button></div></div>}</>}
 {detalheCliente&&<ComercialClienteDetalhes p={detalheCliente} onClose={()=>{close();setRev(x=>x+1)}}/>}
 {metas&&<ComercialMetas v={metas} onClose={close}/>}
 {credito&&<ComercialCredito p={credito} onClose={close} onSaved={saved}/>}
 {aba==='clientes'&&(novo||perfil)&&<ComercialPerfilForm p={perfil} onClose={close} onSaved={saved}/>}
 {aba==='vendedores'&&(novo||vendedor)&&<ComercialVendedorForm v={vendedor} onClose={close} onSaved={saved}/>}
 </section>
}
