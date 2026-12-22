# L13. Elegir lenguaje, SCL dentro de LAD y librerías con tipos versionados

> Módulo M04 · Prerrequisitos: L06, L09, L12 · Duración estimada: 3 a 4 horas · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

1. Elegir LAD, SCL o GRAPH para cada bloque con criterios que puedas defender ante un líder de proyecto.
2. Insertar una red SCL dentro de un bloque LAD para resolver un cálculo sin crear un bloque aparte.
3. Guardar `FB_Conveyor`, `FB_Valve` y sus UDT como **tipos** versionados en la librería del proyecto, sacar una versión de prueba, liberarla y actualizar el proyecto; y pasar los tipos a una librería global.

## Prerrequisitos

- L06: ladder mantenible y referencias cruzadas.
- L09: objetos estándar `FB_Conveyor`, `FB_Valve`, `FB_Cylinder` con `typeConveyor`, `typeValve`, `typeCylinder`.
- L11 y L12: SCL, `FB_ValveScl` (pendiente de decisión desde L11), `FC_ScaleAnalog` y `FB_Tank`.

## Por qué importa

En una integradora vas a escuchar dos discusiones: "todo en SCL porque es más moderno" contra "todo en Ladder porque el técnico no lee texto", y la carpeta compartida con `FB_Valve_v2_final_BUENO` copiado entre proyectos sin saber qué versión corre en cada máquina. Esta lección cierra las dos con criterio y con librerías de tipos versionados.

## Cómo elegir el lenguaje

Primero, lo que **no** decide: el rendimiento. Siemens indica que en S7-1200/1500 todos los lenguajes se compilan directo a código máquina con el mismo rendimiento para el mismo tipo de acceso (S09, 2.4). Lo que decide es el problema y quién va a mantener el bloque.

Bee propone preguntarse por el caso de uso de cada bloque: qué controla, cómo encaja con los demás y quién lo va a mantener; y concluye que un proyecto con lenguajes mezclados según la necesidad funciona mejor que uno forzado a un solo lenguaje (B01, cap. 4, págs. 105-110). La guía de estilo de Siemens prefiere SCL para la mayoría de los bloques y deja LAD/FBD para interconectar bloques y para lógica binaria donde el personal de servicio necesita diagnóstico rápido (S10, 4.1.3). Hegamurl, en cambio, usa SCL solo para funciones específicas (H07, 00:27). Ambas posturas ponen al que diagnostica en el centro.

Restricciones de la herramienta que conviene saber antes de elegir (S43):

- Solo se cambia el lenguaje de bloques completos. Entre LAD y FBD puedes ir y venir en S7-1200/1500; un bloque **SCL o GRAPH no se convierte** a otro lenguaje.
- Un FB GRAPH siempre se llama como **instancia única** y necesita más tiempo de procesamiento por su diagnóstico implícito y sus modos de operación. No cabe como multiinstancia dentro de `FB_Station`.
- La CPU 1511-1 PN admite LAD, FBD, STL, SCL y GRAPH, entre otros (S49). STL no se usa en código nuevo del curso: Bee recuerda que la tercera edición de IEC 61131-3 lo dejó obsoleto (B01, cap. 4, pág. 102) [fuente única].

Aplicado a la estación:

| Bloque | Lenguaje | Razón |
|---|---|---|
| `FB_Conveyor`, `FB_Valve`, `FB_Cylinder` | LAD | Enclavamientos, timers y fallas booleanas que el técnico sigue con la vista |
| `FB_Station` | SCL | Máquina de estados con CASE y tabla de salidas (L10) |
| `FC_ScaleAnalog`, `FB_Tank` | SCL | Matemática, arreglos y FOR (L12) |
| Un cálculo dentro de un bloque LAD | Red SCL dentro del LAD | Evita cadenas de cajas MUL/DIV sin crear otro bloque |
| Secuencia larga en una planta que ya mantiene GRAPH | GRAPH (instancia única) | Visualización de pasos en línea; ver demostración de L10 |

Decisión pendiente de L11: `FB_Valve` queda en **LAD** como estándar y `FB_ValveScl` se borra. Las dos versiones pasan las mismas pruebas, pero la válvula es lógica binaria que diagnostica mantenimiento.

## Redes SCL dentro de LAD

En un bloque LAD o FBD puedes insertar redes de lenguaje textual: en S7-1200 redes SCL, y en S7-1500 redes SCL y STL. Se hace con clic derecho sobre la red después de la cual quieres insertar y el comando **"Insert SCL network"** del menú contextual. Mientras la red SCL tiene el foco, el editor ofrece las instrucciones de SCL (S43).

Tres reglas de la documentación V21 (S43):

- Dentro de una red SCL en un bloque LAD no puedes usar `GOTO`.
- Si la **última** red del bloque es SCL, el estado de error del bloque (ENO) lo determina la variable `ENO` de esa red; si es LAD sin bobinas RET, el bloque termina con ENO = TRUE.
- El código SCL insertado en un bloque LAD/FBD se puede probar con puntos de parada (breakpoints) en S7-1500 (S46). Advertencia de Siemens: con breakpoints la CPU queda en HOLD y las salidas conservan su último estado sin pasar a valores seguros, así que nunca se usan con la máquina en operación (S46).

La recomendación de la guía de programación es usar las redes SCL para cálculos matemáticos en lugar de cajas ADD, SUB y similares (S09, 3.6.7). Bee lo resume como mezclar lenguajes sin tener que crear bloques hijos (B01, cap. 4, págs. 110-111).

> **Si usas S7-1200 G2:** la documentación V21 dice "S7-1200: SCL networks" sin nombrar al G2 explícitamente [no verificado para G2]; las redes STL no existen porque el G2 no soporta STL ni GRAPH, y tampoco breakpoints (S40). Depura las redes SCL con el estado del programa (L11).

## Librerías: tipos y copias maestras

Cada proyecto tiene una **librería de proyecto** que se abre, guarda y cierra con él; además puedes crear **librerías globales** que se usan en varios proyectos. Ambas guardan dos clases de elementos (S42):

| | Tipo (type) | Copia maestra (master copy) |
|---|---|---|
| Qué puede ser | FC, FB, PLC data types, named value data types, faceplates, pantallas, estilos, funciones de usuario | Casi cualquier objeto: dispositivos completos, tablas de tags, tablas de observación, grupos de bloques, listas de textos, clases de alarma |
| Relación con el proyecto | Cada uso queda **ligado** a una versión del tipo | Plantilla: lo insertado ya no tiene relación con la librería |
| Versiones | Sí, con estados y liberación | No |
| Dependencias | Los UDT y bloques llamados se tipifican automáticamente | Se copian tal cual |

La guía de estilo lo vuelve regla: FC, FB y PLC data types van como tipos; todo lo demás, en especial OB y tablas de tags, como copia maestra (S10, 4.6.2).

**Choque de vocabulario.** En librerías, Siemens llama *instance* al uso de un tipo en el proyecto: el `FB_Valve` que ves en "Program blocks", marcado con un triángulo negro (S42). No es el DB de instancia ni la multiinstancia `instFillValve` de L07; aquí lo llamamos "uso del tipo".

**Versiones y estados.** El número tiene tres partes: las dos primeras las eliges tú (de 1 a 999) y la tercera es un número de compilación que TIA incrementa solo. Una versión puede estar "in work" (solo faceplates y tipos de datos de HMI), "in test" (todos los demás tipos) o "released"; una versión liberada se abre protegida contra escritura y para cambiarla hay que crear una versión nueva (S42).

**Cambios compatibles e incompatibles.** Desde V17, TIA revisa al liberar si el cambio rompe a quien usa el tipo (S42):

| Objeto | Compatible | Incompatible |
|---|---|---|
| FB | Temp, Constant, **Static**, títulos y comentarios | Input, Output, InOut, Return |
| FC | Temp, Constant, títulos y comentarios | Input, Output, InOut, Return |
| PLC data type | Comentarios | Cualquier cambio de un UDT usado en bloques |
| Named value data type | — | Todo, incluso un comentario |

Con un cambio incompatible, los tipos que llaman al tipo modificado pasan a "in test" al liberar. Esto se traduce directo a tu numeración: primer número para cambios incompatibles (interfaz), segundo para extensiones compatibles. La guía de estilo pide que la primera versión liberada sea 1.0.0 y que cada cambio quede en el encabezado del bloque (S10, 4.6.3); como TIA controla el tercer dígito, la versión completa con corrección de errores la llevas en el encabezado y en la documentación de la librería.

**Tipos y tags globales.** Un bloque sin protección de know-how puede leer DB globales o tags y aun así convertirse en tipo, pero esos objetos **no** se tipifican: en otra CPU faltarán y el bloque queda inconsistente (S42). Es la razón práctica de la regla de L07 (solo datos locales en objetos estándar) y de que `FB_Station`, que lee `IO_Estacion` y `DB_Hmi`, **no** sea tipo.

### El ciclo de vida de una versión

1. **Agregar el tipo.** Con la tarjeta de tareas "Libraries" abierta, arrastra el bloque compilado a la carpeta "Types" de la librería de proyecto. En el diálogo "Add type" escribe nombre, versión, autor y comentario. El tipo nace con una versión liberada marcada "default", ligada al bloque del proyecto; los UDT que usa se tipifican también (S42).
2. **Crear la versión de prueba.** Clic derecho sobre el tipo o sobre su uso en el árbol del proyecto, comando **"Edit type"**, y eliges la CPU que será el entorno de prueba. Solo puede haber una versión "in test" por tipo y ligada a un solo uso (S42).
3. **Probar.** Editas, compilas y descargas a PLCSIM con todas las funciones en línea. Si el proyecto usa librerías, compila hardware y software antes de descargar a S7-PLCSIM; una compilación parcial hace fallar la descarga (S50, 8.25).
4. **Liberar.** Clic derecho, **"Release version"**: TIA revisa la consistencia y abre "Release type version" con versión, autor y comentario, y las opciones "Set dependent types to edit mode", "Update instances in the project" y "Delete unused type versions from the library" (S42).
5. **Actualizar el proyecto.** Si no marcaste la actualización al liberar: clic derecho sobre la librería o el tipo, **"Update types > Project"**. El registro queda en "Common data" del árbol del proyecto (S42).

### Librería global

Créala con el icono "Create new global library" de la paleta "Global libraries" o con "Options > Global libraries > Create new library"; en V21 el archivo tiene extensión `.al21` (S42). Los tipos solo se editan en la librería de proyecto: cuando liberas, arrastras el tipo a la global. Al usar un tipo de la global en otro proyecto, TIA copia ese tipo y sus dependencias a la librería de ese proyecto y liga el uso a esa copia (S42). Si varias personas la comparten en una unidad de red, todos la abren con protección contra escritura (S42).

> **Si usas S7-1200 G2:** las librerías funcionan igual, pero un tipo solo se puede usar en una CPU con la que el bloque sea compatible; un bloque incompatible aparece con un símbolo de incompatibilidad y no compila (S42). Además, la protección de know-how ata el bloque al tipo de CPU y firmware de la última compilación (S10, 4.6.2). Si un objeto estándar debe servir en S7-1500 y en G2, pruébalo en ambas CPU antes de liberarlo.

## Ejemplo en PLCSIM

**Parte A: el mismo cálculo en LAD y en una red SCL.** Crea una FC de prueba `FC_DemoLang` en LAD. Interfaz: Input `liters`, `capacity` (Real); Output `pctLad`, `pctScl` (Real); Temp `tempProd` (Real).

| Red | Lenguaje | Contenido |
|---|---|---|
| 1 | LAD | Comparador `capacity > 0.0` → caja MUL (`liters` × 100.0 → `tempProd`) → caja DIV (`tempProd` / `capacity` → `pctLad`) |
| 2 | LAD | Comparador `capacity <= 0.0` → MOVE 0.0 → `pctLad` |
| 3 | SCL | Código de abajo |

```scl
// Red 3 (SCL): mismo calculo en tres lineas legibles
IF #capacity > 0.0 THEN
  #pctScl := #liters * 100.0 / #capacity;
ELSE
  #pctScl := 0.0;
END_IF;
```

Llámala desde `Main` con dos Real de un DB de prueba, descarga a PLCSIM y observa en una tabla: con 50.0 y 200.0 ambas salidas valen 25.0; con `capacity` = 0.0, ambas valen 0.0. Compara cuántos elementos necesitó cada versión y borra `FC_DemoLang` al terminar.

**Parte B: una versión nueva de `FB_Valve`.** Con `FB_Valve` 1.0 ya liberado como tipo (práctica, paso 2):

1. "Edit type" sobre `FB_Valve`, con `PLC_Estacion` como entorno de prueba. La versión queda "in test".
2. Agrega dos Static, `statOpenCount` (DInt) e `instOpenEdge` (R_TRIG), y al final una red SCL:

```scl
// Contador de aperturas para mantenimiento (Static: cambio compatible)
#instOpenEdge(CLK := #valve.sts.isOpen);
IF #instOpenEdge.Q THEN
  #statOpenCount := #statOpenCount + 1;
END_IF;
```

3. Compila hardware y software, descarga y abre `instStation` en línea. Abre y cierra la válvula de llenado en manual: `instFillValve.statOpenCount` sube. Si conservaste `instTestValve` de L09, su contador también existe y es independiente: un solo tipo, dos multiinstancias.
4. "Release version" como 1.1 con comentario. Como solo cambiaron Static, el diálogo debe proponer "Set dependent types to edit mode" desmarcado (S42).

**Qué esperar al descargar:** agregar Static cambia la estructura de `instStation`. En S7-1500 con firmware V4.1, la acción "Keep actual values" del diálogo "Load preview" permite cargar sin reinicializar si se cumplen sus condiciones; ver L08 (S01) [no verificado con S7-PLCSIM]. Si no se ofrece, se reinicializa `instStation` y la secuencia vuelve a IDLE; en principio los DB que no cambiaron, como `DB_Recipe`, no se recargan [no verificado en V21].

## Práctica

Entregable que hace crecer `EstacionLlenado`:

1. Llena la tabla de decisión de abajo para todos los bloques del proyecto y guárdala en `docs/lenguajes.md`. Borra `FB_ValveScl`.
2. Agrega como tipos a la librería de proyecto `FB_Conveyor`, `FB_Valve`, `FB_Cylinder` y `FB_Tank`, versión 1.0, con tu nombre como autor. Comprueba que `typeConveyor`, `typeValve`, `typeCylinder`, `typeTank` y `FC_ScaleAnalog` aparecieron solos como tipos. Actualiza cada encabezado de bloque a 1.0.0 (S10, 4.6.3).
3. Ejecuta la Parte B y libera `FB_Valve` 1.1.
4. Crea la librería global `LCurso` (prefijo L y máximo 8 caracteres, S10 4.6.1) y arrastra a ella los tipos liberados. Agrega como copias maestras la tabla de tags `IO_Estacion` y la tabla de observación `TestEquipos`.
5. Escribe `docs/librerias.md` con la lista de tipos, versión y tabla de cambios (S10, 4.6). Documenta como desviación de la guía que los bloques no llevan el prefijo de la librería (S10, 4.6.1), igual que las desviaciones de L06.

Criterio de aceptación: los cuatro FB aparecen como tipos liberados con sus UDT; `FB_Valve` muestra la versión 1.1 en el proyecto; el proyecto compila sin errores de consistencia; `LCurso` contiene los tipos y las dos copias maestras.

## Errores comunes

| Error | Consecuencia | Corrección |
|---|---|---|
| Todo en SCL "porque es más moderno" | El técnico de planta no puede seguir un enclavamiento | Tabla de decisión: lógica binaria de equipo en LAD |
| Cajas MUL/DIV encadenadas para una fórmula | Red ilegible y difícil de modificar | Red SCL dentro del LAD (S09, 3.6.7) |
| Librería sin versionado (copiar y pegar bloques) | Nadie sabe qué versión corre en cada máquina | Tipos con versión liberada y registro de cambios |
| Editar el bloque del proyecto en lugar del tipo | No se puede: una versión liberada está protegida | "Edit type", probar y liberar |
| Cambiar la interfaz como si fuera un ajuste menor | Los que llaman al tipo pasan a "in test" y hay que revisar llamadas | Subir el primer número y planear la actualización |
| Tipificar un bloque que lee tags globales | En otro proyecto queda inconsistente | Solo datos locales en objetos estándar (L07) |
| Descargar a PLCSIM con compilación parcial | La descarga falla | Compilar hardware y software (S50, 8.25) |

## Tabla de decisión y checklist de liberación

**Qué lenguaje para qué**

| Si el bloque... | Usa | Comprueba |
|---|---|---|
| Es lógica binaria de un equipo (enclavamientos, timers, fallas) | LAD | ¿Un técnico lo puede diagnosticar en línea sin ayuda? |
| Tiene cálculos, comparaciones encadenadas, arreglos o bucles | SCL | ¿Lo vas a reutilizar? Hazlo FC o FB con interfaz limpia |
| Es LAD pero necesita una fórmula | Red SCL dentro del LAD | ¿Es la última red? Recuerda el ENO |
| Es una secuencia | SCL con CASE (curso) o GRAPH en S7-1500 | GRAPH: instancia única, más tiempo de ciclo |
| Es heredado en STL | Mantener; no escribir STL nuevo | ¿Hay presupuesto para migrarlo? |

**Antes de liberar una versión**

| # | Verificación |
|---|---|
| 1 | La versión "in test" pasó los casos de prueba del objeto en PLCSIM |
| 2 | Sabes si el cambio es compatible o incompatible y elegiste el número |
| 3 | Encabezado del bloque y `docs/librerias.md` actualizados |
| 4 | Comentario de liberación escrito |
| 5 | "Update instances in the project" marcado o actualización planeada |
| 6 | Proyecto compilado sin inconsistencias; tipos copiados a `LCurso` |

## Puntos clave

- Todos los lenguajes rinden igual en S7-1500; elige por el problema y por quién va a diagnosticar.
- La red SCL dentro de LAD resuelve fórmulas sin crear otro bloque; en S7-1500 se puede depurar con breakpoints, nunca con la máquina en operación.
- Tipos para FC, FB y UDT; copias maestras para lo demás.
- "Edit type" crea la versión de prueba; "Release version" revisa consistencia y libera; "Update types > Project" lleva la versión a todo el proyecto.
- Cambiar Static de un FB es compatible; cambiar su interfaz o un UDT usado no lo es.

## Quiz

1. Menciona dos criterios para decidir si un bloque va en LAD o en SCL.
2. ¿Qué diferencia hay entre una copia maestra y un tipo?
3. Agregas una Static a `FB_Valve` y liberas la versión. ¿Es un cambio compatible? ¿Qué pasaría si en vez de eso agregaras un campo a `typeValve`?
4. ¿Por qué `FB_Station` no se guarda como tipo?
5. ¿Qué ventajas tiene la librería global frente a copiar bloques entre proyectos?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Quién lo va a mantener y diagnosticar (lógica binaria que sigue el técnico: LAD) y el tipo de problema (cálculos, arreglos y bucles: SCL). El rendimiento no es criterio, porque todos los lenguajes compilan a código máquina con el mismo rendimiento (S09, 2.4; S10, 4.1.3; B01, cap. 4).
2. La copia maestra es una plantilla: lo que insertas ya no se relaciona con la librería y no tiene versiones. El tipo queda ligado a una versión; se cambia con "Edit type", se libera y todos sus usos se actualizan desde un punto central (S42; S09, 3.7).
3. Sí: en un FB, los cambios en Static son compatibles y los tipos que lo usan no cambian de estado. Un cambio en un UDT usado en bloques es incompatible: quien lo use pasa a "in test" y corresponde subir el primer número de versión (S42).
4. Porque lee tags de `IO_Estacion` y DB globales. Esos objetos no se tipifican y en otro proyecto faltarían; además es específico de esta máquina y no se reutiliza (S42; L07).
5. Un solo lugar para los objetos estándar, versiones trazables, dependencias copiadas solas y actualización con "Update types > Project" (S42; S09, 3.7).

</details>

## Para profundizar

- **Bee** (B01): cap. 4, págs. 94-115 (lenguajes disponibles, elegir por caso de uso, mezclar redes SCL en LAD, memoria de GRAPH, diferencias con otras marcas); cap. 1, págs. 19-31 (instrucciones y librerías: tipos, copias maestras, librería global). Bee usa V17: las rutas de menú y la ubicación de paneles pueden diferir de V21; usa las de esta lección. En el PDF, suma 17.
- **Hegamurl**: H07 "IF THEN ELSE ELSIF in SCL", 00:27 (cuándo usar SCL, opinión del autor; V15/V16).
- **Siemens**: Programming Guideline (S09), 2.3, 2.4, 3.6.7 y 3.7; Programming Styleguide (S10), 4.6.

## Estado de verificación

| Afirmación o ruta | Estado | Fuente |
|---|---|---|
| Redes SCL en LAD/FBD (S7-1200: SCL; S7-1500: SCL y STL); comando "Insert SCL network"; sin GOTO; ENO según la última red | Verificado en V21 | S43 |
| Cambio de lenguaje solo por bloque completo; SCL y GRAPH no convertibles; LAD ↔ FBD en S7-1200/1500 | Verificado en V21 | S43 |
| FB GRAPH siempre como instancia única; más tiempo de procesamiento | Verificado en V21 | S43 |
| Lenguajes de la CPU 1511-1 PN (6ES7511-1AL03-0AB0, FW V4.1) | Verificado en la colección de manuales S7-1500 V21 | S49 |
| Breakpoints en S7-1500 para SCL dentro de LAD; advertencias de seguridad (HOLD, salidas sin valor seguro) | Verificado en V21 | S46 |
| Que S7-PLCSIM V21 soporte breakpoints | No verificado | — |
| Librería de proyecto y global; tipos vs copias maestras; elementos tipificables | Verificado en V21 | S42 |
| Diálogo "Add type"; "Edit type"; "Release version" y sus opciones; "Update types > Project"; registro en "Common data" | Verificado en V21 | S42 |
| Numeración de versiones (1-999 + build), estados in work / in test / released | Verificado en V21 | S42 |
| Tabla de cambios compatibles e incompatibles | Verificado en V21 | S42 |
| "Options > Global libraries > Create new library"; extensión `.al21` | Verificado en V21 | S42 |
| Bloques con acceso a tags/DB globales pueden ser tipo, pero esos objetos no se tipifican | Verificado en V21 | S42 |
| Compilar HW y SW antes de descargar a PLCSIM si se usan librerías | Verificado (manual PLCSIM V21) | S50 |
| "Keep actual values" en "Load preview" con S7-1500 FW V4.1 | Verificado en What's new V21; comportamiento con S7-PLCSIM no verificado | S01 |
| SCL networks en S7-1200 G2 | No verificado explícitamente (la página dice "S7-1200") | S43 |
| STL obsoleto en IEC 61131-3 ed. 3 | [fuente única] | B01 |
| Prefijo L y 8 caracteres para librerías; versión 1.0.0; FC/FB/UDT como tipos | Guía de estilo 2015 | S10 |
| Nombre de la tarjeta "Libraries" y paleta "Global libraries" | Verificado en V21 (textos de procedimiento) | S42 |
| Nombres nuevos introducidos: librería global `LCurso`, `FC_DemoLang` (temporal), Static `statOpenCount` e `instOpenEdge` en `FB_Valve` 1.1, `docs/lenguajes.md`, `docs/librerias.md` | Registrados en `convenciones.md` | — |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S01 | Siemens AG | What's new in V21 — SIMATIC STEP 7 | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21/simatic-step-7 |
| S09 | Siemens AG | Programming Guideline for S7-1200/1500, V1.6 (2018) | https://support.industry.siemens.com/cs/ww/en/view/81318674 |
| S10 | Siemens AG | Programming Styleguide for S7-1200/S7-1500, V1.1 (2015) | https://cache.industry.siemens.com/dl/files/084/109478084/att_851379/v1/81318674_Programming_Styleguide_DOCU_v11_en.pdf |
| S40 | Siemens AG | STEP 7 V21: Automation system S7-1200 G2 compared with S7-1200 and S7-1500 | https://docs.tia.siemens.cloud/r/en-us/v21/functional-description-of-s7-1200-g2-cpus-s7-1200-g2/automation-system-s7-1200-g2-compared-with-s7-1200-and-s7-1500-s7-1200-g2 |
| S42 | Siemens AG | TIA Portal V21: Using libraries (Library basics; Basics on master copies; Basics on types; State of type versions; Adding types to the project library; Block requirements; Referencing of objects within a block; Compatible and incompatible changes of referenced types; Creating a test version of a type; Release versions; Updating the project to the latest versions; Creating a global library; Adding types to a global library; Using types from a global library) | https://docs.tia.siemens.cloud/r/en-us/v21/using-libraries/library-basics · https://docs.tia.siemens.cloud/r/en-us/v21/using-libraries/using-types-and-their-versions/basics-on-types · https://docs.tia.siemens.cloud/r/en-us/v21/using-libraries/using-types-and-their-versions/working-with-types-in-the-project-library/compatible-and-incompatible-changes-of-referenced-types · https://docs.tia.siemens.cloud/r/en-us/v21/using-libraries/using-types-and-their-versions/working-with-types-in-the-project-library/release-versions · https://docs.tia.siemens.cloud/r/en-us/v21/using-libraries/using-global-libraries/creating-a-global-library |
| S43 | Siemens AG | STEP 7 V21: Creating LAD programs (Using networks; Inserting networks); Program editor (Rules for changing the programming language); Creating GRAPH programs (GRAPH programming language) | https://docs.tia.siemens.cloud/r/en-us/v21/creating-lad-programs/working-with-networks/using-networks · https://docs.tia.siemens.cloud/r/en-us/v21/creating-lad-programs/working-with-networks/inserting-networks · https://docs.tia.siemens.cloud/r/en-us/v21/program-editor/changing-the-programming-language/rules-for-changing-the-programming-language · https://docs.tia.siemens.cloud/r/en-us/v21/creating-graph-programs-s7-300-s7-400-s7-1500/basic-information-on-graph-s7-300-s7-400-s7-1500/graph-programming-language-s7-300-s7-400-s7-1500 |
| S46 | Siemens AG | STEP 7 V21: Testing with breakpoints (Introduction; Rules; Safety information) | https://docs.tia.siemens.cloud/r/en-us/v21/testing-the-user-program/testing-with-breakpoints-s7-300-s7-400-s7-1500/introduction-to-testing-with-breakpoints-s7-300-s7-400-s7-1500 · https://docs.tia.siemens.cloud/r/en-us/v21/testing-the-user-program/testing-with-breakpoints-s7-300-s7-400-s7-1500/safety-information-for-testing-with-breakpoints-s7-300-s7-400-s7-1500 |
| S49 | Siemens AG | Manual Collection S7-1500/ET 200MP (V21): CPU 1511-1 PN (6ES7511-1AL03-0AB0) Technical specifications | https://docs.tia.siemens.cloud/r/simatic_s7_1500_et_200mp_manual_collection_enus_21/device-specific-information/central-processing-units/cpu-1511-1-pn-6es7511-1al03-0ab0/technical-specifications/technical-specifications |
| S50 | Siemens AG | S7-PLCSIM online help, Operating Manual, V21, 11/2025 (A5E46238743-AJ), 8.25 | https://cache.industry.siemens.com/dl/files/161/109997161/att_1348284/v1/S7-PLCSIM_Help_en-US.pdf |
| H07 | Hegamurl | TIA Portal: IF THEN ELSE ELSIF in SCL | https://www.youtube.com/watch?v=kc4BmLucoXw |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal (V17, 2022) | Libro del alumno (PDF local) |
