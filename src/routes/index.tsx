import { ComodatosPage } from '../pages/ComodatosPage';
import { DepositosPage } from '../pages/DepositosPage';
import { FuncionariosPage } from '../pages/FuncionariosPage';
import { ComercialPage } from '../pages/ComercialPage';
import { PortalB2BAdminPage } from '../pages/PortalB2BAdminPage';
import { PortalB2BLoja } from '../pages/PortalB2BLoja';
import { AcertosAtacadoPage } from '../pages/AcertosAtacadoPage';
import { DevolucoesAtacadoPage } from '../pages/DevolucoesAtacadoPage';
import { EntregasAtacadoPage } from '../pages/EntregasAtacadoPage';
import { CargasAtacadoPage } from '../pages/CargasAtacadoPage';
import { FrotaAtacadoPage } from '../pages/FrotaAtacadoPage';
import { OperacaoAtacadoPage } from '../pages/OperacaoAtacadoPage';
import { ComprasPage } from '../pages/ComprasPage';
import { FornecedoresPage } from '../pages/FornecedoresPage';
import { UnidadesPage } from '../pages/UnidadesPage';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useParams } from 'react-router-dom';
import { PrivateRoute, ModuleRoute } from './PrivateRoute';
import { TenantBrandProvider } from '../contexts/TenantBrandContext';
import { validSlug } from '../services/tenantUrls';
import { AppShell } from '../components/AppShell';
import { LandingPage } from '../pages/LandingPage';
import { StoreLookup } from '../pages/StoreLookup';
import { Login } from '../pages/Login';
import { FirstAccess } from '../pages/FirstAccess';
import { RecuperarSenha } from '../pages/RecuperarSenha';
import { Dashboard } from '../pages/Dashboard';
import { PDV } from '../pages/PDV';
import { SaasAccess } from '../pages/SaasAccess';
import { SaasConsole } from '../pages/SaasConsole';
import { ProdutosPage } from '../pages/ProdutosPage';
import { CadastroPage } from '../pages/CadastroPage';
import { ClientesPage } from '../pages/ClientesPage';
import { EstoquePage } from '../pages/EstoquePage';
import { ImportarXmlPage } from '../pages/ImportarXmlPage';
import { AjudaPage } from '../pages/AjudaPage';
import { FiadosPage } from '../pages/FiadosPage';
import { VasilhamesPage } from '../pages/VasilhamesPage';
import { VendasPage } from '../pages/VendasPage';
import { CaixasPage } from '../pages/CaixasPage';
import { DeliveryPage } from '../pages/DeliveryPage';
import { CadastrosFinanceirosPage } from '../pages/CadastrosFinanceirosPage';
import { FinanceiroPage } from '../pages/FinanceiroPage';
import { RelatoriosPage } from '../pages/RelatoriosPage';
import { ConfiguracoesPage } from '../pages/ConfiguracoesPage';

function TenantGate() {
  const { tenant } = useParams();
  if (!tenant || !validSlug(tenant) || tenant !== tenant.toLowerCase()) {
    return <Navigate to="/" replace />;
  }
  return <TenantBrandProvider key={tenant} slug={tenant}><Outlet /></TenantBrandProvider>;
}
export const AppRoutes = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/acessar" element={<StoreLookup />} />
      <Route path="/SaaS/admin" element={<SaasAccess />} />
      <Route path="/SaaS/primeiro-acesso" element={<Navigate to="/SaaS/admin" replace />} />
      <Route element={<PrivateRoute saas />}>
        <Route path="/SaaS/painel" element={<SaasConsole />} />
      </Route>
      <Route path="/:tenant" element={<TenantGate />}>
        <Route index element={<Login />} />
        <Route path="loja" element={<PortalB2BLoja />} />
        <Route path="primeiro-acesso" element={<FirstAccess />} />
        <Route path="recuperar-senha" element={<RecuperarSenha />} />
        <Route element={<PrivateRoute />}>
          <Route element={<AppShell />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route element={<ModuleRoute modulo="CAIXA_PDV" />}><Route path="pdv" element={<PDV />} /></Route>
            <Route element={<ModuleRoute modulo="CAIXA_PDV" />}><Route path="vendas" element={<VendasPage />} /></Route>
            <Route element={<ModuleRoute modulo="CAIXA_PDV" />}><Route path="caixas" element={<CaixasPage />} /></Route>
            <Route element={<ModuleRoute modulo="ENTREGAS_DELIVERY" />}><Route path="delivery" element={<DeliveryPage />} /></Route>
            <Route path="produtos" element={<ProdutosPage />} />
            <Route path="unidades-medida" element={<UnidadesPage />} />
            <Route path="categorias" element={<CadastroPage key="categorias" resource="categorias" />} />
            <Route element={<ModuleRoute modulo="ESTOQUE_LOTES" />}><Route path="lotes" element={<CadastroPage key="lotes" resource="lotes" />} /></Route>
            <Route element={<ModuleRoute modulo="COMPRAS_FORNECEDORES" />}><Route path="fornecedores" element={<FornecedoresPage />} /></Route>
            <Route element={<ModuleRoute modulo="TABELA_PRECO_VOLUME" />}><Route path="comercial" element={<ComercialPage />} /></Route>
            <Route element={<ModuleRoute modulo="PORTAL_B2B" />}><Route path="portal-b2b" element={<PortalB2BAdminPage />} /></Route>
            <Route element={<ModuleRoute modulo="PEDIDOS_ATACADO" />}><Route path="operacao-atacado" element={<OperacaoAtacadoPage />} /></Route>
            <Route element={<ModuleRoute modulo="PEDIDOS_ATACADO" />}><Route path="devolucoes-atacado" element={<DevolucoesAtacadoPage />} /></Route>
            <Route element={<ModuleRoute modulo="ROTAS_CAMINHOES" />}><Route path="frota-atacado" element={<FrotaAtacadoPage />} /><Route path="cargas-atacado" element={<CargasAtacadoPage />} /><Route path="entregas-atacado" element={<EntregasAtacadoPage />} /><Route path="acertos-atacado" element={<AcertosAtacadoPage />} /></Route>
            <Route element={<ModuleRoute modulo="COMODATO_EQUIPAMENTOS" />}><Route path="comodatos" element={<ComodatosPage />} /></Route>
            <Route path="clientes" element={<ClientesPage />} />
            <Route path="funcionarios" element={<FuncionariosPage />} />
            <Route path="estoque" element={<EstoquePage />} />
            <Route element={<ModuleRoute modulo="MULTI_DEPOSITOS" />}><Route path="depositos" element={<DepositosPage />} /></Route>
            <Route element={<ModuleRoute modulo="COMPRAS_FORNECEDORES" />}><Route path="compras" element={<ComprasPage />} /></Route>
            <Route element={<ModuleRoute modulo="COMPRAS_FORNECEDORES" />}><Route path="estoque/importar-xml" element={<ImportarXmlPage />} /></Route>
            <Route element={<ModuleRoute modulo="FIADOS" />}><Route path="fiados" element={<FiadosPage />} /></Route>
            <Route element={<ModuleRoute modulo="VASILHAMES_RETORNAVEIS" />}><Route path="vasilhames" element={<VasilhamesPage />} /></Route>
            <Route path="financeiro" element={<FinanceiroPage />} />
            <Route path="financeiro/cadastros" element={<CadastrosFinanceirosPage />} />
            <Route element={<ModuleRoute modulo="RELATORIOS_AVANCADOS" />}><Route path="relatorios" element={<RelatoriosPage />} /></Route>
            <Route path="configuracoes" element={<ConfiguracoesPage />} />
            <Route path="ajuda" element={<AjudaPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </BrowserRouter>
);