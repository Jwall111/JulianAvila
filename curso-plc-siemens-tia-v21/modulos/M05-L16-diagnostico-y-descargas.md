# L16. Diagnóstico de fallas: buffer, OB de error, eventos simulados y tipos de descarga

> Módulo M05 · Prerrequisitos: L02, L15 · Duración estimada: 3 h · Versión: TIA Portal V21

## Objetivo

Al terminar esta lección podrás:

- Leer e interpretar el buffer de diagnóstico (Diagnostics buffer) de la `PLC_Estacion` y exportarlo como evidencia.
- Provocar en S7-PLCSIM V21 fallas de módulo, de estación y de diagnóstico, y observar la reacción de la CPU.
- Programar la reacción de la máquina en los OB de error para que `FB_Station` vaya a `FAULT` de forma controlada.
- Elegir cómo descargar un cambio sin perder datos de producción en una S7-1200 G2, sabiendo que "Keep actual values" de V21 es solo para S7-1500.

## Prerrequisitos

- L02: modelo de ejecución por OB (eventos, prioridades).
- L15: tablas de observación y comparación online/offline.
- L08: `DB_Recipe` (retentivo) y `DB_Hmi`.
- L14: haber confirmado que tu licencia permite simular la 1214C G2 en PLCSIM (paso obligatorio de L14). Sin eso, esta lección se queda en lectura.

## Por qué importa

En mantenimiento aprendiste que "adivinar" cuesta caro: cambias un sensor bueno, la falla sigue. La CPU ya sabe qué pasó, cuándo y en qué módulo; lo anota en su buffer de diagnóstico. El técnico que abre primero el buffer resuelve en minutos lo que otro resuelve en horas.

La otra mitad del diagnóstico es diseño: ¿qué hace tu máquina cuando se cae una tarjeta de E/S? Si no lo decides tú, lo decide el comportamiento por defecto de la CPU. Y la tercera mitad (sí, en planta siempre hay una tercera) es la descarga: el cambio que arregla la falla no debe borrar las recetas del cliente.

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

El manual lista opciones de interrupción de proceso para "instancias S7-1200" y "S7-1500", pero no trae una fila específica para S7-1200 G2 [no verificado para G2]. Tampoco verifiqué en V21 qué OB de error ofrece la 1214C G2: compruébalo en "Add new block > Organization block", donde TIA solo muestra los OB que tu CPU soporta.

Hegamurl muestra estos eventos con PLCSIM V20 en una S7-1500: tipos de evento (H11, 00:57-01:55), provocar la falla de un módulo (05:47-06:42), "repararla" (07:39) y el OB de error de diagnóstico (11:25). Advierte que PLCSIM se le congeló durante la grabación (09:31): guarda tu proyecto y tu workspace antes de jugar con eventos.

## Programar la reacción: OB de error que alimentan la máquina de estados

Criterio de integrador: **un OB de error no "arregla" nada; deja constancia y le avisa a la secuencia.** La decisión de parar la máquina la toma `FB_Station`, que ya tiene el estado `FAULT` (900) con salidas en estado seguro.

Agrega estos tags a `DB_Diag`, el DB global de diagnóstico de `convenciones.md` (L20 le agrega `ioStationOk`). Son una extensión de esta lección:

| Tag | Tipo | Uso |
|---|---|---|
| `DB_Diag.ioFault` | Bool | 1 = hay falla de E/S pendiente |
| `DB_Diag.lastFaultLaddr` | El mismo tipo que muestre `LADDR` en la interfaz de tu OB82 | Identificador de hardware del último módulo con falla |
| `DB_Diag.faultCount` | UInt | Contador de eventos de E/S |

Código de ejemplo para el OB de diagnóstico (OB82) en SCL. Los nombres de la sección Input los genera TIA al crear el OB; verifica en tu OB que exista `LADDR` con ese nombre antes de copiar:

```scl
// OB82 Diagnostic error interrupt - PLC_Estacion
// Solo registra y avisa; la reaccion de la maquina la decide FB_Station.
"DB_Diag".ioFault := TRUE;
"DB_Diag".lastFaultLaddr := #LADDR;
"DB_Diag".faultCount := "DB_Diag".faultCount + 1;
```

Y en `FB_Station`, dentro del CASE de L10, una transición global antes del CASE:

```scl
REGION Fallas globales
    // Cualquier falla de E/S lleva a FAULT desde cualquier estado
    IF "DB_Diag".ioFault AND #statState <> #FAULT THEN
        #statState := #FAULT;
    END_IF;
END_REGION
```

(`#statState` y la constante `#FAULT` son los nombres que usaste en L10; ajústalos si los declaraste distinto.) El reset de `DB_Diag.ioFault` lo hace la lógica de reset de fallas con `resetPb`, solo si el evento saliente ya llegó; para eso puedes usar el mismo OB82 con IO State "Good" o el evento "Rack or station error resolved" en OB86.

**Sobre el STOP por falta de OB:** la guía de programación de Siemens (S09, 2.14) trata el comportamiento ante errores de S7-1200/1500, pero no verifiqué en V21 qué hace la 1214C G2 si llega un evento de diagnóstico sin OB82 cargado. No lo supongas: es el primer experimento del ejemplo.

## Tipos de descarga y cómo no perder datos

### "Keep actual values" (V21): solo S7-1500

V21 agrega en el diálogo "Load preview" la acción **"Keep actual values"**, que permite cargar cambios estructurales en DB sin reinicializar los valores actuales (S01, What's new STEP 7) [fuente única, oficial]. Requisitos y límites según Siemens:

- Hardware: **SIMATIC S7-1500 con firmware V4.1**. Datos: DB con acceso optimizado.
- No se ofrece para cambios de dimensión de arreglo, longitud de String, tipo de dato o retentividad; ni si la reserva de memoria está activa; ni con referencias o tipos de parámetro; ni con retentividad "Set in IDB".
- Si cambias el nombre de un tag, su valor actual no se conserva. El tiempo de ciclo puede subir durante la carga y quizá debas recargar la HMI o el servidor OPC UA.

**Para tu S7-1200 G2 esta opción no está documentada**: trátala como "solo S7-1500 / STEP 7 Professional" (D1).

### Qué hacer en la 1214C G2

| Situación | Estrategia | Respaldo |
|---|---|---|
| Cambias solo código (FB/FC) sin tocar la interfaz de DB | Descarga normal; los valores actuales de los DB no cambiados no se tocan | Compara antes (L15) |
| Cambias el valor de arranque de un tag | Recuerda: el valor de arranque no reemplaza el actual hasta una reinicialización | L08 |
| Cambias la estructura de `DB_Recipe` (agregas un tag) | Asume reinicialización del DB: (1) guarda los valores actuales, (2) descarga, (3) restaura y verifica | Snapshot o tabla de observación con los valores |
| Necesitas conservar valores como nuevos valores de arranque | Snapshot de los valores actuales y copiarlos como valores de arranque [ruta no verificada en V21] | Bee cap. 13 |

Para guardar valores puedes usar dos herramientas: el **snapshot** de los valores actuales del DB (descrito por Bee para V17, cap. 13; en V21.1 además se pueden borrar snapshots, función "disponible en V21.1, no en tu V21", S02) o una **tabla de observación** con los tags de la receta, donde copias los valores y luego los restauras con "Modify now" (verificado en V21, S53). La guía de programación (S09, 3.2.8) describe la descarga sin reinicialización con reserva de memoria; no verifiqué si la G2 la ofrece en V21 [no verificado para G2].

> Seguridad: todo esto lo practicas con PLCSIM. En una CPU real en producción, cualquier descarga exige el procedimiento de cambio de la planta, respaldo previo (.zap y valores), ventana autorizada y la firma del responsable.

## Ejemplo en PLCSIM

1. **Preparar.** Si tu `PLC_Estacion` solo tiene E/S integradas, agrega un módulo de señales compatible con la 1214C G2 desde el catálogo para tener un segundo identificador de hardware. Compila y descarga. En la vista de dispositivos, anota en las constantes de sistema el Hardware Identifier del módulo.
2. **Experimento sin OB82.** No cargues OB82 todavía. En PLCSIM crea el evento `EV_DiagModulo` (Diagnostic interrupt), LADDR = el identificador anotado, IO State = Error, canal 0, tipo "Wire break", dirección Incoming. Dispáralo. **Qué observar:** el estado RUN/STOP de la instancia y la nueva entrada en el buffer de diagnóstico. Anota el resultado: esa es la respuesta real de tu CPU.
3. **Con OB82.** Agrega OB82 con el código de arriba y la región de fallas en `FB_Station`; descarga. Arranca `SEQ_01_CicloNormal` y, durante `FILL`, dispara el evento. **Resultado esperado:** `DB_Diag.ioFault` = 1, el estado pasa a `FAULT` (900), `fillValveOpen` = 0 y `lampFault` = 1. En el buffer, "Open in editor" te lleva al módulo.
4. **Reparar.** Configura otro evento con IO State "Good" (o dirección Outgoing) y dispáralo; presiona `resetPb` en la SIM table. **Resultado esperado:** la máquina vuelve a `IDLE` solo después de la reparación y del reset.
5. **Falla de estación.** Repite con un evento "Rack or station error" (OB86). Lo retomarás en L20 con la ET 200SP.
6. **Descarga con datos.** Escribe valores de prueba en `DB_Recipe`, agrega un tag nuevo al DB y descarga. **Qué observar:** si TIA anuncia reinicialización del DB en "Load preview". Restaura los valores desde tu tabla de observación y verifica.
7. Exporta el buffer con "Save as..." a `pruebas/evidencia/buffer-falla-modulo.txt`.

## Práctica

1. OB82 y OB86 (y OB83 si tu CPU lo ofrece) programados según la plantilla de abajo.
2. Casos de prueba P-07 (falla de módulo durante `FILL`) y P-08 (falla de estación en `IDLE`) en tu plan de pruebas, con evento de PLCSIM, criterio de aceptación y el .txt del buffer como evidencia.
3. Procedimiento `docs/procedimiento-descarga.md` de una página: respaldo, comparación, tipo de descarga, restauración de valores, verificación y firma.

## Errores comunes

- **Ignorar el buffer y "adivinar".** El buffer dice qué, cuándo y dónde.
- **Suponer el comportamiento sin OB de error.** Pruébalo en tu CPU y anótalo; no copies lo que viste en una S7-300.
- **Lógica de máquina dentro del OB de error.** El OB registra y avisa; `FB_Station` decide.
- **LADDR equivocado en el evento de PLCSIM.** Debe ser el Hardware Identifier del módulo (S50, 6.4.2).
- **Descargar y perder la receta.** Respalda valores antes de cualquier cambio estructural de DB.
- **Creer que "Keep actual values" aplica a todo.** Solo S7-1500 FW V4.1 y con las exclusiones listadas (S01).
- **No guardar antes de simular eventos.** PLCSIM puede congelarse (H11, 09:31).

## Plantilla: reacción ante falla de E/S

| Evento | OB | Qué registra | Estado de la máquina | Salidas | Condición de reset | Mensaje para el operador (L19) |
|---|---|---|---|---|---|---|
| Diagnóstico de módulo (entrante) | OB82 | `DB_Diag.ioFault`, `lastFaultLaddr`, contador | `FAULT` | Válvula cerrada, banda parada, stopper extendido | Evento saliente + `resetPb` | "Falla en módulo de E/S. Revise cableado del módulo indicado." |
| Falla de estación | OB86 | Igual | `FAULT` | Igual | Estación recuperada + `resetPb` | "Se perdió la periferia descentralizada." |
| Módulo retirado | OB83 (si existe) | Igual | `FAULT` | Igual | Módulo insertado + `resetPb` | "Módulo retirado." |

## Puntos clave

- El buffer de diagnóstico está en Online & diagnostics > Diagnostics > Diagnostics buffer; se exporta con "Save as...".
- PLCSIM V21 simula eventos para OB82, OB4x, OB83 y OB86; LADDR es el identificador de hardware.
- Los OB de error registran y avisan; la máquina de estados decide.
- "Keep actual values" es de S7-1500 FW V4.1; en la G2, respalda y restaura valores.

## Quiz

1. ¿Qué información te da una entrada del buffer de diagnóstico y cómo la exportas?
2. ¿Qué evento de PLCSIM usarías para simular que se cayó la periferia descentralizada y qué OB se ejecuta?
3. ¿Qué es el LADDR de un evento de PLCSIM y dónde lo encuentras en STEP 7?
4. Menciona dos requisitos y dos exclusiones de "Keep actual values" en V21.
5. Vas a agregar un tag a `DB_Recipe` en tu 1214C G2. ¿Qué haces antes y después de descargar?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Número, fecha y hora, nombre del evento; en detalles: ID, módulo, rack/slot, descripción, ayuda, tipo (OK, Maintenance required, Maintenance demanded, Error) y si es entrante o saliente. Se exporta con "Save as..." a .txt (S53).
2. "Rack or station error" con causa "Rack or station error occurred"; se ejecuta OB86 (S50, 6.4.4).
3. Un entero sin signo de 16 bits igual al identificador de hardware del módulo; se ve en las constantes de sistema de las propiedades del dispositivo (S50, 6.4.2).
4. Requisitos: S7-1500 con FW V4.1; DB con acceso optimizado. Exclusiones: cambio de dimensión de arreglo, de longitud de String, de tipo de dato o de retentividad; también reserva de memoria activa (S01).
5. Antes: comparar online/offline y respaldar los valores actuales (snapshot o tabla de observación, más .zap). Después: verificar en "Load preview" si hubo reinicialización, restaurar valores con "Modify now" y comprobarlos. Todo en PLCSIM; en planta, con procedimiento y autorización.

</details>

## Para profundizar

- **Bee**, cap. 13, págs. 336-358 (descargas, acciones de carga, retentivos, descarga sin reinicialización, snapshots, upload). V17: no incluye "Keep actual values" de V21.
- **Hegamurl**, H11 "PLC Simulation Hardware Events (PLCSIM S7-1500 V20)": 00:57-01:55 (tipos de eventos), 05:47-06:42 (provocar falla), 07:39 (reparar), 09:31 (PLCSIM se cuelga: guarda antes), 11:25 (OB de error).
- **Hegamurl**, H18 "DB's (Data Blocks)... why and how?!" [minuto no verificado] (valores de arranque, retentividad, snapshots).

## Estado de verificación

| Afirmación / ruta | Estado | Fuente |
|---|---|---|
| Online & diagnostics > Diagnostics > Diagnostics buffer; áreas, "Open in editor", "Save as..." | Verificado en V21 | S53 |
| Eventos de PLCSIM (OB82, OB4x, OB83, OB86), parámetros, LADDR = Hardware Identifier | Verificado en V21 | S50 6.4 |
| "Keep actual values" en "Load preview": requisitos y exclusiones | Verificado en V21 [fuente única, oficial] | S01 |
| "Keep actual values" en S7-1200 G2 | No documentado: se trata como solo S7-1500 | S01 |
| OB de error disponibles en la 1214C G2 y comportamiento sin OB82 | No verificado | — |
| Opciones de evento específicas para instancias S7-1200 G2 | No verificado | S50 lista S7-1200 y S7-1500 |
| Snapshot de valores actuales y copia a valores de arranque | [ruta no verificada en V21] (Bee, V17) | B01 |
| Borrado de snapshots | Disponible en V21.1, no en tu V21 | S02 |
| Descarga sin reinicialización con reserva de memoria en G2 | No verificado | S09 (V15) |
| Nombre `LADDR` en la interfaz de OB82 | Verifícalo en tu OB | — |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S53 | Siemens AG | STEP 7 V21 Help: Reading out the diagnostics buffer of a CPU; Testing with the watch table | https://docs.tia.siemens.cloud/r/en-us/v21/device-and-network-diagnostics/hardware-diagnostics/checking-a-module-for-defects/reading-out-the-diagnostics-buffer-of-a-cpu ; https://docs.tia.siemens.cloud/r/en-us/v21/testing-the-user-program |
| S50 | Siemens AG | S7-PLCSIM online help V21 (cap. 6.4 Event simulation) | https://cache.industry.siemens.com/dl/files/161/109997161/att_1348284/v1/S7-PLCSIM_Help_en-US.pdf |
| S01 | Siemens AG | What's new in V21 – SIMATIC STEP 7 (Keep actual values) | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21/simatic-step-7 |
| S02 | Siemens AG | What's new in TIA Portal V21.1 | https://docs.tia.siemens.cloud/r/en-us/v21.1/what-s-new-in-tia-portal?contentId=XTbdzoW~ePq2u~BZAEtfvg |
| S09 | Siemens AG | Programming Guideline for S7-1200/1500 V1.6 | https://support.industry.siemens.com/cs/attachments/90885040/81318674_Programming_guideline_DOC_v16_en.pdf |
| H11 | Hegamurl | TIA Portal: PLC Simulation Hardware Events (PLCSIM S7-1500 V20) | https://www.youtube.com/watch?v=UWGL6ilusJs |
| H18 | Hegamurl | TIA Portal: DB's (Data Blocks)... why and how?! | https://www.youtube.com/watch?v=osuiU0Rn4OM |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal (V17), cap. 13 | Libro del alumno |
