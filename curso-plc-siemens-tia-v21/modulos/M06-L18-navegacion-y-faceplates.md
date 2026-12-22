# L18. Navegación, plantillas y faceplates ligados a UDT

> Módulo M06 · Prerrequisitos: L09, L13, L17 · Duración estimada: 4 h · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

- Diseñar la estructura de pantallas de la estación (Principal, Manual, Recetas, Alarmas, Diagnóstico) con navegación de ida y regreso.
- Crear un faceplate (`FP_Valve`) cuya interfaz es el PLC data type `typeValve` de L09.
- Abrir el faceplate como ventana emergente (pop-up) y operar cada instancia de forma independiente.
- Revisar una pantalla con una lista de calidad antes de entregarla.

## Prerrequisitos

- L09: `typeValve` con secciones `cmd`, `sts`, `par`, `flt` y `FB_Valve` con InOut de ese tipo.
- L13: librería de proyecto y tipos versionados (aquí la usas desde el lado HMI).
- L17: `HMI_Estacion` (MTP700 Unified Comfort) simulando junto con PLCSIM y `PLC_Estacion` (CPU 1511-1 PN).

## Por qué importa

En L09 hiciste un objeto estándar en la PLC: un FB, un UDT, una instancia por equipo. Si en la HMI copias y pegas el mismo grupo de botones para cada válvula y cambias tags a mano, perdiste la mitad del beneficio: un cambio de diseño se vuelve N cambios, y uno se te olvida. El faceplate es la contraparte HMI del objeto estándar: **un tipo, muchas instancias, una sola interfaz.**

La navegación es la otra cara: el operador debe llegar en dos toques a cualquier pantalla y siempre poder regresar. Si se pierde, llama a mantenimiento, y mantenimiento te llama a ti.

## Qué es un faceplate en WinCC Unified V21

Según Siemens (S58, "Basics of faceplates"):

- Un faceplate es un grupo definido por el usuario de objetos de visualización y operación, una "pantalla pequeña" reutilizable, también llamada **HMI block**. Conviene para objetos de planta repetidos con la misma estructura de datos: válvulas, motores, tanques.
- Sigue el modelo **tipo/instancia**: el tipo de faceplate se crea en la **librería de proyecto** (project library), se versiona y se administra ahí; la instancia es un **faceplate container** que colocas en la pantalla y que queda ligado a la versión de la que se creó.
- Tiene interfaces para **tags** (por ejemplo, tags de PLC y tipos de datos de usuario), **propiedades** (interface properties) y **eventos** (interface events). Los tags locales pasan información dentro del faceplate.
- Cambiar una versión del faceplate afecta de inmediato a todas las instancias de esa versión.
- Soporta scripts, de modo que un faceplate puede abrir otro en una ventana emergente.

Dispositivos: la página "Device dependency of faceplates" de V21 lista como compatibles "Panels / WinCC Runtime Advanced", "SIMATIC Unified Panels" y "SIMATIC WinCC Unified PC", y dice que la funcionalidad depende de la versión de dispositivo más baja del tipo (S58). Tu MTP700 Unified Comfort es un SIMATIC Unified Panel, así que el faceplate aplica directamente. La página no distingue entre Unified Basic y Unified Comfort; si usas el MTP700 Unified Basic alternativo, la inclusión es una interpretación [no verificado explícitamente para Unified Basic].

> Bee (cap. 11) y Hegamurl (H26) muestran faceplates en WinCC clásico. En Unified el concepto tipo/instancia/versiones es el mismo, pero cambian el editor ("Faceplate types"), la forma de abrir pop-ups (scripts JavaScript) y la propiedad de suspender faceplates no visibles (S03).

## Ligar el faceplate al PLC data type

Procedimiento documentado por Siemens en V21 (S58, "Using a PLC user data type (RT Unified)"):

**Requisitos:** controlador S7-1200 o S7-1500 configurado (tu 1511-1 PN cumple), HMI configurada, al menos un PLC data type y un tag de PLC basado en él, el tipo de faceplate abierto y una pantalla creada.

1. Arrastra el PLC data type (`typeValve`) desde el árbol a la carpeta **"Types"** de la librería de proyecto. Así el UDT queda versionado (enlaza con L13).
2. Crea el tag de PLC con tipo `typeValve`.
3. En el editor **"HMI tags"**, crea un tag HMI, elige la conexión a la PLC en "Connection" y lígalo al tag de PLC basado en el UDT.
4. En el editor **"Faceplate types"**, pestaña **"Tag interface"**, crea un tag de interfaz con tipo **"PLCUDT"** y en "User data type structure" elige `typeValve` de la librería (o arrastra la versión del UDT a "<Add>").
5. Libera (release) el tipo de faceplate.
6. Inserta la instancia en la pantalla y, en el Inspector, **"Properties > Properties > Miscellaneous > Interfaces"**, asigna el tag HMI en la columna "Static value".

Cadena resultante: tag de PLC → tag HMI → instancia del faceplate.

Reglas y avisos de Siemens (S58):

- No uses más de una versión de un mismo PLC data type dentro de un tipo de faceplate.
- Si cambias la versión del UDT, la versión ligada en el faceplate **no** se actualiza sola: usa "Clean up inconsistencies" en el menú contextual del tipo, o actualiza la versión del UDT en la interfaz de tags y libera.
- Si pones el UDT "In test", el faceplate pasa a "In progress"; al liberar el UDT revisa la referencia.
- UDT grandes o muy anidados vuelven lento asignar el UDT y abrir el faceplate.

### Dónde viven las estructuras typeValve

Para que el patrón sea limpio, las estructuras de cada válvula viven en `DB_Hmi` y se pasan al InOut de su `FB_Valve`:

| Tag en `DB_Hmi` | Tipo | Conectado a |
|---|---|---|
| `valveFill` | `typeValve` | InOut de `instFillValve` (`FB_Valve`) dentro de `FB_Station`; salida física `fillValveOpen` |
| `valveTest` | `typeValve` | InOut de `instTestValve`, segunda instancia solo para validar el faceplate (opcional; puedes borrarla después) |

La llamada de `instFillValve` ya existe en la región "Objetos de equipo" de `FB_Station` (L10) y no cambia: la salida física `fillValveOpen` la escribe el propio objeto por `openOut`, así que no la vuelvas a escribir desde `sts.isOpen` (serían dos escrituras de la misma salida, L02).

Si al reescribir `FB_Station` en SCL (L10) no conservaste la válvula de prueba de L09, agrégala en esa misma región, con `instTestValve : FB_Valve` y `statTestValveOut : Bool` en Static:

```scl
  #instTestValve(interlockOk := TRUE,
                 openOut => #statTestValveOut,
                 valve := "DB_Hmi".valveTest);
```

Lo importante es que la HMI vea una estructura `typeValve` por equipo.

## Faceplate como ventana emergente

Siemens documenta en V21 dos formas (S58, "Configure faceplate as pop-up"):

| Desde | Función | Cierre |
|---|---|---|
| Fuera de un tipo de faceplate (p. ej., un botón en la pantalla `Main`) | `UI.OpenFaceplateInPopup(...)` con tipo y versión completa (puntos y espacios cambiados por guion bajo), título y el parámetro con los tags e interfaces | Botón con `po.Close()`; por defecto la ventana se queda abierta hasta cerrarla o hasta salir del runtime, salvo que actives el cierre al salir de la pantalla |
| Dentro de un tipo (un faceplate pequeño abre su detalle) | `Faceplate.OpenFaceplateInPopup(...)`; ambos tipos deben tener tags e interfaces con los mismos nombres y tipos | `Faceplate.Close()`; por defecto se cierra al salir del faceplate o de la pantalla |

El evento del objeto se configura en "Properties > Events" con "Convert function to script". Restricciones: solo están disponibles en runtime las versiones de faceplate usadas en el dispositivo; nombres generados dinámicamente no se resuelven; no se pasan listas de gráficos (S58).

Diseño recomendado para la estación: un faceplate pequeño `FP_ValveIcon` (símbolo con color por estado) en la pantalla `Main` que, al tocarlo, abre `FP_ValveDetail` como pop-up con modo Auto/Manual, botones Abrir/Cerrar y el bit de falla. Los límites de configuración del MTP700 Unified Comfort no se verificaron (scripts, objetos por pantalla) en una fuente V21 [no verificado]: vigila los mensajes de compilación y, por criterio, usa scripts solo donde una función de sistema no alcance.

> Si usas el **MTP700 Unified Basic** alternativo: el manual V20 le da un límite de 50 scripts (S52) [verificado en V20, pendiente confirmar en V21]; cada pop-up y cada botón de navegación por script cuenta en ese presupuesto.

## Navegación

Cambio de pantalla verificado en V21 (S58): en el botón, "Events" > **"Click left mouse button"** > "Add script"; en **"Code templates > HMIRuntime > Screen"** elige **"Change base screen"** y escribe el nombre de la pantalla destino.

Estructura propuesta (decisión de diseño del curso, no de Siemens):

| Pantalla | Contenido | Navega a | Regreso |
|---|---|---|---|
| `Main` | Estado, marcha/paro, nivel, contador, iconos de válvula y banda | Todas | — |
| `Manual` | Faceplates en modo manual, solo si `autoSel` = 0 | `Main` | Botón "Inicio" |
| `Recipes` | Parámetros de `DB_Recipe` | `Main` | Botón "Inicio" |
| `Alarms` | Control de alarmas (L19) | `Main` | Botón "Inicio" |
| `Diagnostics` | `DB_Diag` de L16, contador de fallas | `Main` | Botón "Inicio" |

Para no repetir la barra de botones en cada pantalla, hazla un faceplate `FP_NavBar` y colócala igual en todas: un cambio, todas actualizadas. V21 también documenta "screen windows", historial de navegación y pantalla de inicio (títulos de S58: "Screen window", "Setting navigation history", "Defining the start screen"); no se detallan aquí porque esas páginas no se leyeron completas. Si usas el MTP700 Unified Basic alternativo, recuerda que admite 5 objetos de "Controls" por pantalla (S52, V20); si usas ventanas de pantalla, cuéntalas.

## Ejemplo en PLCSIM

1. Crea `FP_Valve` (o el par `FP_ValveIcon`/`FP_ValveDetail`) con interfaz `PLCUDT` = `typeValve`. Libera el tipo.
2. Crea los tags HMI `valveFill` y `valveTest` ligados a `DB_Hmi`.
3. En `Main`, coloca dos instancias y asigna cada tag en "Interfaces".
4. Arranca la simulación (HMI primero, luego PLCSIM; L17). Pon `autoSel` = 0 en la SIM table (la estación pasa a MANUAL y `FB_Station` pone `manMode` = 1 en sus equipos) y `bottleAtFill` = 1 (el interbloqueo de la válvula de llenado solo deja abrir con botella en B2, L09).
5. Abre el pop-up de `valveFill` y presiona "Abrir". **Resultado esperado:** `"DB_Hmi".valveFill.cmd.manOpen` cambia, `FB_Valve` responde y `fillValveOpen` = 1; `valveTest` no cambia. Pon `bottleAtFill` = 0: la válvula se cierra aunque sigas pidiendo "Abrir" (interbloqueo en la llamada).
6. Abre el pop-up de `valveTest` y comprueba lo inverso. **Qué observar:** dos instancias, un solo tipo, datos independientes.
7. Navega `Main` → `Manual` → `Main` → `Diagnostics` → `Main`. **Resultado esperado:** siempre hay regreso.
8. Cambia el color de "abierta" en el tipo, crea versión nueva y libera. **Resultado esperado:** al actualizar las instancias, ambas cambian.

## Práctica

1. Cinco pantallas de la tabla de navegación, con `FP_NavBar`.
2. Faceplate de válvula con modos Auto/Manual ligado a `typeValve`, y el mismo patrón para la banda con `typeConveyor`.
3. Mapa de navegación (mermaid) en `docs/hmi/navegacion.md`:

```mermaid
graph LR
  Main --> Manual --> Main
  Main --> Recipes --> Main
  Main --> Alarms --> Main
  Main --> Diagnostics --> Main
```

4. Caso de prueba P-10 "Operación manual de válvula desde faceplate" en el plan de pruebas.

## Errores comunes

- **Copiar y pegar objetos en vez de faceplate.** Cada cambio futuro se multiplica.
- **Tags fijos dentro del faceplate.** Todo lo que cambia por equipo va en la interfaz.
- **Dos versiones del mismo UDT en un faceplate**, o UDT actualizado sin limpiar inconsistencias (S58).
- **Navegación sin regreso** o pantallas a las que solo se llega por un camino.
- **Demasiada información por pantalla**; en los 7" del MTP700 menos es más.
- **Resolver con scripts lo que hace una función de sistema.** Más scripts, más mantenimiento; en el Unified Basic alternativo, además, un tope de 50 (S52).
- **Esperar que los faceplates de Comfort se importen tal cual a Unified.** Son tecnologías distintas (ver L19A).

## Checklist de revisión de pantalla

- [ ] Cada pantalla tiene título y botón de regreso a `Main`
- [ ] Todos los objetos repetidos son instancias de faceplate
- [ ] Ningún tag fijo dentro de un tipo de faceplate
- [ ] Colores con significado consistente (marcha, paro, falla) en todas las pantallas
- [ ] Botones de operación manual solo habilitados en `MANUAL` (lo valida la PLC, no solo la HMI)
- [ ] Textos en el idioma del operador, sin abreviaturas crípticas
- [ ] Scripts contados frente al límite del panel
- [ ] Tipos de faceplate liberados (sin "In progress")

## Puntos clave

- El faceplate es el objeto estándar de la HMI: tipo en la librería, instancias en las pantallas, interfaz ligada a un PLC data type.
- La cadena es tag de PLC → tag HMI → instancia del faceplate.
- Los pop-ups se abren con `UI.OpenFaceplateInPopup` o `Faceplate.OpenFaceplateInPopup`.
- Navegación: "Change base screen" en "Click left mouse button", siempre con regreso.

## Quiz

1. ¿Qué es un faceplate y qué tres tipos de interfaz ofrece en Unified V21?
2. ¿Cuáles son los pasos para que un faceplate use `typeValve` como interfaz?
3. Actualizaste `typeValve` a una nueva versión y el faceplate marca inconsistencia. ¿Qué haces?
4. ¿Qué diferencia hay entre abrir un pop-up con `UI.OpenFaceplateInPopup` y con `Faceplate.OpenFaceplateInPopup`?
5. ¿Cómo se configura el cambio de pantalla en un botón de Unified V21?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Un grupo reutilizable de objetos de visualización y operación (HMI block) con modelo tipo/instancia; interfaces de tags, de propiedades y de eventos (S58).
2. Llevar el UDT a "Types" de la librería de proyecto; crear el tag de PLC de ese tipo; crear el tag HMI ligado; en "Faceplate types" > "Tag interface" crear un tag "PLCUDT" con la estructura `typeValve`; liberar; insertar la instancia y asignar el tag en "Interfaces" (S58).
3. "Clean up inconsistencies" en el menú contextual del tipo, o abrir la versión, actualizar la versión del UDT en la interfaz de tags y liberar (S58).
4. `UI.OpenFaceplateInPopup` se usa fuera de un tipo y le pasas todos los tags e interfaces; `Faceplate.OpenFaceplateInPopup` se usa dentro de un tipo y el pop-up hereda tags e interfaces con los mismos nombres. Por defecto, el primero queda abierto hasta cerrarlo; el segundo se cierra al salir del faceplate o de la pantalla (S58).
5. "Events" > "Click left mouse button" > "Add script", y desde "Code templates > HMIRuntime > Screen" la función "Change base screen" con el nombre de la pantalla (S58).

</details>

## Para profundizar

- **Bee**, cap. 10, págs. 272-290 (propiedades, eventos, scripts), cap. 11, págs. 292-304 (faceplates, V17) y cap. 12, págs. 306-310 (navegación). Basado en WinCC clásico/V17; los scripts de Unified son JavaScript.
- **Hegamurl**, H05 (Comfort, V15): 14:14 (switch) y 20:13 (tags HMI).
- **Hegamurl**, H26 "HMI Faceplates Part 3 - UDT implementation" (02:13 crear la UDT (start, stop, nivel de apertura); 05:53 llevar la UDT a la librería del proyecto para que la HMI la vea; 07:19 elegir la UDT en la interfaz del faceplate; 12:27 liberar versión y ligar cada instancia a su válvula) (faceplates con UDT en Comfort).

## Estado de verificación

| Afirmación / ruta | Estado | Fuente |
|---|---|---|
| Conceptos de faceplate (tipo, container, versiones, interfaces, scripts) | Verificado en V21 | S58 |
| Dispositivos compatibles: "SIMATIC Unified Panels" (incluye tu Unified Comfort Panel) | Verificado en V21; inclusión del Unified Basic Panel alternativo es interpretación | S58 |
| Procedimiento PLCUDT ("Types", "HMI tags", "Faceplate types" > "Tag interface", "Interfaces" > "Static value") | Verificado en V21 | S58 |
| `UI.OpenFaceplateInPopup`, `Faceplate.OpenFaceplateInPopup`, `po.Close()`, `Faceplate.Close()` | Verificado en V21 | S58 |
| "Click left mouse button" + "Code templates > HMIRuntime > Screen" > "Change base screen" | Verificado en V21 | S58 |
| Límites del Unified Basic Panel alternativo (5 controls por pantalla, 50 scripts) | [verificado en V20, pendiente confirmar en V21] | S52 |
| Límites de configuración del MTP700 Unified Comfort | No verificado | — |
| Screen windows, historial de navegación, pantalla de inicio | Solo títulos vistos; contenido no verificado | S58 (navegación) |
| Cómo cuentan los scripts de tipos de faceplate en el límite | No verificado | — |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S58 | Siemens AG | WinCC Unified V21: Configuring screens (faceplates: Basics, Device dependency, Using a PLC user data type, Configure faceplate as pop-up; Example: Configure the system function "Screen change") | https://docs.tia.siemens.cloud/r/en-us/v21/configuring-screens-rt-unified/configuring-faceplates-rt-unified ; https://docs.tia.siemens.cloud/r/en-us/v21/configuring-screens-rt-unified/triggering-events-rt-unified/example-configure-the-system-function-screen-change-rt-unified |
| S52 | Siemens AG | Unified Basic Panels, Betriebsanleitung TIA V20 (12/2024) (solo para la alternativa Unified Basic) | https://cache.industry.siemens.com/dl/files/042/109977042/att_1309016/v1/HWUnifiedBasicPanelsdeDE_de-DE.pdf |
| S03 | Siemens AG | Liesmich TIA Portal Updates (V21) | https://docs.tia.siemens.cloud/r/de-de/v21-updates/liesmich-tia-portal-updates |
| K05 | Hans Schrynemakers | PLC Skill Tree – Store (secuencia PLC → HMI) | https://www.plcskilltree.com/store |
| H05 | Hegamurl | TIA Portal: HMI/TP Integration | https://www.youtube.com/watch?v=cUN7lic-1hE |
| H26 | Hegamurl | TIA Portal: HMI Faceplates Part 3 - UDT implementation | https://www.youtube.com/watch?v=vxVSMVLh2Mw |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal (V17), caps. 10-12 | Libro del alumno |
