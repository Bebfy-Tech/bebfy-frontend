import type { NomeModulo } from './saas';

/** The server returns effective entitlements; missing paid modules are denied. */
export type TenantModules = Partial<Record<NomeModulo, boolean>>;

export const routeModules: Record<string, NomeModulo> = {
  '/pdv': 'CAIXA_PDV',
  '/vendas': 'CAIXA_PDV',
  '/caixas': 'CAIXA_PDV',
  '/delivery': 'ENTREGAS_DELIVERY',
  '/lotes': 'ESTOQUE_LOTES',
  '/depositos': 'MULTI_DEPOSITOS',
  '/estoque/importar-xml': 'COMPRAS_FORNECEDORES',
  '/fornecedores': 'COMPRAS_FORNECEDORES',
  '/compras': 'COMPRAS_FORNECEDORES',
  '/comodatos': 'COMODATO_EQUIPAMENTOS',
  '/comercial': 'TABELA_PRECO_VOLUME',
  '/portal-b2b': 'PORTAL_B2B',
  '/operacao-atacado': 'PEDIDOS_ATACADO',
  '/frota-atacado': 'ROTAS_CAMINHOES',
  '/cargas-atacado': 'ROTAS_CAMINHOES',
  '/entregas-atacado': 'ROTAS_CAMINHOES',
  '/devolucoes-atacado': 'ROTAS_CAMINHOES',
  '/acertos-atacado': 'ROTAS_CAMINHOES',
  '/fiados': 'FIADOS',
  '/vasilhames': 'VASILHAMES_RETORNAVEIS',
  '/relatorios': 'RELATORIOS_AVANCADOS',
};

export const hasModule = (modules: TenantModules, required?: NomeModulo) =>
  !required || modules[required] === true;
