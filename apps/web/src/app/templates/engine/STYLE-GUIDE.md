# Guía normativa de estilos del motor de templates

**Ámbito:** motor de templates de Bee-core y todos sus componentes nativos.  
**Implementación visual:** exclusivamente Tailwind CSS con el prefijo `tw:`.  
**Carácter:** obligatorio.

Esta guía define el lenguaje visual común que deben respetar los componentes del motor. Se aplica a los componentes existentes cuando se revisen y a todos los componentes nuevos.

## 1. Principios obligatorios

1. Todo estilo visual se implementa con utilidades nativas de Tailwind usando el prefijo `tw:`.
2. No se crea CSS propio para componentes del motor.
3. No se crean clases CSS de presentación propias, ni se recuperan clases heredadas como `bee-*`.
4. No se introducen variables CSS, tokens visuales paralelos ni hojas de estilos por componente.
5. Los componentes nativos no conocen el nombre de la plantilla activa ni contienen condicionales visuales del tipo Aura/Obsidian.
6. La plantilla configura la presentación mediante las clases Tailwind declaradas en la configuración del elemento. El motor conserva estructura, comportamiento y accesibilidad.
7. No se duplican componentes para conseguir variantes puramente visuales.

La regla es sencilla: **HTML del componente + clases Tailwind `tw:`**. No hay un segundo sistema de estilos.

## 2. Plantillas vigentes

Esta guía se aplica al motor que sirve a las plantillas actuales:

- Aura
- Aura Unstyled
- Obsidian

La guía no convierte estas plantillas en una única apariencia. El motor proporciona componentes y contratos comunes; cada configuración de plantilla puede seleccionar y ajustar su presentación mediante utilidades Tailwind `tw:`, sin CSS propio.

Aura Unstyled no debe recibir estilos implícitos por el mero hecho de compartir componentes con Aura. Si una configuración no declara una clase de presentación, el motor no debe inventarla ni inferirla a partir del nombre de la plantilla.

## 3. Paleta de referencia

La referencia visual común utiliza azules, azules suaves y grises. Se deben expresar con las clases nativas de Tailwind, no con valores hexadecimales ni variables CSS.

| Función | Utilidades de referencia |
|---|---|
| Acción principal | `tw:bg-blue-600 tw:text-white` |
| Hover principal | `hover:tw:bg-blue-700` |
| Fondo azul suave | `tw:bg-blue-50` |
| Texto azul | `tw:text-blue-700` |
| Borde azul suave | `tw:border-blue-200` |
| Fondo general | `tw:bg-slate-50` |
| Superficie | `tw:bg-white` |
| Borde neutro | `tw:border-slate-200` |
| Texto principal | `tw:text-slate-900` |
| Texto secundario | `tw:text-slate-500` |
| Texto tenue | `tw:text-slate-400` |

Los estados de éxito, advertencia y error conservan colores semánticos diferenciados. No deben representarse todos con azul.

Cuando una plantilla requiera una identidad cromática distinta, la expresa en su configuración con otras utilidades Tailwind. No se modifica el componente nativo para reconocer esa plantilla.

## 4. Geometría y espaciado

La geometría de referencia debe ser consistente:

| Elemento | Regla | Utilidades habituales |
|---|---|---|
| Radio común | 8 px | `tw:rounded-lg` |
| Borde | 1 px | `tw:border` |
| Espaciado | escala de 4 px | `tw:gap-1`, `tw:gap-2`, `tw:p-3`, `tw:p-4` |
| Transición | breve y discreta | `tw:transition-colors tw:duration-150` |
| Sombra | suave, solo si aporta jerarquía | `tw:shadow-sm` |

No se introducen radios distintos por componente. Las excepciones geométricas solo se permiten cuando responden a la forma semántica del elemento, por ejemplo un avatar circular o un indicador completamente redondo.

## 5. Botones

Los botones deben reutilizar una geometría común: altura, padding, radio, tipografía, alineación y estados.

Variantes de referencia:

- **Principal:** fondo azul, texto blanco y hover azul más oscuro.
- **Secundario:** fondo azul suave, texto azul y borde azul suave.
- **Neutro:** superficie gris clara, texto principal y borde neutro.
- **Discreto:** fondo transparente, sin borde visual salvo que el contexto lo requiera.
- **Destructivo:** colores semánticos de peligro.

Todos deben resolver los estados normal, hover, active, focus-visible y disabled. Los botones de icono deben tener un área interactiva cuadrada y consistente, y un nombre accesible.

Ejemplo de referencia:

```html
<button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-lg tw:bg-blue-600 tw:px-4 tw:py-2 tw:text-sm tw:font-medium tw:text-white tw:transition-colors tw:duration-150 hover:tw:bg-blue-700 focus-visible:tw:outline-2 focus-visible:tw:outline-offset-2 focus-visible:tw:outline-blue-600 disabled:tw:pointer-events-none disabled:tw:opacity-50">
  Guardar
</button>
```

## 6. Tarjetas y paneles

Las tarjetas y paneles deben utilizar una superficie clara, borde neutro y radio común.

Patrón de referencia:

```html
<section class="tw:rounded-lg tw:border tw:border-slate-200 tw:bg-white tw:p-4">
  ...
</section>
```

- El padding debe seguir la escala de espaciado.
- Las sombras se reservan para elementos elevados o flotantes.
- El hover solo se aplica cuando la tarjeta es interactiva.
- Las tarjetas interactivas deben tener focus-visible.
- No se anidan tarjetas sin necesidad.

## 7. Campos y formularios

Los controles de formulario deben compartir altura, padding, radio, tipografía y estados.

Deben contemplar:
- Estado normal con borde neutro.
- Focus visible con énfasis azul.
- Error con color semántico y mensaje asociado.
- Disabled claramente diferenciado.
- Etiqueta visible y asociada al control.

El placeholder no sustituye a la etiqueta.

## 8. Menús, dropdowns y popovers

Todos los menús y paneles flotantes deben seguir una estructura visual coherente:

- Superficie de fondo.
- Borde neutro de 1 px.
- Radio común.
- Sombra discreta.
- Padding y separación consistentes.
- Filas de acción con alineación y área interactiva adecuadas.
- Hover y focus visibles.
- Navegación por teclado y cierre accesible.

No se crean estilos independientes para cada dropdown. Las diferencias entre configuraciones se expresan mediante clases `tw:` declaradas por la plantilla.

## 9. Notificaciones

La campana, el contador, el dropdown y las tarjetas de notificación deben respetar los mismos contratos de botones, paneles, tipografía y espaciado.

- Los botones de icono deben ser cuadrados y tener dimensiones coherentes.
- El contador debe ser legible y contrastado.
- Cada notificación debe tener jerarquía clara entre título, contenido y fecha.
- El hover no debe confundirse con estados de lectura.
- El listado debe tener límites de altura y scroll cuando corresponda.
- La acción para ver todas las notificaciones debe conservar una presentación de acción secundaria.

## 10. Iconografía

Se utiliza la biblioteca de iconos establecida por Bee-core.

No se utilizan emojis, iconos de bibliotecas mezcladas ni SVG decorativos improvisados. Los iconos deben mantener tamaños, alineación y peso visual coherentes.

## 11. Dark mode y estados

Cuando el componente deba funcionar en modo oscuro, se expresan los cambios con variantes Tailwind, por ejemplo `tw:dark:bg-slate-900` y `tw:dark:text-slate-100`.

No se crean reglas CSS para el modo oscuro. Todos los estados deben conservar contraste suficiente y no depender exclusivamente del color para comunicar información.

## 12. Reglas técnicas Tailwind

- Todas las clases de utilidad llevan el prefijo `tw:`.
- Las variantes se escriben con el prefijo configurado, por ejemplo `hover:tw:bg-blue-700`, `focus-visible:tw:ring-2` y `tw:dark:text-slate-100`.
- Las clases que se generan desde configuración deben ser detectables por el escáner de Tailwind o estar incluidas en la safelist correspondiente.
- No se construyen nombres de clase dinámicamente mediante concatenaciones que Tailwind no pueda detectar.
- No se usan estilos inline para resolver presentación.
- No se añaden archivos `.css`, `.scss` o bloques `styles` para componentes nativos.
- No se usan valores arbitrarios como sustituto de una utilidad estándar disponible.
- No se introducen `!important`, selectores de atributos para detectar paletas ni clases de presentación propias.

## 13. Responsividad y accesibilidad

Los componentes deben ser mobile-first y adaptarse a móvil, tablet y escritorio con variantes responsive de Tailwind.

Deben incluir:
- Focus visible.
- Etiquetas y nombres accesibles.
- Contraste suficiente.
- Navegación por teclado.
- Áreas táctiles adecuadas.
- Estados disabled y loading comprensibles.
- Respeto a movimiento reducido cuando existan animaciones.

## 14. Lista de comprobación obligatoria

Antes de cerrar cualquier componente del motor:

- [ ] Toda la presentación utiliza clases Tailwind con prefijo `tw:`.
- [ ] No se ha añadido CSS propio ni una clase de presentación personalizada.
- [ ] No hay colores hexadecimales ni variables CSS para la presentación.
- [ ] El componente no contiene referencias ni condicionales por nombre de plantilla.
- [ ] Las diferencias visuales se declaran en la configuración de plantilla.
- [ ] Botones, tarjetas, campos y dropdowns respetan la geometría común.
- [ ] Están implementados hover, focus-visible, active y disabled cuando proceda.
- [ ] Funciona en modo claro y oscuro cuando corresponda.
- [ ] Es responsive y accesible.
- [ ] Las clases dinámicas son detectables por Tailwind.

**Criterio de aceptación:** un componente del motor no se considera terminado si introduce un sistema visual paralelo a Tailwind o incumple esta guía. Toda excepción debe justificarse explícitamente y aprobarse antes de incorporarse.
