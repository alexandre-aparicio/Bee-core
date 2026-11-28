# Control Horario en Bee Device

## 1. Objetivo

Incorporar en Bee Device una experiencia de Control Horario para que una persona trabajadora pueda iniciar y finalizar su jornada, consultar sus jornadas anteriores y solicitar correcciones. Bee Device es el cliente de presentación; Bee-Core conserva la autoridad, las reglas de negocio y los datos.

La solución se compone de tres piezas independientes:

1. `time-tracking`: lógica de negocio y persistencia de jornadas, eventos, horarios y solicitudes de corrección.
2. `time-tracking-connected`: conector de dispositivos. Autentica la credencial del dispositivo, comprueba el tenant, el estado del dispositivo, la membresía y las capacidades concedidas, y canaliza las operaciones hacia `time-tracking`.
3. `Bee-devices`: aplicación Android/Angular. Presenta las pantallas y consume exclusivamente las operaciones autorizadas del conector.

Bee Device no implementará reglas de fichaje ni escribirá directamente en las colecciones de MongoDB.

## 2. Experiencia de usuario

En el menú de Bee Device se añadirá **Control Horario**, con dos submenús:

- **Empezar jornada / Finalizar jornada**.
- **Jornadas**.

### 2.1 Empezar jornada / Finalizar jornada

Una única pantalla adaptativa mostrará el estado real obtenido de Bee-Core.

**Sin jornada abierta**
- Estado visible: jornada no iniciada.
- Botón principal centrado: **Iniciar jornada**.
- Contador inferior: `00 h 00 min`.
- Al pulsar, se envía una operación de inicio con un `operationId` único.

**Con jornada abierta**
- Estado visible: jornada iniciada y hora de entrada.
- Botón principal: **Finalizar jornada**.
- Contador inferior con horas y minutos trabajados.
- Al finalizar, se registra el evento de salida en Bee-Core.

El contador se calcula a partir de los eventos confirmados por el servidor y se actualiza en pantalla. No es una fuente de verdad: al abrir la aplicación, volver del segundo plano o recuperar conectividad, Bee Device vuelve a consultar el estado remoto. Los intervalos de pausa se excluyen del tiempo trabajado cuando existen eventos `break_start` y `break_end`.

Los botones se deshabilitan mientras hay una operación en curso. Los reintentos conservan el mismo `operationId` para que una respuesta perdida no produzca un segundo fichaje.

### 2.2 Jornadas

La vista mostrará un historial paginado o limitado de jornadas cerradas, ordenadas de más reciente a más antigua. Cada fila incluirá fecha, entrada, salida, duración y estado.

Al seleccionar una jornada se mostrarán sus eventos y detalles. La acción **Solicitar modificación** permitirá elegir el evento de entrada o salida, proponer la fecha/hora correcta y explicar el motivo.

Una solicitud:
- No modifica el registro original.
- Se almacena como solicitud pendiente en Bee-Core.
- Conserva usuario, tenant, jornada, evento original, hora solicitada, motivo y estado.
- Puede consultarse posteriormente con estado pendiente, aprobada o rechazada.
- Solo podrá aprobarse o rechazarse mediante el flujo de revisión autorizado en Bee-Core.

### 2.3 Estados y errores

La interfaz contemplará carga inicial, sin jornada abierta, jornada activa, envío de fichaje, operación confirmada, falta de conexión, dispositivo revocado/no autorizado, permiso insuficiente y error del servidor. Nunca se mostrará una operación como confirmada antes de recibir respuesta satisfactoria de Bee-Core.

## 3. Responsabilidades y límites

### time-tracking
- Crear y cerrar jornadas.
- Mantener eventos cronológicos e idempotentes.
- Exponer el estado de la jornada del usuario autenticado.
- Consultar historial y detalle.
- Crear y consultar solicitudes de corrección.
- Validar reglas de negocio y mantener aislamiento por tenant.
- Mantener trazabilidad de las correcciones y revisiones.

### time-tracking-connected
- Validar credencial de dispositivo y estado activo.
- Comprobar disponibilidad/instalación de los plugins requeridos.
- Comprobar tenant, membresía y capacidades del dispositivo.
- Resolver el usuario propietario del dispositivo; el cliente no puede elegir otro usuario.
- Invocar los handlers de `time-tracking` y adaptar la respuesta al contrato de dispositivo.
- Forzar el origen del evento a `android`; nunca confiar en un origen enviado por el cliente.

### Bee Device
- Mostrar el menú y las dos vistas.
- Mantener estado visual y contador derivado de eventos.
- Generar identificadores de operación idempotentes.
- Enviar solicitudes y representar las respuestas.
- No calcular ni decidir la validez de una jornada, ni alterar permisos, ni acceder a datos de otros usuarios.

## 4. Contrato API del conector

Todas las rutas usan la credencial de dispositivo activa:

`Authorization: Bearer <deviceCredential>`

Rutas bajo `/time-tracking-connected/device`:

| Método | Ruta | Uso |
|---|---|---|
| GET | `/status` | Estado actual y eventos de la jornada abierta |
| POST | `/clock-in` | Iniciar jornada; cuerpo `{ operationId }` |
| POST | `/clock-out` | Finalizar jornada; cuerpo `{ operationId }` |
| GET | `/sessions?limit=30` | Historial de jornadas cerradas del propietario del dispositivo |
| GET | `/sessions/:sessionId` | Detalle de una jornada propia |
| GET | `/corrections` | Solicitudes de corrección propias |
| POST | `/corrections` | Crear solicitud: `{ sessionId, eventType, requestedAt, reason }` |

Respuestas de referencia:
- Estado: `{ session: null | { id, status, startedAt, endedAt, events[] } }`.
- Historial: `{ sessions: [...] }`.
- Solicitud: `{ correction: { id, sessionId, eventType, originalAt, requestedAt, reason, status, createdAt } }`.
- Lista de solicitudes: `{ corrections: [...] }`.

Los errores conservarán códigos HTTP y `errorCode` estables. Entre ellos: `session_already_open`, `session_state_conflict`, `correction_invalid`, `session_not_found`, `correction_pending_exists`, `device_not_authorized` y `plugin_unavailable`.

## 5. Capacidades del dispositivo

El conector declara capacidades específicas. Las operaciones de lectura requieren `time-tracking-connected.records.read`; iniciar requiere `time-tracking-connected.clock-in`; finalizar requiere `time-tracking-connected.clock-out`; crear solicitudes requiere `time-tracking-connected.corrections.request`.

Las capacidades deben aparecer en el catálogo dinámico de permisos de Connected Devices. El dispositivo no puede concedérselas a sí mismo. Bee-Core valida cada operación en el servidor aunque la interfaz oculte acciones sin permiso.

## 6. Seguridad e integridad

- Todas las consultas se limitan al tenant y al usuario propietario del dispositivo.
- No se acepta un `userId` enviado por Bee Device.
- Las credenciales revocadas, dispositivos suspendidos o plugins no disponibles bloquean las operaciones.
- El origen se asigna en el servidor.
- Las operaciones de fichaje son idempotentes mediante `operationId`.
- Las restricciones de jornada única y cronología permanecen en `time-tracking`.
- Las solicitudes de corrección no alteran eventos originales al crearse.
- Los registros y solicitudes mantienen su trazabilidad.
- El contador es una representación de los eventos del servidor y no sustituye al registro oficial.

## 7. Flujo completo

1. El trabajador abre Bee Device y el dispositivo restaura su credencial.
2. Bee Device comprueba que el dispositivo sigue activo y recupera las capacidades.
3. Entra en Control Horario y consulta `status` al conector.
4. Si no hay jornada abierta, puede iniciar. Si hay una jornada abierta, puede finalizar.
5. El conector valida credencial, tenant, usuario, disponibilidad de plugins y capacidad.
6. El conector invoca la lógica de `time-tracking`.
7. Bee-Core persiste el evento y devuelve el estado actualizado.
8. Bee Device actualiza la pantalla y el contador.
9. En Jornadas, consulta historial/detalles y, si procede, envía una solicitud de corrección.
10. La revisión de la solicitud se realiza en Bee-Core por un usuario autorizado.

## 8. Criterios de aceptación

- El menú Control Horario solo aparece cuando el dispositivo está activo y dispone de las capacidades necesarias.
- La pantalla distingue correctamente jornada abierta y jornada no iniciada.
- Iniciar y finalizar generan un único evento incluso ante reintentos.
- El contador se recupera correctamente después de cerrar/reabrir la aplicación y excluye pausas registradas.
- El historial solo muestra jornadas del usuario vinculado al dispositivo.
- El detalle presenta los eventos registrados por Bee-Core.
- La solicitud de modificación conserva el registro original y aparece como pendiente.
- La aplicación muestra estados claros cuando falta un permiso, el dispositivo se revoca o no hay conexión.
- Las pruebas cubren aislamiento multi-tenant, autorización, idempotencia, conflictos de estado y correcciones.
- La compilación Android/web se valida; la prueba final de cámara, credencial persistida y fichaje requiere dispositivo Android real.

## 9. Plan de implementación

1. Completar y probar las rutas de dispositivo de `time-tracking-connected`, especialmente detalle y correcciones.
2. Añadir/validar las capacidades de lectura, entrada, salida y solicitud de corrección.
3. Implementar el cliente de Control Horario en Bee Device usando la credencial de dispositivo existente.
4. Añadir menú, pantalla de fichaje, contador derivado de eventos e historial/detalle/solicitud.
5. Ejecutar pruebas de Bee-Core y compilación de Bee Device.
6. Probar extremo a extremo con un dispositivo emparejado y autorizado.
7. Publicar las versiones compatibles de los plugins mediante ZIP firmado y actualizar Bee Device.

## 10. Versionado y despliegue

Los tres componentes conservan versiones independientes. Un cambio exclusivo de interfaz no obliga a publicar los plugins de Bee-Core. Un cambio del contrato del conector requiere publicar una versión compatible de `time-tracking-connected`; un cambio de reglas o persistencia pertenece a `time-tracking` y debe incluir migración cuando corresponda.

No se deben integrar cambios en `main` ni publicar ZIPs hasta que pasen las pruebas y se compruebe la compatibilidad entre versiones.
