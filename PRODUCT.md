# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Propietario (`owner`)**: administra una o varias empresas bajo una misma cuenta; configura datos fiscales, gestiona equipo y permisos, y audita ventas, cierres y resultados.
- **Administrador (`admin`)**: gestiona la operación diaria de una empresa (catálogo, equipo, reportes, ventas y configuración operativa).
- **Supervisor (`supervisor`)**: supervisa turnos y cajas, autoriza acciones sensibles (anulaciones, devoluciones, descuentos, cambios de precio) y revisa reportes operativos antifraude.
- **Cajero (`cashier`)**: opera el mostrador de alto ritmo en turnos continuos (cobro, consulta del resumen de su turno y arqueo/cierre de caja).
- **Inventario (`inventory`)**: mantiene el catálogo, las presentaciones, los precios y los movimientos de existencia.

## Product Purpose

**TurboPOS** es un sistema de punto de venta (POS) y backoffice administrativo multiempresa diseñado para comercios minoristas generales en República Dominicana y LATAM (colmados, minimarkets, cafeterías, ferreterías, farmacias y tiendas afines).

Permite cobrar con rapidez en mostrador, cuadrar caja sin fricción y gobernar catálogo, inventario, equipo y resultados desde una misma plataforma. El éxito se mide en cobros ágiles sin errores de stock, cierres de caja auditables y control preciso sobre quién puede ejecutar cada acción sensible.

## Positioning

- **Velocidad táctil + arqueo guiado:** operación en tablet o teléfono sin teclado físico, combinada con un flujo guiado de conteo y cierre de caja en una sola pantalla.
- **Multiempresa con permisos granulares antifraude:** un mismo propietario gestiona varias empresas sin cambiar de cuenta, aplicando roles base y excepciones explícitas `allow` / `deny` por miembro (`membership_permissions`, donde `deny` prevalece sobre el rol).
- **Enfoque local para República Dominicana:** soporte nativo para `DOP`, `ITBIS`, `RNC` / `Cédula` y zona horaria `America/Santo_Domingo`, pensado para evolucionar hacia facturación fiscal `NCF` / `e-CF`.

## Operating Context

El mismo backend da servicio a dos entornos separados y complementarios:

- **Mostrador (`/app/pos` en web y app complementaria en `mobile/` con Expo / React Native):** usado en turnos largos desde tablet o móvil sin teclado físico para `Cobro`, `Resumen` y `Cierre de caja`, aceptando `Efectivo`, `Tarjeta` y `Transferencia`.
- **Backoffice administrativo (`/app/admin` en web):** usado en escritorio o tablet landscape entre turnos para administración multiempresa, catálogo e inventario, gestión de equipo/roles/permisos, historial de ventas y turnos, reportes y configuración fiscal.

## Capabilities and Constraints

### Estado actual (implementado)
- Autenticación dual: cookies `HttpOnly` con rotación de *refresh tokens* para web y tokens `Bearer` en `SecureStore` para móvil.
- Verificación obligatoria de correo y recuperación/restablecimiento de contraseña transaccional mediante `auth_tokens`.
- Estación POS táctil web (`/app/pos`) y móvil (`mobile/`) actualmente alimentadas con datos de demostración.
- Esquema MySQL multi-tenant y RBAC modelado (`tenants`, `users`, `tenant_memberships`, `roles`, `modules`, `permissions`, `roles_permissions`, `membership_roles`, `membership_permissions`).

### Restricciones y terminología obligatoria
- Usar siempre *Ticket* (no carrito), *Caja* (no registro), *Efectivo / Tarjeta / Transferencia*, *Turno* y *Cierre de caja*.
- Idioma de interfaz: español, tono directo y operativo en *Sentence case*.
- Los permisos en código deben evaluarse siempre de forma efectiva (rol base + `allow` − `deny`), nunca únicamente por nombre de rol.

### Pendiente y decisiones abiertas
- Integración end-to-end del backoffice `/app/admin` (incluyendo cambio/alta multiempresa para `owner`) y unificación de `tenant` + `permissions[]` en `/api/v1/auth/me`.
- Persistencia real en base de datos para categorías, productos, movimientos de stock, cajas, turnos, movimientos de efectivo y ventas.
- Definición del flujo de alta de nuevos miembros que aún no tienen cuenta (invitación por correo vs. contraseña temporal).
- Alcance definitivo y hoja de ruta de facturación fiscal `NCF` / `e-CF`.
- Modo sin conexión (*offline-first*): no es un compromiso actual del producto y queda fuera de alcance hasta nueva decisión.

## Brand Commitments

- **Nombre definitivo:** **TurboPOS** (sustituye el nombre previo *HidraMax POS*, aún presente en referencias legacy).
- **Voz:** directa, operativa y clara; sin lenguaje promocional innecesario ni emojis como íconos de interfaz.
- **Separación de responsabilidades:** toda decisión visual, paleta, tipografía y especificación de componentes pertenece a `DESIGN.md` y `@turbopos/design-tokens`, no a este documento.

## Evidence on Hand

- `backend/db/database.sql`: esquema multi-tenant y RBAC con 5 negocios de prueba, 5 usuarios semilla, 5 módulos, 19 permisos, 5 roles de sistema y excepciones de ejemplo.
- `frontend/src/data/posCatalog.js` y `mobile/data/posCatalog.js`: catálogo de bebidas usado exclusivamente como **datos de demostración** (no define ni limita el rubro objetivo de TurboPOS).
- `frontend/public/products/agua-ciel-1l.png` y `mobile/assets/products/agua-ciel-1l.png`: imagen de producto de demostración.
- `README.md`: documentación técnica del monorepo y suite de 184 tests automatizados en backend.
- **Ausencias explícitas (no fabricar):** no existen todavía clientes reales en producción, testimonios, métricas públicas de rendimiento ni tabla comercial de precios definitiva.

## Product Principles

1. **Velocidad en mostrador, rigor en administración:** mantener la vista de cobro libre de ruido administrativo y concentrar configuración, inventario y auditoría en el backoffice.
2. **Permisos explícitos y trazables:** toda acción sensible (anular venta, devolver, aplicar descuento, cambiar precio, abrir gaveta sin venta, suspender usuario) depende de permisos efectivos y deja rastro auditable.
3. **Multiempresa sin fricción para el propietario:** cambiar de negocio o registrar uno nuevo ocurre dentro de la misma sesión, sin cuentas separadas.
4. **Fidelidad local primero:** moneda, impuestos, identificadores fiscales y vocabulario reflejan la operación real de comercios en República Dominicana y LATAM.

## Accessibility & Inclusion

- Objetivos táctiles amplios (mínimo `44px × 44px`) en flujos operativos de mostrador y administración.
- Navegación por teclado y mensajes de error accesibles en formularios (`aria-invalid`, `aria-describedby`, `role="alert"`).
- Soporte de temas claro y oscuro para facilitar la lectura en turnos prolongados bajo distinta iluminación ambiental.
