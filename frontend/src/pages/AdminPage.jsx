import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import ThemeToggle from '../components/ThemeToggle.jsx';
import UserMenu from '../components/UserMenu.jsx';
import AdminSidebar from '../components/admin/AdminSidebar.jsx';
import NewTenantDrawer from '../components/admin/NewTenantDrawer.jsx';
import { AdminTicketDrawer, ShiftAuditDrawer } from '../components/admin/OperationDrawers.jsx';
import ProductDrawer from '../components/admin/ProductDrawer.jsx';
import {
  InviteMemberDrawer,
  MemberDetailDrawer,
  RoleDrawer,
} from '../components/admin/TeamDrawers.jsx';
import {
  INITIAL_ADMIN_PRODUCTS,
  INITIAL_ADMIN_SALES,
  INITIAL_ADMIN_SHIFTS,
  INITIAL_MEMBERS,
  INITIAL_ROLES,
  INITIAL_TENANTS,
  slugifyTenant,
} from '../data/adminData.js';
import { useAuth } from '../hooks/useAuth.js';
import { createTenantRequest } from '../services/tenants.service.js';

const ALL_NAV_ITEMS = [
  {
    id: 'overview',
    to: '/app/admin',
    end: true,
    label: 'Panel operativo',
    subtitle: 'Vista del día, turnos activos y alertas inmediatas',
    icon: 'dashboard',
    check: ({ canAny }) => canAny(['reports.view', 'pos.view_sales', 'products.view']),
  },
  {
    id: 'productos',
    to: '/app/admin/productos',
    label: 'Catálogo y stock',
    subtitle: 'Productos, presentaciones y movimientos de inventario',
    icon: 'inventory_2',
    check: ({ can }) => can('products.view'),
  },
  {
    id: 'equipo',
    to: '/app/admin/equipo',
    label: 'Equipo y permisos',
    subtitle: 'Miembros, roles y excepciones granulares por usuario',
    icon: 'manage_accounts',
    check: ({ can }) => can('users.view') || can('users.manage'),
  },
  {
    id: 'operacion',
    to: '/app/admin/operacion',
    label: 'Cajas y ventas',
    subtitle: 'Historial de comprobantes, turnos y arqueos de caja',
    icon: 'receipt_long',
    check: ({ canAny }) => canAny(['pos.view_sales', 'reports.view']),
  },
  {
    id: 'reportes',
    to: '/app/admin/reportes',
    label: 'Reportes',
    subtitle: 'Rendimiento comercial y control operativo por cajero',
    icon: 'analytics',
    check: ({ can }) => can('reports.view'),
  },
  {
    id: 'configuracion',
    to: '/app/admin/configuracion',
    label: 'Configuración',
    subtitle: 'Identidad comercial, datos fiscales y parámetros del POS',
    icon: 'tune',
    check: ({ isOwner, roles }) => isOwner || roles.includes('admin'),
  },
];

function buildInitialTenants(authTenant) {
  if (!authTenant?.name) return INITIAL_TENANTS.map((t) => ({ ...t }));
  const base = INITIAL_TENANTS.map((t) => ({ ...t }));
  const exists = base.some(
    (t) => t.slug === authTenant.slug || t.name.toLowerCase() === authTenant.name.toLowerCase(),
  );
  if (exists) return base;
  return [
    {
      id: authTenant.publicId || authTenant.slug || slugifyTenant(authTenant.name),
      name: authTenant.name,
      legalName: authTenant.name,
      slug: authTenant.slug || slugifyTenant(authTenant.name),
      taxId: authTenant.taxId || '',
      phone: '',
      address: '',
      currency: 'DOP',
      timezone: 'America/Santo_Domingo',
      taxRate: '18.00',
      folioPrefix: '#T-',
      openingFund: '1500.00',
      plan: 'pro',
      status: authTenant.status || 'active',
      type: authTenant.type || 'business',
    },
    ...base,
  ];
}

/**
 * TurboPOS multi-tenant administrative backoffice shell under /app/admin/*.
 */
export default function AdminPage() {
  const { user, tenant: authTenant, roles, isOwner, can, canAny } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth <= 1100,
  );

  // Backoffice state (demo-backed until backend operational APIs are connected)
  const [tenants, setTenants] = useState(() => buildInitialTenants(authTenant));
  const [activeTenantId, setActiveTenantId] = useState(() => buildInitialTenants(authTenant)[0].id);
  const [members, setMembers] = useState(() =>
    INITIAL_MEMBERS.map((m) => ({ ...m, overrides: { ...m.overrides } })),
  );
  const [roleList, setRoleList] = useState(() =>
    INITIAL_ROLES.map((r) => ({ ...r, permissions: [...r.permissions] })),
  );
  const [products, setProducts] = useState(() =>
    INITIAL_ADMIN_PRODUCTS.map((p) => ({
      ...p,
      movements: p.movements.map((mv) => ({ ...mv })),
    })),
  );
  const [sales, setSales] = useState(() =>
    INITIAL_ADMIN_SALES.map((s) => ({
      ...s,
      items: s.items.map((item) => ({ ...item })),
    })),
  );
  const [shifts] = useState(() =>
    INITIAL_ADMIN_SHIFTS.map((s) => ({
      ...s,
      denoms: s.denoms.map((d) => ({ ...d })),
      movements: s.movements.map((mv) => ({ ...mv })),
    })),
  );

  // Active slide-over drawer: { type: 'product'|'member'|'invite'|'role'|'ticket'|'shift'|'new-tenant', id? }
  const [drawer, setDrawer] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    document.title = 'TurboPOS — Administración';
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 2800);
  }, []);

  const activeTenant = useMemo(
    () => tenants.find((t) => t.id === activeTenantId) || tenants[0],
    [tenants, activeTenantId],
  );

  const navItems = useMemo(
    () => ALL_NAV_ITEMS.filter((item) => item.check({ can, canAny, isOwner, roles })),
    [can, canAny, isOwner, roles],
  );

  const activeNavItem = useMemo(() => {
    const exact = ALL_NAV_ITEMS.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
    );
    return exact || navItems[0] || ALL_NAV_ITEMS[0];
  }, [location.pathname, navItems]);

  const alertCount = useMemo(() => {
    const lowProducts = products.filter((p) => p.active && p.stock <= p.minStock).length;
    const diffShifts = shifts.filter((s) => s.status === 'Con diferencia').length;
    return lowProducts + diffShifts;
  }, [products, shifts]);

  const actorName = user?.name || 'Administrador';

  // Handlers
  const handleSwitchTenant = useCallback(
    (tenantId) => {
      const target = tenants.find((t) => t.id === tenantId);
      if (!target) return;
      setActiveTenantId(target.id);
      showToast(`Cambiaste a ${target.name}.`);
    },
    [tenants, showToast],
  );

  const handleCreateTenant = useCallback(
    async (payload) => {
      const data = await createTenantRequest(payload);
      const created = data?.tenant ?? {};
      const resolvedSlug = created.slug || slugifyTenant(created.name || payload.name);
      const resolvedId = created.publicId || resolvedSlug;
      const newTenant = {
        id: resolvedId,
        ...(created.publicId ? { publicId: created.publicId } : {}),
        slug: resolvedSlug,
        type: created.type || payload.type,
        name: created.name || payload.name,
        legalName: payload.legalName,
        taxId: payload.taxId,
        phone: payload.phone,
        address: payload.address,
        currency: payload.currency,
        timezone: payload.timezone,
        taxRate: Number(payload.taxRate).toFixed(2),
        folioPrefix: '#T-',
        openingFund: '1500.00',
        plan: 'starter',
        status: created.status || 'active',
      };
      setTenants((prev) => {
        const idx = prev.findIndex((t) => t.id === newTenant.id || t.slug === newTenant.slug);
        if (idx === -1) return [...prev, newTenant];
        return prev.map((t, i) => (i === idx ? newTenant : t));
      });
      setActiveTenantId(newTenant.id);
      setDrawer(null);
      showToast(data?.message || `Empresa "${newTenant.name}" creada y seleccionada.`);
    },
    [showToast],
  );

  const handleSaveTenant = useCallback(
    (updated) => {
      setTenants((prev) => prev.map((t) => (t.id === updated.id ? { ...updated } : t)));
      showToast('Configuración del negocio guardada.');
    },
    [showToast],
  );

  const handleQuickRestock = useCallback(
    (productId, qty) => {
      const target = products.find((p) => p.id === productId);
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId
            ? {
                ...p,
                stock: p.stock + qty,
                movements: [
                  {
                    date: 'Ahora',
                    user: actorName,
                    type: 'Entrada',
                    delta: `+${qty}`,
                    balance: p.stock + qty,
                    reason: 'Reposición rápida desde Panel operativo',
                  },
                  ...p.movements,
                ],
              }
            : p,
        ),
      );
      if (target) {
        showToast(`+${qty} unidades agregadas a ${target.title}.`);
      }
    },
    [products, actorName, showToast],
  );

  const handleSaveProduct = useCallback(
    (payload) => {
      if (!payload.id) {
        const newProduct = {
          id: `prod-${Date.now()}`,
          sku: payload.sku,
          title: payload.title,
          name: payload.name,
          category: payload.category,
          unit: payload.unit,
          price: payload.price,
          minStock: payload.minStock,
          stock: payload.stock,
          active: true,
          image: null,
          shape:
            payload.unit === 'Caja x24'
              ? 'crate'
              : payload.unit === 'Six-pack'
                ? 'sixpack'
                : 'bottle',
          liquid: '#BFE4F8',
          accent: '#0369A1',
          cap: '#00507D',
          movements:
            payload.stock > 0
              ? [
                  {
                    date: 'Ahora',
                    user: actorName,
                    type: 'Stock inicial',
                    delta: `+${payload.stock}`,
                    balance: payload.stock,
                    reason: 'Alta de producto',
                  },
                ]
              : [],
        };
        setProducts((prev) => [newProduct, ...prev]);
        showToast(`Producto "${payload.title}" creado.`);
      } else {
        setProducts((prev) =>
          prev.map((p) => (p.id === payload.id ? { ...p, ...payload } : p)),
        );
        showToast(`Cambios guardados en ${payload.title}.`);
      }
      setDrawer(null);
    },
    [actorName, showToast],
  );

  const handleAdjustStock = useCallback(
    (productId, { type, qty, reason }) => {
      const target = products.find((p) => p.id === productId);
      if (!target) return;

      let updatedStock;
      let delta;
      let label;
      if (type === 'add') {
        updatedStock = target.stock + qty;
        delta = `+${qty}`;
        label = 'Entrada';
      } else if (type === 'sub') {
        updatedStock = Math.max(0, target.stock - qty);
        delta = `-${qty}`;
        label = 'Merma / Salida';
      } else {
        const diff = qty - target.stock;
        updatedStock = qty;
        delta = diff >= 0 ? `+${diff}` : `${diff}`;
        label = 'Conteo físico';
      }

      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId
            ? {
                ...p,
                stock: updatedStock,
                movements: [
                  {
                    date: 'Ahora',
                    user: actorName,
                    type: label,
                    delta,
                    balance: updatedStock,
                    reason,
                  },
                  ...p.movements,
                ],
              }
            : p,
        ),
      );
      showToast(`Stock de ${target.title} actualizado a ${updatedStock}.`);
    },
    [products, actorName, showToast],
  );

  const handleToggleProductActive = useCallback(
    (productId) => {
      const target = products.find((p) => p.id === productId);
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, active: !p.active } : p)),
      );
      if (target) {
        showToast(`${target.title} marcado como ${target.active ? 'inactivo' : 'activo'}.`);
      }
    },
    [products, showToast],
  );

  const handleChangeMemberRole = useCallback(
    (memberId, roleSlug) => {
      const target = members.find((m) => m.id === memberId);
      const role = roleList.find((r) => r.slug === roleSlug);
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? { ...m, roleSlug } : m)),
      );
      if (target && role) {
        showToast(`Rol de ${target.name} actualizado a ${role.name}.`);
      }
    },
    [members, roleList, showToast],
  );

  const handleSetOverride = useCallback(
    (memberId, permCode, effect) => {
      const target = members.find((m) => m.id === memberId);
      setMembers((prev) =>
        prev.map((m) => {
          if (m.id !== memberId) return m;
          const nextOverrides = { ...m.overrides };
          if (effect === 'inherited') delete nextOverrides[permCode];
          else nextOverrides[permCode] = effect;
          return { ...m, overrides: nextOverrides };
        }),
      );
      if (target) {
        showToast(`Excepción actualizada para ${target.name}.`);
      }
    },
    [members, showToast],
  );

  const handleResetOverrides = useCallback(
    (memberId) => {
      const target = members.find((m) => m.id === memberId);
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? { ...m, overrides: {} } : m)),
      );
      if (target) {
        showToast(`Permisos de ${target.name} restablecidos al rol.`);
      }
    },
    [members, showToast],
  );

  const handleToggleMemberStatus = useCallback(
    (memberId) => {
      const target = members.find((m) => m.id === memberId);
      setMembers((prev) =>
        prev.map((m) =>
          m.id === memberId
            ? { ...m, status: m.status === 'active' ? 'suspended' : 'active' }
            : m,
        ),
      );
      if (target) {
        showToast(
          `Acceso de ${target.name} ${target.status === 'active' ? 'suspendido' : 'reactivado'}.`,
        );
      }
    },
    [members, showToast],
  );

  const handleInviteMember = useCallback(
    ({ name, email, roleSlug }) => {
      setMembers((prev) => [
        ...prev,
        {
          id: Math.max(...prev.map((m) => m.id), 0) + 1,
          name,
          email,
          roleSlug,
          status: 'active',
          overrides: {},
        },
      ]);
      setDrawer(null);
      showToast(`${name} agregado al equipo.`);
    },
    [showToast],
  );

  const handleSaveRole = useCallback(
    ({ slug, name, description, permissions }) => {
      if (!slug) {
        const nextSlug = `${slugifyTenant(name).replace(/-/g, '_')}_${Date.now().toString().slice(-3)}`;
        setRoleList((prev) => [
          ...prev,
          { slug: nextSlug, name, description, isSystem: false, permissions },
        ]);
        showToast(`Rol "${name}" creado con ${permissions.length} permisos.`);
      } else {
        setRoleList((prev) =>
          prev.map((r) =>
            r.slug === slug && !r.isSystem ? { ...r, name, description, permissions } : r,
          ),
        );
        showToast(`Rol "${name}" actualizado.`);
      }
      setDrawer(null);
    },
    [showToast],
  );

  const handleVoidTicket = useCallback(
    (folio) => {
      setSales((prev) =>
        prev.map((t) =>
          t.folio === folio
            ? {
                ...t,
                status: 'Anulado',
                voidReason: `Anulado desde administración por ${actorName}`,
              }
            : t,
        ),
      );
      showToast(`Ticket ${folio} anulado.`);
    },
    [actorName, showToast],
  );

  const handleQuickSearch = () => {
    const currentInput = document.querySelector('[data-admin-search="true"]');
    if (currentInput) {
      currentInput.focus();
      return;
    }
    const targetRoute = can('products.view') ? '/app/admin/productos' : '/app/admin/operacion';
    navigate(targetRoute);
    setTimeout(() => {
      document.querySelector('[data-admin-search="true"]')?.focus();
    }, 60);
  };

  const outletContext = {
    tenants,
    activeTenant,
    isOwner,
    can,
    canAny,
    currentUserEmail: user?.email || '',
    products,
    members,
    roles: roleList,
    sales,
    shifts,
    showToast,
    onSwitchTenant: handleSwitchTenant,
    onAddCompany: () => setDrawer({ type: 'new-tenant' }),
    onSaveTenant: handleSaveTenant,
    onQuickRestock: handleQuickRestock,
    onOpenProduct: (id) => setDrawer({ type: 'product', id }),
    onOpenMember: (id) => setDrawer({ type: 'member', id }),
    onOpenInvite: () => setDrawer({ type: 'invite' }),
    onOpenRole: (slug) => setDrawer({ type: 'role', id: slug }),
    onOpenTicket: (folio) => setDrawer({ type: 'ticket', id: folio }),
    onOpenShift: (id) => setDrawer({ type: 'shift', id }),
  };

  const activeProduct =
    drawer?.type === 'product' && drawer.id !== 'new'
      ? products.find((p) => p.id === drawer.id) || null
      : null;
  const activeMember =
    drawer?.type === 'member' ? members.find((m) => m.id === drawer.id) || null : null;
  const activeRole =
    drawer?.type === 'role' && drawer.id !== 'new'
      ? roleList.find((r) => r.slug === drawer.id) || null
      : null;
  const activeTicket =
    drawer?.type === 'ticket' ? sales.find((t) => t.folio === drawer.id) || null : null;
  const activeShift =
    drawer?.type === 'shift' ? shifts.find((s) => s.id === drawer.id) || null : null;

  return (
    <div
      className={`grid h-dvh overflow-hidden bg-light-surface dark:bg-dark-surface transition-[grid-template-columns] duration-surface-enter ease-surface-enter ${
        sidebarCollapsed ? 'grid-cols-[68px_minmax(0,1fr)]' : 'grid-cols-[252px_minmax(0,1fr)]'
      }`}
    >
      <AdminSidebar
        navItems={navItems}
        collapsed={sidebarCollapsed}
        alertCount={alertCount}
        tenants={tenants}
        activeTenant={activeTenant}
        isOwner={isOwner}
        onSwitchTenant={handleSwitchTenant}
        onAddCompany={() => setDrawer({ type: 'new-tenant' })}
      />

      <div className="flex flex-col min-w-0 h-dvh overflow-hidden">
        {/* Shared 62px Header */}
        <header className="h-[62px] shrink-0 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant px-3 sm:px-5 flex items-center justify-between gap-3 z-15">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={sidebarCollapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
              title={sidebarCollapsed ? 'Expandir menú' : 'Contraer menú'}
              className="w-[44px] h-[44px] rounded-md text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container-high dark:hover:text-dark-on-surface inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                dock_to_right
              </span>
            </button>
            <div className="min-w-0">
              <h1 className="font-headline text-[18px] sm:text-[19px] font-extrabold leading-tight tracking-tight text-light-on-surface dark:text-dark-on-surface truncate">
                {activeNavItem.label}
              </h1>
              <p className="hidden md:block font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {activeNavItem.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleQuickSearch}
              title="Buscar en catálogo, equipo o ventas"
              className="hidden sm:inline-flex min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant font-body text-[13px] font-medium items-center gap-2 hover:border-light-primary hover:text-light-on-surface dark:hover:border-dark-primary dark:hover:text-dark-on-surface cursor-pointer transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                search
              </span>
              <span className="hidden lg:inline whitespace-nowrap">Buscar en panel...</span>
            </button>

            <ThemeToggle iconOnly />

            <UserMenu
              mode="admin"
              registerLabel="Caja 01"
              tenantName={activeTenant.name}
              onAddCompany={isOwner ? () => setDrawer({ type: 'new-tenant' }) : undefined}
            />
          </div>
        </header>

        {/* Scrollable Route Content */}
        <main className="flex-1 min-h-0 px-3.5 sm:px-6 pt-4 sm:pt-5 pb-9 scroll-area">
          <Outlet context={outletContext} />
        </main>
      </div>

      {/* Drawers */}
      {drawer?.type === 'product' && (
        <ProductDrawer
          product={activeProduct}
          canCreate={can('products.create')}
          canUpdate={can('products.update')}
          canDelete={can('products.delete')}
          onSave={handleSaveProduct}
          onAdjustStock={handleAdjustStock}
          onToggleActive={handleToggleProductActive}
          onClose={() => setDrawer(null)}
        />
      )}

      {drawer?.type === 'member' && activeMember && (
        <MemberDetailDrawer
          member={activeMember}
          roles={roleList}
          allMembers={members}
          canManage={can('users.manage')}
          onChangeRole={handleChangeMemberRole}
          onSetOverride={handleSetOverride}
          onResetOverrides={handleResetOverrides}
          onToggleStatus={handleToggleMemberStatus}
          onClose={() => setDrawer(null)}
        />
      )}

      {drawer?.type === 'invite' && (
        <InviteMemberDrawer
          roles={roleList}
          onInvite={handleInviteMember}
          onClose={() => setDrawer(null)}
        />
      )}

      {drawer?.type === 'role' && (
        <RoleDrawer
          role={activeRole}
          canManage={can('users.manage')}
          onSave={handleSaveRole}
          onClose={() => setDrawer(null)}
        />
      )}

      {drawer?.type === 'ticket' && activeTicket && (
        <AdminTicketDrawer
          ticket={activeTicket}
          canVoid={can('pos.void_sale')}
          onVoid={handleVoidTicket}
          onReprint={(folio) => showToast(`Reimprimiendo ticket ${folio}...`)}
          onClose={() => setDrawer(null)}
        />
      )}

      {drawer?.type === 'shift' && activeShift && (
        <ShiftAuditDrawer
          shift={activeShift}
          onExport={(reg) => showToast(`Corte de ${reg} exportado.`)}
          onClose={() => setDrawer(null)}
        />
      )}

      {drawer?.type === 'new-tenant' && isOwner && (
        <NewTenantDrawer
          onCreate={handleCreateTenant}
          onClose={() => setDrawer(null)}
        />
      )}

      {/* Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[70] px-4 py-2.5 rounded-full bg-light-inverse-surface text-light-inverse-on-surface dark:bg-dark-inverse-surface dark:text-dark-inverse-on-surface text-[13.5px] font-semibold inline-flex items-center gap-2 shadow-[var(--shadow-toast-light)] dark:shadow-[var(--shadow-toast-dark)] animate-fade-slide-in max-w-[calc(100vw-32px)]"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            info
          </span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
