import {useRef,useState} from 'react';
import {Printer} from 'lucide-react';
import {dinheiro} from '../components/ui';
import {useAuth} from '../contexts/AuthContext';
import {imprimirDocumento} from '../services/impressao';
import type {Orcamento,Pedido,ItemNegociado} from '../services/pedidos-atacado';
type Props={orcamento:Orcamento;pedido?:never;deposito?:never}|{pedido:Pedido;orcamento?:never;deposito?:string};
const date=(s:string)=>s.slice(0,10).split('-').reverse().join('/');
const timestamp=(s:string)=>new Date(s).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'});
export function ComercialImpressao(props:Props){
 const {empresa}=useAuth(),root=useRef<HTMLDivElement>(null),[busy,setBusy]=useState(false);
 const o=props.orcamento,p=props.pedido,doc=o??p!;
 const itens:ItemNegociado[]=o?o.itens:(p?.itens??[]).map(i=>i.snapshot);
 const status=o?(o.status==='ABERTO'&&o.validadeAte.slice(0,10)<new Date(Date.now()-10800000).toISOString().slice(0,10)?'VENCIDO':o.status):(p?.status==='RESERVADO'&&p.reservaAte&&new Date(p.reservaAte).getTime()<=Date.now()?'RESERVA VENCIDA':p?.status);
 return <><button type="button" className="fd-secondary" disabled={busy||!itens.length} onClick={async()=>{if(!root.current||busy)return;setBusy(true);try{await imprimirDocumento(o?'orcamentoAtacado':'pedidoAtacado',root.current)}finally{setBusy(false)}}}><Printer size={15}/> {busy?'Preparando…':'Imprimir / salvar PDF'}</button><div style={{display:'none'}}><div ref={root}><header><h2>{empresa?.nomeFantasia??'Distribuidora'}</h2><h1>{o?'ORÇAMENTO COMERCIAL':'PEDIDO DE ATACADO'}</h1><p>DOCUMENTO NÃO FISCAL — NÃO COMPROVA PAGAMENTO</p></header><hr/><p>Referência: {doc.id}</p><p>Emitido em: {timestamp(doc.criadoEm)}</p><p>Revisão: {doc.revisao} · Situação: {status}</p><p>Cliente: <b>{doc.condicoes.clienteNome}</b></p><p data-print-option="operador">Vendedor: {doc.condicoes.vendedorNome??'Não vinculado'}</p><p data-print-option="endereco">Entrega: {doc.condicoes.enderecoEntrega??'Não informado'}</p><p>Pagamento: {doc.condicoes.pagamento==='PRAZO'?'A prazo — '+doc.condicoes.prazoDias+' dias':'À vista'}</p>{o&&<p>Validade: {date(o.validadeAte)}</p>}{p&&<><p>Orçamento de origem: {p.orcamentoId}</p><p>Valor a prazo: {dinheiro(p.valorPrazo)}</p>{p.status==='RESERVADO'&&<><p>Depósito: {props.deposito??p.depositoId??'—'}</p><p>Reserva até: {p.reservaAte?timestamp(p.reservaAte):'—'}</p></>}</>}<hr/><table><thead><tr><th>Produto / embalagem</th><th>Qtd.</th><th>Un.</th><th>Desc.</th><th>Total</th></tr></thead><tbody>{itens.map(i=><tr key={i.produtoId}><td>{i.produtoNome}<br/><small>{i.embalagemNome}</small></td><td>{i.quantidade}</td><td>{i.unidades}</td><td>{i.descontoPercentual}%</td><td>{dinheiro(i.total)}</td></tr>)}</tbody></table><hr/><h2>Total: {dinheiro(doc.total)}</h2>{o?.observacao&&<p className="whitespace-pre-wrap">Observações: {o.observacao}</p>}<p data-print-option="rodape">{o?'Sujeito à validade e confirmação das condições comerciais. Este documento não reserva mercadorias.':'Pedido comercial. A situação da reserva deve ser conferida no sistema.'}</p></div></div></>
}
