# L16. Diagnóstico de fallas: buffer, OB de error, eventos simulados y tipos de descarga

> Módulo M05 · Prerrequisitos: L02, L15 · Duración estimada: 3-4 h · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

- Leer e interpretar el buffer de diagnóstico (Diagnostics buffer) de la `PLC_Estacion` y exportarlo como evidencia.
- Provocar en S7-PLCSIM V21 fallas de módulo, de estación y de diagnóstico, y observar la reacción de la CPU.
- Programar la reacción de la máquina en los OB de error para que `FB_Station` vaya a `FAULT` de forma controlada.
- Descargar un cambio estructural de DB sin perder datos de producción con la acción "Keep actual values" de V21 en tu S7-1500 con firmware V4.1, y saber qué hacer cuando no se ofrece.

## Prerrequisitos

- L02: modelo de ejecución por OB (eventos, prioridades).
- L15: tablas de observación y comparación online/offline.
- L08: `DB_Recipe` (retentivo) y `DB_Hmi`.
- L14: `PLC_Estacion` (CPU 1511-1 PN) simulando en PLCSIM, con el control de acceso ajustado para que PLCSIM lea y escriba.
- L03: los módulos de E/S de `PLC_Estacion`. La 1511-1 PN no trae E/S integradas, así que cada entrada y salida de la estación vive en un módulo con su propio identificador de hardware; eso es justo lo que necesitas para simular fallas de módulo.

## Por qué importa

En mantenimiento aprendiste que "adivinar" cuesta caro: cambias un sensor bueno, la falla sigue. La CPU ya sabe qué pasó, cuándo y en qué módulo; lo anota en su buffer de diagnóstico. El técnico que abre primero el buffer resuelve en minutos lo que otro resuelve en horas.

La otra mitad del diagnóstico es diseño: ¿qué hace tu máquina cuando se cae una tarjeta de E/S? Si no lo decides tú, lo decide el comportamiento por defecto de la CPU. Y la tercera mitad (sí, en planta siempre hay una tercera) es la descarga: el cambio que arregla la falla no debe borrar las recetas del cliente.

## Tu CPU y su firmware en V21

Varias funciones de esta lección dependen del firmware, así que primero fíjalo. La acción "Keep actual values" de V21 exige "SIMATIC S7-1500 with the latest firmware V4.1" (S01). Para la CPU 1511-1 PN, la hoja de datos de Siemens del número de artículo **6ES7511-1AL03-0AB0** indica firmware **V4.1** y "configurable/integrated from version V21 (FW V4.1) / V18 (FW V3.0)" (S88) [solo se leyó el extracto del buscador, no la hoja completa]. Es decir: tu V21 puede configurar la 1511-1 PN con FW V4.1, y versiones anteriores de TIA no.

Qué hacer en tu proyecto: en las propiedades de `PLC_Estacion` (vista de dispositivos) revisa el número de artículo y la versión de firmware. Si al agregar la CPU en L03 elegiste otro artículo o un firmware anterior, el catálogo de tu V21 te dirá qué versiones ofrece; con un firmware menor que V4.1, "Keep actual values" no aparecerá. Si cambias el firmware del dispositivo en el proyecto, hazlo antes de empezar esta lección y vuelve a compilar.

> **Si usas S7-1200 G2:** Siemens recomienda para la G2 el firmware 4.1.X con TIA Portal V21 o superior (S16). Ese "V4.1" es de la familia S7-1200 G2 y no habilita "Keep actual values", que V21 documenta solo para S7-1500 (S01).

## El buffer de diagnóstico en V21

Según la ayuda de STEP 7 V21 (S53), el buffer está en la vista **Online & diagnostics** de la CPU, carpeta **"Diagnostics"**, grupo **"Diagnostics buffer"**. Es un registro de eventos de la CPU y de sus módulos, con la entrada más reciente arriba. Tiene dos áreas:

| Área | Qué ofrece (S53) |
|---|---|
| Events | Tabla con número, fecha y hora, y nombre del evento; filtro de texto; casilla "CPU time stamp takes into account local PG/PC time"; botón para congelar la vista (la CPU sigue registrando); detalles del evento (ID, módulo, rack/slot, descripción, ayuda, tipo de evento, entrante o saliente); "Open in editor" (abre el bloque en la instrucción que causó el evento, o la vista de dispositivos si fue un módulo); "Save as..." para exportar a .txt |
| Settings | Casillas por clase de evento; "Apply settings as default"; "Output event information in hexadecimal format" |

Siemens recomienda desmarcar la casilla de hora local si tu programa ajusta el reloj con WR_SYS_T o la hora se fija desde la HMI (S53).

Limitación del simulador: S7-PLCSIM no escribe todos los mensajes que escribiría una CPU real (por ejemplo, batería o EPROM), aunque sí simula la mayoría de los errores de programa (S50, 4.7.2).

> Puente Studio 5000: el buffer cumple el papel del registro de fallas mayores/menores del controlador y del estado de módulos que veías en las propiedades del controlador, pero con un historial cronológico y con salto directo al bloque o al módulo.

## Eventos de hardware en S7-PLCSIM V21

PLCSIM V21 permite crear eventos en una SIM view (pestaña Library > "+" junto a "Event") y dispararlos con el botón de disparo del evento (S50, 6.4). Siemens afirma que PLCSIM responde a los eventos "de la misma forma que una CPU física": el programa ejecuta el OB correspondiente y STEP 7 actualiza el estado de diagnóstico, visible en PLCSIM y en STEP 7.

| Evento en PLCSIM | OB que se llama | Parámetros que configuras (S50, 6.4) |
|---|---|---|
| Diagnostic interrupt | OB 82 | LADDR; IO State (Good, Maintenance required, Maintenance demanded, Error); hasta 4 canales por evento (número 0-63, tipo de error como Wire break, Short-circuit, Overload, High/Low limit violated; severidad; dirección Incoming/Outgoing) |
| Hardware interrupt | OB 4x | LADDR; canal y tipo (para instancias S7-1200: Rising/Falling edge y opciones de HSC) |
| Pull or plug | OB 83 | LADDR; causa (IO module removed, IO submodule removed, plugged in, wrong submodule, plugged in with error) |
| Rack or station error | OB 86 | LADDR; causa (Rack or station error occurred / resolved) |

**LADDR** es un entero sin signo de 16 bits que corresponde al **identificador de hardware** (Hardware Identifier) del módulo; en STEP 7 lo encuentras en las constantes de sistema (System constants) de las propiedades del dispositivo (S50, 6.4.2).

Para tu S7-1500 estos son los OB de error que vas a programar en la estación: **OB82** (diagnóstico), **OB83** (retirar/insertar módulo) y **OB86** (falla de rack o estación), los tres simulables con eventos de PLCSIM (S50, 6.4). En foros y otros materiales verás también **OB122** (error de acceso a periferia); el manual de PLCSIM V21 **no** lo incluye entre los eventos simulables: S50 6.4 solo lista OB82, OB4x, OB83 y OB86. Si en "Add new block > Organization block" tu CPU ofrece un OB de error de acceso a periferia, puedes agregarlo, pero ni su comportamiento sin cargar ni la forma de provocarlo en PLCSIM quedaron verificados en V21 [no verificado].

> **Si usas S7-1200 G2:** el manual de PLCSIM lista opciones de interrupción de proceso para "instancias S7-1200" y "S7-1500", sin una fila específica para la G2 [no verificado para G2]. Tampoco se verificó qué OB de error ofrece la 1214C G2: compruébalo en "Add new block > Organization block", donde TIA solo muestra los OB que tu CPU soporta.

Hegamurl muestra estos eventos con PLCSIM V20 en una S7-1500, la misma familia que tu CPU base: tipos de evento (H11, 00:57-01:55), provocar la falla de un módulo (05:47-06:42), "repararla" (07:39) y el OB de error de diagnóstico (11:25). Advierte que PLCSIM se le congeló durante la grabación (09:31): guarda tu proyecto y tu workspace antes de jugar con eventos.

## Programar la reacción: OB de error que alimentan la máquina de estados

Criterio de integrador: **un OB de error no "arregla" nada; deja constancia y le avisa a la secuencia.** La decisión de parar la máquina la toma `FB_Station`, que ya tiene el estado `FAULT` (900) con salidas en estado seguro.

Crea `DB_Diag`, el DB global de diagnóstico de `convenciones.md`, con estos tags. Cada OB escribe **su propio** bit; si los tres compartieran uno, reparar un módulo borraría la falla de otro:

| Tag | Tipo | Uso |
|---|---|---|
| `DB_Diag.moduleFault` | Bool | 1 = un módulo reporta error (lo escribe OB82) |
| `DB_Diag.modulePulled` | Bool | 1 = módulo retirado o que no responde (lo escribe OB83) |
| `DB_Diag.ioStationOk` | Bool, arranque TRUE | 0 = se perdió una estación de periferia (lo escribe OB86) |
| `DB_Diag.ioFault` | Bool | Resumen: hay alguna falla de E/S pendiente (lo escribe solo `FB_Station`) |
| `DB_Diag.lastFaultLaddr` | El mismo tipo que muestre `LADDR` en la interfaz de tu OB82 | Identificador de hardware del último módulo con falla |
| `DB_Diag.faultCount` | UInt | Contador de eventos de E/S |

Código de los tres OB en SCL. Los parámetros de entrada son los que documenta STEP 7 V21 para S7-1500 (S93): OB82 recibe `IO_State` (Word: bit 0 = bueno, bit 4 = error, bit 5 = no disponible) y `LADDR`; OB83 y OB86 reciben `LADDR` y `Event_Class` (`16#39` = falla entrante, `16#38` = regreso):

```scl
// OB82 Diagnostic error interrupt - PLC_Estacion
// Solo registra y avisa; la reaccion de la maquina la decide FB_Station.
// Bit 4 = error, bit 5 = no disponible. Cuando el modulo se repara, el OB se
// llama otra vez con esos bits en 0 y la marca se borra sola.
"DB_Diag".moduleFault := #IO_State.%X4 OR #IO_State.%X5;
"DB_Diag".lastFaultLaddr := #LADDR;
"DB_Diag".faultCount := "DB_Diag".faultCount + 1;
```

```scl
// OB83 Pull or plug of modules
// 16#39 = retirado o no responde; 16#38 = insertado
"DB_Diag".modulePulled := (#Event_Class = 16#39);
"DB_Diag".lastFaultLaddr := #LADDR;
```

```scl
// OB86 Rack or station failure (L20 le agrega el filtro por estacion)
// 16#39 = fallo; 16#38 = regreso
"DB_Diag".ioStationOk := (#Event_Class <> 16#39);
"DB_Diag".lastFaultLaddr := #LADDR;
```

Límite de esta versión: hay un bit por tipo de falla, no por módulo. Si dos módulos fallan a la vez y reparas uno, `moduleFault` se borra antes de tiempo. Para esta estación basta; en una máquina grande se guarda el estado por módulo. Si el tipo de `lastFaultLaddr` no acepta el `LADDR` de alguno de los OB (cada uno lo declara con un tipo de identificador distinto), TIA lo marca al compilar: quita esa línea de OB83 y OB86.

En `FB_Station` **no** agregas otra región que cambie el estado: L10 estableció que `#statState` cambia en un solo lugar. La falla de E/S entra como una causa más de `#tempFaultCond`, en la región "Entradas y condiciones globales" de L10:

```scl
  // Unica escritura de ioFault: junta lo que registraron los tres OB
  "DB_Diag".ioFault := "DB_Diag".moduleFault
    OR "DB_Diag".modulePulled
    OR NOT "DB_Diag".ioStationOk;

  #tempFaultCond := NOT "eStopOk"
    OR "DB_Hmi".conveyor.sts.fault
    OR "DB_Hmi".valveFill.sts.fault
    OR "DB_Hmi".capper.sts.fault
    OR "DB_Hmi".tank.sts.fault      // L12
    OR "DB_Diag".ioFault            // L16: falla de E/S registrada por OB82/83/86
    OR #statStepTimeout
    OR #statBottleLost;
```

Con eso la falla de E/S usa la misma mecánica que las demás: la prioridad global lleva a FAULT desde cualquier estado, y para salir hace falta que la causa haya desaparecido **y** un reset (L10). `DB_Diag.ioFault` se borra cuando llega el evento de regreso: en OB82 con `IO_State` sin error, en OB83 al insertar el módulo y en OB86 cuando la estación vuelve (S93).

**Sobre el STOP por falta de OB:** la guía de programación de Siemens (S09, 2.14) trata el comportamiento ante errores de S7-1200/1500, y L02 resume la tabla del manual de sistema de 2014 (sin OB82, el evento se ignora), pero no se verificó en una página V21 qué hace tu 1511-1 PN si llega un evento de diagnóstico sin OB82 cargado. No lo supongas (ni copies lo que pasaba en una S7-300): es el primer experimento del ejemplo.

## Tipos de descarga y cómo no perder datos

### "Keep actual values" (V21): tu herramienta principal

V21 agrega en el diálogo **"Load preview"** la acción **"Keep actual values"**, que permite cargar cambios estructurales en DB sin reinicializar los valores actuales (S01, What's new STEP 7) [fuente única, oficial]. Con tu 1511-1 PN con FW V4.1 aplica. Requisitos y límites según Siemens:

| Tema | Qué dice V21 (S01) |
|---|---|
| Hardware | SIMATIC S7-1500 con firmware V4.1 |
| Datos | DB con acceso optimizado. La opción solo aparece si **todos** los DB modificados estructuralmente cumplen; si la eliges, aplica a todos los DB de la carga |
| Tipos admitidos | Tipos elementales y estructuras (arreglos multidimensionales, estructuras anidadas, multiinstancias, UDT, tipos con valores con nombre) |
| No se ofrece si cambias | Dimensión de un arreglo, longitud de un String, tipo de dato o retentividad |
| Tampoco se ofrece si | La reserva de memoria (memory reserve) está activa; el DB contiene referencias o tipos de parámetro; hay tags con retentividad "Set in IDB" |
| Efectos | Si cambias el nombre de un tag, su valor actual no se conserva; el tiempo de ciclo puede subir durante la carga; quizá debas recargar la HMI, el servidor web o el servidor OPC UA |

Ojo con la reserva de memoria: si en L08 la activaste en `DB_Recipe` para ampliar sin reinicializar, "Keep actual values" no se ofrecerá para ese DB. Son dos caminos distintos; elige uno por DB y documéntalo.

Lo que no se verificó es si S7-PLCSIM V21 ofrece "Keep actual values" al cargar a una instancia simulada de S7-1500 FW V4.1 [no verificado en PLCSIM]. El paso 6 del ejemplo es el experimento.

### Cuando "Keep actual values" no se ofrece

| Situación | Estrategia | Respaldo |
|---|---|---|
| Cambias solo código (FB/FC) sin tocar la interfaz de DB | Descarga normal; los valores actuales de los DB no cambiados no se tocan | Compara antes (L15) |
| Cambias el valor de arranque de un tag | Recuerda: el valor de arranque no reemplaza el actual hasta una reinicialización | L08 |
| Cambio estructural excluido (tipo, longitud de String, dimensión de arreglo, retentividad) o reserva de memoria activa | Asume reinicialización del DB: (1) guarda los valores actuales, (2) descarga, (3) restaura y verifica | Snapshot o tabla de observación con los valores |
| Necesitas conservar valores como nuevos valores de arranque | Snapshot de los valores actuales y copiarlos como valores de arranque [ruta no verificada en V21] | Bee cap. 13 |

Para guardar valores puedes usar dos herramientas: el **snapshot** de los valores actuales del DB (descrito por Bee para V17, cap. 13; en V21.1 además se pueden borrar snapshots, función "disponible en V21.1, no en tu V21", S02) o una **tabla de observación** con los tags de la receta, donde copias los valores y luego los restauras con "Modify now" (verificado en V21, S53). La guía de programación (S09, 3.2.8) describe la descarga sin reinicialización con reserva de memoria.

> **Si usas S7-1200 G2:** "Keep actual values" no está documentada para la G2 (S01 solo nombra S7-1500 FW V4.1). Usa la tabla de arriba para todo cambio estructural, o la reserva de memoria si la G2 la ofrece en tu V21 [no verificado para G2].

> Seguridad: todo esto lo practicas con PLCSIM. En una CPU real en producción, cualquier descarga exige el procedimiento de cambio de la planta, respaldo previo (.zap y valores), ventana autorizada y la firma del responsable.

## Ejemplo en PLCSIM

1. **Preparar.** Elige uno de los módulos de E/S de `PLC_Estacion` que configuraste en L03 (por ejemplo, el de entradas digitales donde están los sensores B1-B5). Compila y descarga. En la vista de dispositivos, anota en las constantes de sistema (System constants) el Hardware Identifier de ese módulo.
2. **Experimento sin OB82.** No cargues OB82 todavía. En PLCSIM crea el evento `EV_DiagModulo` (Diagnostic interrupt), LADDR = el identificador anotado, IO State = Error, canal 0, tipo "Wire break", dirección Incoming. Dispáralo. **Qué observar:** el estado RUN/STOP de la instancia y la nueva entrada en el buffer de diagnóstico. Anota el resultado: esa es la respuesta de tu 1511-1 PN simulada, y la que documentas.
3. **Con OB82.** Agrega OB82 con el código de arriba y `ioFault` en `#tempFaultCond` de `FB_Station`; descarga. Arranca `SEQ_01_CicloNormal` y, durante `FILL`, dispara el evento. **Resultado esperado:** `DB_Diag.ioFault` = 1, el estado pasa a `FAULT` (900), `fillValveOpen` = 0 y `lampFault` = 1. En el buffer, "Open in editor" te lleva al módulo.
4. **Reparar.** Configura otro evento con IO State "Good" y dispáralo (el código mira `IO_State`: si dejas "Error", la falla no se borra aunque la dirección sea Outgoing). Comprueba que `DB_Diag.moduleFault` regresa a 0; presiona `resetPb` en la SIM table. **Resultado esperado:** la máquina vuelve a `IDLE` solo después de la reparación y del reset.
5. **Retirar módulo y falla de estación.** Repite con un evento "Pull or plug" (OB83, causa "IO module removed") y con uno "Rack or station error" (OB86). El de estación lo retomarás en L20 con la ET 200SP.
6. **Descarga con "Keep actual values".** Escribe valores de prueba en `DB_Recipe` y guárdalos también en una tabla de observación (respaldo). Agrega un tag nuevo en medio de la estructura del DB (sin cambiar tipos ni retentividad) y descarga. **Qué observar:** en "Load preview", si aparece la acción "Keep actual values". Si aparece, elígela y verifica que los valores de prueba siguen ahí y que el tag nuevo tiene su valor de arranque. Si no aparece (reserva de memoria activa, firmware menor que V4.1 o la simulación no lo admite), anota la causa, descarga con reinicialización y restaura desde tu tabla.
7. **Cambio excluido.** Cambia la longitud de un String de `DB_Recipe` (o la retentividad de un tag) y vuelve a descargar. **Resultado esperado según S01:** la acción ya no se ofrece. Restaura desde tu respaldo.
8. Exporta el buffer con "Save as..." a `pruebas/evidencia/buffer-falla-modulo.txt`.

## Práctica

1. OB82, OB83 y OB86 programados según la plantilla de abajo.
2. Casos de prueba P-07 (falla de módulo durante `FILL`) y P-08 (falla de estación en `IDLE`) en tu plan de pruebas, con evento de PLCSIM, criterio de aceptación y el .txt del buffer como evidencia.
3. Procedimiento `docs/procedimiento-descarga.md` de una página: respaldo, comparación, tipo de descarga (con "Keep actual values" o con reinicialización y restauración), verificación y firma.

## Errores comunes

- **Ignorar el buffer y "adivinar".** El buffer dice qué, cuándo y dónde.
- **Suponer el comportamiento sin OB de error.** Pruébalo en tu CPU y anótalo; no copies lo que viste en una S7-300.
- **Buscar en PLCSIM un evento para OB122.** PLCSIM V21 solo simula eventos para OB82, OB4x, OB83 y OB86 (S50, 6.4).
- **Lógica de máquina dentro del OB de error.** El OB registra y avisa; `FB_Station` decide.
- **LADDR equivocado en el evento de PLCSIM.** Debe ser el Hardware Identifier del módulo (S50, 6.4.2).
- **Descargar y perder la receta.** Respalda valores antes de cualquier cambio estructural de DB.
- **Creer que "Keep actual values" aplica a todo.** Solo S7-1500 FW V4.1, DB optimizados, sin reserva de memoria y con las exclusiones listadas (S01).
- **Mezclar reserva de memoria y "Keep actual values" en el mismo DB.** Con la reserva activa, la acción no se ofrece (S01).
- **Renombrar un tag y esperar que conserve su valor.** Con "Keep actual values", un tag renombrado pierde su valor actual (S01).
- **No guardar antes de simular eventos.** PLCSIM puede congelarse (H11, 09:31).

## Plantilla: reacción ante falla de E/S

| Evento | OB | Qué registra | Estado de la máquina | Salidas | Condición de reset | Mensaje para el operador (L19) |
|---|---|---|---|---|---|---|
| Diagnóstico de módulo (entrante) | OB82 | `DB_Diag.moduleFault`, `lastFaultLaddr`, contador | `FAULT` | Válvula cerrada, banda parada, stopper extendido | Evento saliente + `resetPb` | "Falla en módulo de E/S. Revise cableado del módulo indicado." |
| Falla de estación | OB86 | `DB_Diag.ioStationOk` = 0 | `FAULT` | Igual | Estación recuperada + `resetPb` | "Se perdió la periferia descentralizada." |
| Módulo retirado | OB83 | `DB_Diag.modulePulled` | `FAULT` | Igual | Módulo insertado + `resetPb` | "Módulo retirado." |

## Puntos clave

- El buffer de diagnóstico está en Online & diagnostics > Diagnostics > Diagnostics buffer; se exporta con "Save as...".
- PLCSIM V21 simula eventos para OB82, OB4x, OB83 y OB86; LADDR es el identificador de hardware.
- Los OB de error registran y avisan; la máquina de estados decide.
- "Keep actual values" (V21, S7-1500 FW V4.1) carga cambios estructurales de DB sin reinicializar, con exclusiones; siempre respalda antes. Si no se ofrece (o en una G2), respalda, descarga y restaura.

## Quiz

1. ¿Qué información te da una entrada del buffer de diagnóstico y cómo la exportas?
2. ¿Qué evento de PLCSIM usarías para simular que se cayó la periferia descentralizada y qué OB se ejecuta?
3. ¿Qué es el LADDR de un evento de PLCSIM y dónde lo encuentras en STEP 7?
4. Menciona dos requisitos y dos exclusiones de "Keep actual values" en V21.
5. Vas a agregar un tag a `DB_Recipe` en tu 1511-1 PN con FW V4.1. ¿Qué haces antes, durante y después de descargar?
6. En "Load preview" no aparece "Keep actual values". Menciona tres causas posibles.

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Número, fecha y hora, nombre del evento; en detalles: ID, módulo, rack/slot, descripción, ayuda, tipo (OK, Maintenance required, Maintenance demanded, Error) y si es entrante o saliente. Se exporta con "Save as..." a .txt (S53).
2. "Rack or station error" con causa "Rack or station error occurred"; se ejecuta OB86 (S50, 6.4.4).
3. Un entero sin signo de 16 bits igual al identificador de hardware del módulo; se ve en las constantes de sistema de las propiedades del dispositivo (S50, 6.4.2).
4. Requisitos: S7-1500 con FW V4.1; DB con acceso optimizado (todos los DB modificados deben cumplir). Exclusiones: cambio de dimensión de arreglo, de longitud de String, de tipo de dato o de retentividad; también reserva de memoria activa, referencias o tipos de parámetro, y retentividad "Set in IDB" (S01).
5. Antes: comparar online/offline y respaldar los valores actuales (snapshot o tabla de observación, más .zap). Durante: en "Load preview", elegir "Keep actual values" si se ofrece. Después: comprobar los valores contra el respaldo; si hubo reinicialización, restaurarlos con "Modify now". Todo en PLCSIM; en planta, con procedimiento y autorización.
6. Por ejemplo: la CPU no es S7-1500 con FW V4.1; la reserva de memoria está activa; el cambio es excluido (tipo, longitud de String, dimensión de arreglo, retentividad); el DB no es optimizado o tiene referencias, tipos de parámetro o retentividad "Set in IDB" (S01). Con PLCSIM, también puede ser que la simulación no la ofrezca (no verificado).

</details>

## Para profundizar

- **Bee**, cap. 13, págs. 336-358 (descargas, acciones de carga, retentivos, descarga sin reinicialización, snapshots, upload). V17: no incluye "Keep actual values" de V21, pero explica la reserva de memoria y los snapshots que sigues necesitando.
- **Hegamurl**, H11 "PLC Simulation Hardware Events (PLCSIM S7-1500 V20)", misma familia que tu CPU base: 00:57-01:55 (tipos de eventos), 05:47-06:42 (provocar falla), 07:39 (reparar), 09:31 (PLCSIM se cuelga: guarda antes), 11:25 (OB de error).
- **Hegamurl**, H18 "DB's (Data Blocks)... why and how?!" (aprox. 03:09-03:50 DB global frente a DB de instancia; 13:29-15:22 snapshots de valores actuales; 16:06 valores de arranque) [minutos aproximados: el subtítulo automático del video está mal reconocido] (valores de arranque, retentividad, snapshots).

## Estado de verificación

| Afirmación / ruta | Estado | Fuente |
|---|---|---|
| Online & diagnostics > Diagnostics > Diagnostics buffer; áreas, "Open in editor", "Save as..." | Verificado en V21 | S53 |
| Eventos de PLCSIM (OB82, OB4x, OB83, OB86), parámetros, LADDR = Hardware Identifier | Verificado en V21 | S50 6.4 |
| "Keep actual values" en "Load preview": requisitos y exclusiones | Verificado en V21 [fuente única, oficial] | S01 |
| "Keep actual values" en S7-1200 G2 | No documentado: se trata como solo S7-1500 | S01 |
| CPU 1511-1 PN 6ES7511-1AL03-0AB0 con FW V4.1, configurable desde V21 | Extracto de hoja de datos (no leída completa) + S01 ("latest firmware V4.1") | S88, S01 |
| "Keep actual values" con una instancia de PLCSIM | No verificado | — |
| OB122 como evento simulable | No: S50 6.4 no lo lista; comportamiento de OB122 en V21 no verificado | S50 |
| Comportamiento de la 1511-1 PN sin OB82 cargado | No verificado (experimento del ejemplo) | — |
| OB de error disponibles en la 1214C G2 | No verificado | — |
| Opciones de evento específicas para instancias S7-1200 G2 | No verificado | S50 lista S7-1200 y S7-1500 |
| Snapshot de valores actuales y copia a valores de arranque | [ruta no verificada en V21] (Bee, V17) | B01 |
| Borrado de snapshots | Disponible en V21.1, no en tu V21 | S02 |
| Descarga sin reinicialización con reserva de memoria en G2 | No verificado | S09 (V15) |
| Firmware 4.1.X recomendado para G2 con V21 | Verificado [fuente única, oficial] | S16 |
| Parámetros de OB82 (`IO_State`, `LADDR`), OB83 y OB86 (`LADDR`, `Event_Class`) en S7-1500 | Verificado en V21 | S93 |
| Que los eventos de PLCSIM entreguen esos mismos valores al OB | No verificado (pasos 3 a 5 del ejemplo) | — |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S53 | Siemens AG | STEP 7 V21 Help: Reading out the diagnostics buffer of a CPU; Testing with the watch table | https://docs.tia.siemens.cloud/r/en-us/v21/device-and-network-diagnostics/hardware-diagnostics/checking-a-module-for-defects/reading-out-the-diagnostics-buffer-of-a-cpu ; https://docs.tia.siemens.cloud/r/en-us/v21/testing-the-user-program |
| S93 | Siemens AG | STEP 7 V21: Functional description of S7-1500 CPUs, Diagnostic interrupt OB, Pull/plug interrupt OB, Rack error OB (start information) | https://docs.tia.siemens.cloud/r/en-us/v21/functional-description-of-s7-1500-cpus-s7-1500/organization-blocks-s7-1500/description-of-all-types-of-organization-blocks-s7-1500/diagnostic-interrupt-ob-s7-1500 |
| S50 | Siemens AG | S7-PLCSIM online help V21 (cap. 6.4 Event simulation) | https://cache.industry.siemens.com/dl/files/161/109997161/att_1348284/v1/S7-PLCSIM_Help_en-US.pdf |
| S01 | Siemens AG | What's new in V21 – SIMATIC STEP 7 (Keep actual values) | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21/simatic-step-7 |
| S88 | Siemens AG (hoja de datos generada por Siemens, copia de distribuidor) | Datasheet 6ES7511-1AL03-0AB0, CPU 1511-1 PN (FW V4.1; "configurable/integrated from version V21 (FW V4.1) / V18 (FW V3.0)"); solo extracto del buscador | https://www.mouser.lt/datasheet/3/5917/10/6ES75111AL030AB0_datasheet_en.pdf |
| S16 | Siemens AG (SIOS 109986503) | SIMATIC S7-1200 G2 Migration Guideline V1.3 (05/2026) | https://cache.industry.siemens.com/dl/files/503/109986503/att_1345406/v4/109986503_S7-1200G2_MigrationGuideline_DOC_en.pdf |
| S02 | Siemens AG | What's new in TIA Portal V21.1 | https://docs.tia.siemens.cloud/r/en-us/v21.1/what-s-new-in-tia-portal?contentId=XTbdzoW~ePq2u~BZAEtfvg |
| S09 | Siemens AG | Programming Guideline for S7-1200/1500 V1.6 | https://support.industry.siemens.com/cs/attachments/90885040/81318674_Programming_guideline_DOC_v16_en.pdf |
| H11 | Hegamurl | TIA Portal: PLC Simulation Hardware Events (PLCSIM S7-1500 V20) | https://www.youtube.com/watch?v=UWGL6ilusJs |
| H18 | Hegamurl | TIA Portal: DB's (Data Blocks)... why and how?! | https://www.youtube.com/watch?v=osuiU0Rn4OM |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal (V17), cap. 13 | Libro del alumno |
