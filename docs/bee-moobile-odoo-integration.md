# Bee Moobile — integración Android con Odoo

## Propósito y límites

Bee Moobile es el cliente móvil Android nativo desarrollado en Kotlin para trabajar con instalaciones de Odoo mediante el addon `bee_moobile_connected`. Su objetivo es ofrecer una aplicación móvil cuya navegación y operaciones disponibles dependan de los permisos que Odoo concede al usuario autenticado.

Esta integración es independiente del plugin **Connected Devices** de Bee-Core. Ambos proyectos contemplan emparejamiento de dispositivos y autorización, pero no comparten automáticamente credenciales, API, catálogo de permisos, almacenamiento ni ciclo de vida. No debe interpretarse Bee Moobile como un cliente ya integrado con el registro de dispositivos de Bee-Core.

Repositorios:
- Android: [bee-moobile](https://github.com/alexandre-aparicio/bee-moobile)
- Addon Odoo: [bee-moobile-connected](https://github.com/alexandre-aparicio/bee-moobile-connected)
- Plataforma: [Bee-core](https://github.com/alexandre-aparicio/Bee-core)

## Arquitectura y responsabilidades

| Componente | Responsabilidad |
|---|---|
| Android (Kotlin) | Escanear QR, solicitar emparejamiento, consultar el estado, recibir el catálogo autorizado y presentar la interfaz. |
| Addon `bee_moobile_connected` | Gestionar solicitudes y dispositivos, aprobación, credenciales, catálogo y comprobación de permisos Odoo. |
| Odoo | Fuente de verdad de usuarios, compañías, grupos, perfiles y autorización efectiva. |
| Templates Android | Determinar la presentación y estructura visual; no sustituyen la autorización del servidor. |

La aplicación no debe decidir por sí sola qué operaciones están autorizadas. Ocultar un menú mejora la experiencia, pero cada operación debe seguir validándose en el servidor.

## Flujo de emparejamiento

1. El usuario inicia el emparejamiento desde Android y escanea el QR generado por Odoo.
2. Android envía la solicitud al addon de Odoo.
3. El dispositivo queda pendiente de aprobación; el escaneo por sí solo no concede permisos.
4. Un administrador revisa y aprueba el dispositivo en Odoo.
5. Android consulta el estado hasta recibir la aprobación.
6. La aplicación obtiene el catálogo de capacidades y operaciones concedidas.
7. La interfaz presenta únicamente las entradas de menú habilitadas por ese catálogo y ejecuta las operaciones contextuales mediante los endpoints autorizados.

La prueba real de un dispositivo nuevo después del cambio de concesión automática sigue siendo necesaria para cerrar la aceptación de extremo a extremo.

## Autorización automática en Odoo

La aprobación del dispositivo calcula los permisos concedibles a partir de:
- Las claves solicitadas por el dispositivo y su perfil.
- Las declaraciones activas del catálogo y la disponibilidad del adaptador.
- La compatibilidad de compañía.
- Los grupos y derechos efectivos del usuario Odoo asociado.

Si no se proporciona una selección manual restrictiva, Odoo evalúa automáticamente las claves solicitadas y concede únicamente aquellas para las que el usuario supera la comprobación de acceso declarada. Una selección manual explícita sigue actuando como allow-list restrictiva. No se conceden permisos por el mero hecho de que estén incluidos en un perfil.

### Perfil Empleado: catálogo comprobado

En la inspección realizada sobre Odoo 20 Community, el perfil Empleado incluía nueve claves solicitadas. El catálogo real devolvió siete operaciones disponibles:

| Clave | Disponible en catálogo | Entrada directa de menú |
|---|---:|---:|
| `time_tracking.current_status` | Sí | Sí |
| `time_tracking.clock_in` | Sí | No |
| `time_tracking.clock_out` | Sí | No |
| `time_tracking.history` | Sí | Sí |
| `time_tracking.session_detail` | Sí | No |
| `time_tracking.corrections_read` | Sí | Sí |
| `time_tracking.correction_request` | Sí | No |
| `time_tracking.break_start` | No | — |
| `time_tracking.break_end` | No | — |

Las operaciones `break_start` y `break_end` no estaban declaradas en el adaptador `time_tracking` durante esta comprobación y, por tanto, no deben presentarse como funcionalidades disponibles.

En el caso inspeccionado, el usuario Odoo tenía el grupo `hr_attendance.group_hr_attendance_own` y `base.group_user`. Las operaciones de asistencia propia requerían el grupo de asistencia propia; las operaciones de lectura/solicitud de correcciones requerían usuario interno. El catálogo se generó correctamente cuando el dispositivo tenía concesiones registradas.

`menu_item=false` significa que una operación no aparece como acceso directo del menú; no significa que el permiso esté revocado. Entrada/salida, detalle y solicitud de corrección son operaciones contextuales.

## Templates y experiencia Android

Se han definido las claves de template `odoo_community`, `odoo_enterprise` y `bee_light`. La intención es que el motor de templates controle la presentación y que la navegación se construya a partir de las capacidades/operaciones que devuelve Odoo.

El estado de cada template, la correspondencia completa de pantallas y la aparición/desaparición de todos los menús deben validarse en un dispositivo real. La existencia de una clave o recurso de template no demuestra por sí sola que todas sus pantallas estén terminadas.

## Cambios integrados y evidencia

### Android

- PR [#5](https://github.com/alexandre-aparicio/bee-moobile/pull/5) integrada en el repositorio Android; merge commit registrado: `a844459218b8aa38d894147a3fce05fac99153cd`.
- CI asociado registrado como satisfactorio: [run 46856171340](https://github.com/alexandre-aparicio/bee-moobile/actions/runs/46856171340), con build, tests, documentación y generación del APK debug.
- Esta evidencia CI no sustituye la comprobación de instalación y uso del APK en el dispositivo después de cada cambio.

### Addon Odoo

- PR [#17](https://github.com/alexandre-aparicio/bee-moobile-connected/pull/17) integrada en `main`.
- Merge commit: `d2e7d45a1f7859ed245a25625f6f556b8603aed5`.
- CI del addon: [run 46864230380](https://github.com/alexandre-aparicio/bee-moobile-connected/actions/runs/46864230380), con los checks de documentación y Odoo 20 Community satisfactorios; el job de Odoo ejecutó 38 pruebas.
- El cambio implementa la concesión automática limitada por las declaraciones de permisos y los grupos Odoo del usuario. La selección manual explícita continúa restringiendo el conjunto concedido.

### Diagnóstico funcional anterior

En Odoo 20 se comprobó que:
- El catálogo devolvía HTTP 200 y siete operaciones disponibles para el dispositivo que ya tenía las siete concesiones.
- La comprobación de acceso del usuario y el dominio de búsqueda devolvían acceso permitido para esas siete operaciones.
- El problema aislado estaba en la aprobación de un dispositivo nuevo sin concesiones precargadas; PR #17 corrige ese camino.

## Estado de validación y tareas pendientes

| Área | Estado |
|---|---|
| Código Android PR #5 | Integrado en `main` del repositorio Android; CI satisfactorio. |
| Código Odoo PR #17 | Integrado en `main` del repositorio del addon; CI satisfactorio, 38 pruebas. |
| Catálogo Odoo | Siete operaciones comprobadas en la inspección funcional anterior. |
| Concesión automática | Implementada y cubierta por test automatizado; falta prueba real con un emparejamiento nuevo. |
| Actualización del VPS | Pendiente; no se ha afirmado despliegue del commit de PR #17. |
| Emparejamiento nuevo y aprobación | Pendiente de repetir después de actualizar el addon. |
| Verificación de permisos concedidos en el nuevo dispositivo | Pendiente de inspección en Odoo tras la aprobación. |
| UI Android filtrada por catálogo | Pendiente de validación integral en dispositivo real. |
| Templates `odoo_community`, `odoo_enterprise`, `bee_light` | Definidas; cobertura visual y funcional completa pendiente de verificar. |
| `break_start` / `break_end` | No disponibles en el catálogo comprobado; requieren implementación y declaración en el adaptador antes de considerarlas funcionales. |
| Integración con Bee-Core Connected Devices | No implementada ni asumida por esta documentación. |

## Procedimiento de aceptación pendiente

1. Actualizar el addon `bee_moobile_connected` en el VPS desde `main`, verificando que contiene el merge commit `d2e7d45a1f7859ed245a25625f6f556b8603aed5`.
2. Actualizar el módulo en Odoo 20 y reiniciar el servicio según el procedimiento operativo del entorno.
3. Emparejar un dispositivo nuevo usando el perfil Empleado.
4. Aprobarlo sin precargar concesiones manuales.
5. Inspeccionar `requested_permission_keys` y `granted_permission_keys` en el registro del dispositivo. El resultado debe incluir únicamente las claves solicitadas, declaradas y autorizadas por los grupos del usuario.
6. Consultar el catálogo con las credenciales de ese dispositivo y confirmar que solo contiene las operaciones concedidas.
7. Comprobar en Android que los menús y acciones contextuales se ajustan al catálogo y que Odoo rechaza cualquier operación no autorizada.

Hasta completar estos pasos, la concesión automática debe describirse como **integrada y probada en CI, pendiente de aceptación real en VPS**.
