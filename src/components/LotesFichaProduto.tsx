import {useEffect,useState} from 'react';
import {ChevronLeft,ChevronRight,RefreshCcw} from 'lucide-react';
import {api} from '../services/api';
import {dateOnly,lotStatus,lotLabels} from '../services/lotDates';
import {mensagemErro,Notice} from './ui';

type Lote={id:number;numeroLote:string|null;quantidade:number;avariada:number;quarentena:number;dataVencimento:string|null;criadoEm:string;fornecedor:string|null;deposito:string|null};
export function LotesFichaProduto({produtoId,unidade,multiDepositos}:{produtoId:string;unidade:string;multiDepositos:boolean}){
 const [rows,setRows]=useState<Lote[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[rev,setRev]=useState(0);
 const [filtro,setFiltro]=useState('todos'),[busca,setBusca]=useState(''),[page,setPage]=useState(1);
 useEffect(()=>{let live=true;setLoading(true);setRows([]);setError('');api.get<Lote[]>('/lotes/produto/'+encodeURIComponent(produtoId)).then(r=>{if(live)setRows(r.data)}).catch(e=>{if(live)setError(mensagemErro(e))}).finally(()=>{if(live)setLoading(false)});return()=>{live=false};},[produtoId,rev]);
 const filtered=rows.filter(l=>(filtro==='todos'||lotStatus(l)===filtro)&&[l.numeroLote,l.fornecedor,l.deposito].some(v=>String(v??'').toLocaleLowerCase('pt-BR').includes(busca.trim().toLocaleLowerCase('pt-BR'))));
 const pages=Math.max(1,Math.ceil(filtered.length/6)),current=Math.min(page,pages);
 const total=rows.reduce((n,l)=>n+l.quantidade,0);
 return <section className="bp-lotes-ficha" aria-label="Consulta de lotes"><div className="bp-lotes-toolbar"><h3>Lotes cadastrados</h3><button type="button" className="bp-secondary" onClick={()=>setRev(n=>n+1)} disabled={loading}><RefreshCcw size={15}/> Atualizar lotes</button></div>
 <Notice message={error}/>{loading?<p>Carregando lotes...</p>:!error&&<><p className="bp-note">{rows.length} lotes consultados · {total.toLocaleString('pt-BR')} {unidade} em lotes. O saldo físico total pode incluir mercadoria sem lote; reservas não são deduzidas nesta lista.</p>
 <div className="bp-lotes-toolbar"><label className="bp-field"><span>Buscar lote ou fornecedor</span><input value={busca} onChange={e=>{setBusca(e.target.value);setPage(1)}} placeholder="Lote, fornecedor ou depósito"/></label><label className="bp-field"><span>Validade</span><select value={filtro} onChange={e=>{setFiltro(e.target.value);setPage(1)}}><option value="todos">Todos</option>{Object.entries(lotLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></div>
 <div className="bp-table-wrap"><table aria-label="Lotes do produto"><thead><tr><th>Lote</th><th>Fornecedor da compra</th>{multiDepositos&&<th>Depósito</th>}<th>Entrada</th><th>Validade</th><th>Qtd. física</th><th>Avaria / quarentena</th><th>Situação</th></tr></thead><tbody>{filtered.slice((current-1)*6,current*6).map(l=><tr key={l.id}><td>{l.numeroLote||'—'}</td><td>{l.fornecedor||'Não informado'}</td>{multiDepositos&&<td>{l.deposito||'—'}</td>}<td>{dateOnly(l.criadoEm)}</td><td>{dateOnly(l.dataVencimento)}</td><td>{l.quantidade} {unidade}</td><td>{l.avariada} / {l.quarentena}</td><td><span className={'bf-lot-status '+lotStatus(l)}>{lotLabels[lotStatus(l)]}</span></td></tr>)}</tbody></table></div>
 {!filtered.length&&<p className="bp-note">{rows.length?'Nenhum lote corresponde ao filtro.':'Nenhum lote cadastrado ou autorizado para consulta.'}</p>}
 <div className="bp-pagination"><span>{filtered.length} registro(s) · Página {current} de {pages}</span><div><button type="button" className="bp-secondary" disabled={current<=1} onClick={()=>setPage(current-1)} aria-label="Página anterior de lotes"><ChevronLeft size={17}/></button><button type="button" className="bp-secondary" disabled={current>=pages} onClick={()=>setPage(current+1)} aria-label="Próxima página de lotes"><ChevronRight size={17}/></button></div></div></>}</section>;
}
