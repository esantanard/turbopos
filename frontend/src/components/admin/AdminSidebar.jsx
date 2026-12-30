import { Link, NavLink } from 'react-router';
import TenantSwitcher from './TenantSwitcher.jsx';

/**
 * Collapsible left sidebar navigation shell for /app/admin/* with tenant switcher
 * (interactive for owners) and quick return link to /app/pos.
 */
export default function AdminSidebar({
  navItems,
  collapsed,
  alertCount,
  tenants,
  activeTenant,
  isOwner,
  onSwitchTenant,
  onAddCompany,
}) {
  return (
    <aside
      aria-label="Menú de administración"
      className="flex flex-col h-dvh min-w-0 overflow-hidden bg-light-surface-container-low dark:bg-dark-surface-container-low border-r border-light-outline-variant dark:border-dark-outline-variant shrink-0 z-20"
    >
      {/* Brand header */}
      <div
        className={`h-[62px] border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-2.5 shrink-0 ${
          collapsed ? 'justify-center px-0' : 'px-3.5'
        }`}
      >
        <div className="w-[38px] h-[38px] rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container inline-flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            local_drink
          </span>
        </div>
        {!collapsed && (
          <div className="flex flex-col min-w-0">
            <span className="font-headline text-[16px] font-extrabold leading-tight tracking-tight text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
              TurboPOS
            </span>
            <span className="font-body text-[11.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
              Administración
            </span>
          </div>
        )}
      </div>

      {/* Tenant Switcher (Owner interactive popover / Read-only for other roles) */}
      <TenantSwitcher
        tenants={tenants}
        activeTenant={activeTenant}
        isOwner={isOwner}
        collapsed={collapsed}
        onSwitchTenant={onSwitchTenant}
        onAddCompany={onAddCompany}
      />

      {/* Nav Links */}
      <nav
        aria-label="Secciones administrativas"
        className="flex-1 min-h-0 p-2.5 flex flex-col gap-1 scroll-area"
      >
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            title={item.label}
            className={({ isActive }) =>
              `w-full min-h-[44px] rounded-md flex items-center gap-2.5 font-body text-[13.5px] font-semibold whitespace-nowrap overflow-hidden transition-colors duration-state-change ${
                collapsed ? 'justify-center px-0' : 'px-3'
              } ${
                isActive
                  ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container-high hover:text-light-on-surface dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container-high dark:hover:text-dark-on-surface'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                  {item.icon}
                </span>
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && item.id === 'overview' && alertCount > 0 && (
                  <span
                    title={`${alertCount} alertas activas`}
                    className={`ml-auto font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded-full shrink-0 ${
                      isActive
                        ? 'bg-white/22 text-light-on-primary dark:bg-[#003352]/25 dark:text-dark-on-primary'
                        : 'bg-warning-container text-on-warning-container dark:bg-dark-warning-container dark:text-dark-on-warning-container'
                    }`}
                  >
                    {alertCount}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer: live register + return to POS */}
      <div className="p-2.5 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2 shrink-0">
        <div
          title="Caja 01 abierta · Turno 08:00"
          className={`flex items-center gap-2 font-body text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap overflow-hidden ${
            collapsed ? 'justify-center py-1' : 'px-2'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-success shrink-0" aria-hidden="true" />
          {!collapsed && <span className="truncate">Caja 01 abierta · Turno 08:00</span>}
        </div>

        <Link
          to="/app/pos"
          title="Abrir punto de venta"
          className={`w-full min-h-[44px] rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary hover:bg-light-primary-tint hover:text-light-primary dark:hover:border-dark-primary dark:hover:bg-dark-primary-tint dark:hover:text-dark-primary font-label text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors duration-state-change ${
            collapsed ? 'px-0' : 'px-3'
          }`}
        >
          <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
            point_of_sale
          </span>
          {!collapsed && <span>Abrir punto de venta</span>}
        </Link>
      </div>
    </aside>
  );
}
