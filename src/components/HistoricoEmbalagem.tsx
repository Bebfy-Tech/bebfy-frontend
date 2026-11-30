import {useEffect,useState} from 'react';
import {api} from '../services/api';
import {dinheiro,mensagemErro,Notice,Modal} from './ui';
type Snapshot=Record<string,string|number|boolean|null>;
type Evento={id:string;acao:string;anterior:Snapshot|null;novo:Snapshot;funcionarioNome:string|null;criadoEm:string};
type Pagina={total:number;pagina:number;limite:number;itens:Evento[]};
const labels:Record<string,string>={nome:'Nome',codigoBarras:'Código de barras',fatorConversao:'Unidades por embalagem',precoVenda:'Preço',ativo:'Ativa',pesoGramas:'Peso (g)',larguraMm:'Largura (mm)',alturaMm:'Altura (mm)',comprimentoMm:'Comprimento (mm)'};
const acoes:Record<string,string>={BASE_MIGRACAO:'Estado inicial conhecido',CADASTRO:'Cadastro',EDICAO:'Alteração',INATIVACAO:'Inativação',REATIVACAO:'Reativação'};
const valor=(k:string,v:Snapshot[string]|undefined)=>v==null?'—':k==='precoVenda'?dinheiro(v):typeof v==='boolean'?v?'Sim':'Não':String(v);
export function HistoricoEmbalagem({url,nome,onClose}:{url:string;nome:string;onClose:()=>void}){
 const [pagina,setPagina]=useState(1),[dados,setDados]=useState<Pagina|null>(null),[erro,setErro]=useState(''),[loading,setLoading]=useState(true);
 useEffect(()=>{let live=true;setLoading(true);setErro('');setDados(null);api.get<Pagina>(url+'/historico',{params:{pagina}}).then(r=>{if(live)setDados(r.data)}).catch(e=>{if(live)setErro(mensagemErro(e))}).finally(()=>{if(live)setLoading(false)});return()=>{live=false}},[url,pagina]);
 return <Modal title={'Histórico — '+nome} onClose={onClose} wide><Notice message={erro}/>{loading?<p role="status">Consultando histórico...</p>:<><p className="bp-note">{dados?.total??0} registros. Alterações anteriores à migração não são reconstruídas.</p><div className="bp-price-rows">{dados?.itens.map(e=><article className="bp-price-row" key={e.id}><div className="bp-price-tools"><strong>{acoes[e.acao]??e.acao}</strong><small>{new Date(e.criadoEm).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})}</small></div>{Object.keys(labels).filter(k=>!e.anterior||e.anterior[k]!==e.novo[k]).map(k=><div key={k}><small>{labels[k]}</small><div className="bp-price-values"><span>{valor(k,e.anterior?.[k])}</span><span>→</span><strong>{valor(k,e.novo[k])}</strong></div></div>)}<small>{e.funcionarioNome??'Operador não registrado'}</small></article>)}</div><div className="bp-price-tools"><button type="button" className="bp-secondary" disabled={pagina<=1} onClick={()=>setPagina(p=>p-1)}>Anterior</button><small>Página {dados?.pagina??pagina}</small><button type="button" className="bp-secondary" disabled={!dados||dados.pagina*dados.limite>=dados.total} onClick={()=>setPagina(p=>p+1)}>Próxima</button></div></>}</Modal>
}
