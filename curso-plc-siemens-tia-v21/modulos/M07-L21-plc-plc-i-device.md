# L21. Comunicación PLC-PLC con I-device

> Módulo M07 · Prerrequisitos: L20, L08, L14 · Duración estimada: 3.5 h · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

1. Explicar qué es un I-device (intelligent IO device), qué es un área de transferencia (transfer area) y en qué dirección viajan los datos desde el punto de vista de cada CPU.
2. Configurar el `PLC_Estacion` (S7-1500, CPU 1511-1 PN) como I-device del `PLC_Supervisor` (otra CPU 1511-1 PN) dentro del mismo proyecto.
3. Exportar el I-device como archivo GSD para usarlo en otro proyecto.
4. Diseñar y documentar un contrato de datos con vigilancia de vida (heartbeat), y probar cada lado en S7-PLCSIM V21 aunque el simulador no confirme el intercambio cíclico entre instancias.
5. Elegir con criterio entre I-device, PUT/GET y Open User Communication.

## Prerrequisitos

- L20: red PROFINET, nombres e IP; OB 86 y `DB_Diag`.
- L08: DB globales y valores de arranque.
- L14: SIM tables, secuencias y límites de instancias de PLCSIM.

## Por qué importa

Una estación de llenado rara vez vive sola: arriba hay un supervisor de línea que le manda receta y pide producción. Con I-device, para el controlador superior la otra CPU es "una remota más", con intercambio cíclico y determinista, y el fabricante de la máquina entrega un GSD con la interfaz sin entregar su programa (S66, S61). Es la situación típica de una integradora que entrega una máquina a la línea de otro proveedor.

## Qué es un I-device y cómo viajan los datos

Un I-device es una CPU que, además de controlar su propio proceso, se integra como IO device en el sistema IO de un controlador superior (S61, S66). Puede no tener periferia propia o, como en nuestra estación, ser a la vez IO controller de su propia ET 200SP: así se forman sistemas jerárquicos (S61). La CPU 1511-1 PN funciona como IO controller y como IO device en la misma interfaz (S90).

Los datos se intercambian por **áreas de transferencia**: cada una es una unidad de información que se transfiere de forma consistente entre el IO controller y el I-device (S61, S66). La regla de dirección es la fuente de la mitad de los errores:

| Dato | Para el `PLC_Supervisor` (IO controller) | Para el `PLC_Estacion` (I-device) |
|---|---|---|
| Lo que el supervisor manda (receta, habilitación) | Salidas (%Q) | Entradas (%I) |
| Lo que la estación reporta (estado, conteo) | Entradas (%I) | Salidas (%Q) |

Los datos de salida del IO controller son los datos de entrada del I-device, y viceversa (S61). PROFINET usa los términos proveedor y consumidor en lugar de entrada y salida (S66).

### Límites que debes conocer

| Límite | Valor | Fuente |
|---|---|---|
| Tamaño máximo de un área de transferencia | 1024 bytes | S66 |
| Suma de áreas de entrada (y, por separado, de salida) | 1440 bytes, contando 1 byte de estado oculto por submódulo | S66 |
| Shared device en CPU 1511-1 PN | Hasta 4 IO controllers | S90 |

Los bytes de estado (payload flags) no aparecen en la configuración, pero cuentan: el ejemplo de la documentación V21 muestra áreas de 1000 + 438 bytes que suman 1438 y, con los flags, 1441, lo que da error de compilación (S66). Diseña con margen.

> **Si usas S7-1200 G2:** si la 1214C G2 es I-device, sus IO devices propios bajan a 30 (29 si es I-device compartido), y como shared device admite hasta 2 IO controllers (S61). El límite de 1024 bytes por área también aplica (S61).

### Qué pasa cuando se cae la red

El manual "PROFINET with STEP 7" (S91, tabla 6-1) describe qué ve cada CPU cuando falla la estación I-device, por ejemplo por un cable roto:

- **En el I-device** (`PLC_Estacion`), si sigue en RUN sin conexión al bus: se llama al OB 86; la actualización de la imagen de proceso con `UPDAT_PI`/`UPDAT_PO` devuelve error en `RET_VAL`, y el acceso directo a las áreas de transferencia puede llamar al OB 122, según el manejo de errores.
- **En el IO controller** (`PLC_Supervisor`): también se llama al OB 86, con los mismos errores de acceso.
- **Al regresar la conexión**, el I-device recibe primero el OB 86 y después un OB 83 por cada área de entrada; los valores de entrada son válidos solo cuando llegó ese OB 83 (S91, nota "Special characteristic during startup").

Lo que esa sección no dice es qué valor queda en la imagen de proceso de entradas del I-device mientras dura la falla. No lo supongas: un **heartbeat**, un contador del supervisor que la estación vigila con un temporizador, te protege sin importar qué valor quede. Ese es el diseño de esta lección.

> **Si usas S7-1200 G2:** su manual es explícito (S61): al perder la comunicación, el controlador escribe cero en sus áreas de entrada, pero el **I-device conserva el último valor** de las suyas. Con el cable roto, la estación sigue "viendo" la última receta y habilitación. El manual propone limpiarlas en el OB 86 cuando `LADDR` es el ID de hardware del I-device (constante de sistema HW_Device, p. ej. "Local~PROFINET_interface_1~IODevice") y `Event_Class` vale 16#39. El heartbeat sigue siendo obligatorio.

## Configurar el I-device dentro del proyecto

Procedimiento de la página V21 "Configuring the I-device" (S66), revisada para esta lección:

1. En la vista de redes tienes `PLC_Supervisor` y `PLC_Estacion` (ambas CPU 1511-1 PN).
2. Selecciona la interfaz PROFINET de `PLC_Estacion`; en la ventana de inspección (Inspector window), en la navegación de áreas, abre "Operating mode" y marca la casilla "IO device".
3. Asigna el IO controller. En S7-1500 con firmware V3.1 o superior: en la tabla "Assigned IO Controllers" haz clic en "Assign new IO Controller" y elige la interfaz PROFINET de `PLC_Supervisor`. Con firmware hasta V3.0 se usa la lista desplegable "Assigned IO Controller" (S66). La vista de redes muestra entonces la conexión y el sistema IO.
4. "Parameter assignment of PN interface by higher-level IO controller": decide quién parametriza la interfaz y sus puertos. Como `PLC_Estacion` tiene su propia ET 200SP abajo, el controlador superior no puede asignar los parámetros de sus puertos (S66); déjalos en el I-device.
5. En la sección "I-device communication", en la columna "Transfer areas", haz clic en el primer campo, acepta o cambia el nombre, deja el tipo de relación "Controller-device communication relation" (CD) y ajusta direcciones y longitud (S66).
6. Cada área aparece como entrada propia bajo "I-device communication", donde puedes comentarla. Si la CPU lo soporta, la opción "Bi-directional address mapping" ocupa las direcciones de entrada y salida de forma simétrica (S66).
7. Compila el hardware de ambas CPU.

> **Si usas S7-1200 G2:** el manual del G2 describe la lista desplegable "Assigned IO controller" (S61). La página V21 solo distingue firmware de S7-1500 [ruta no verificada en V21 para S7-1200 G2]: usa la que te muestre TIA.

Áreas del curso (las direcciones son las de este ejemplo; TIA propone las suyas):

| Área | Tipo | Longitud | En `PLC_Supervisor` | En `PLC_Estacion` |
|---|---|---|---|---|
| `TA_LineToStation` | CD | 8 bytes | Salida (%Q) | Entrada (%I) |
| `TA_StationToLine` | CD | 12 bytes | Entrada (%I) | Salida (%Q) |

### Exportar como GSD para otro proyecto

Si el supervisor lo programa otra empresa, le mandas un GSD, no tu proyecto. Requisitos: área de transferencia configurada y hardware compilado. Selecciona el I-device o su interfaz PROFINET; en la ventana de inspección, en "Operating mode", usa la exportación de la comunicación I-device; llena "Designation" (nombre en el catálogo), "Description" y "Path", y haz clic en "Export" (S66, S14). En el nombre del archivo solo cambia la designación; GSDML, esquema, fabricante, "PreConf", fecha y hora son fijos. Una designación repetida se importa como otra versión; si distribuyes la CPU sin ser fabricante necesitas un Distributor ID (S66). En el otro proyecto aparece en "Additional field devices > PROFINET IO" (S14).

## Contrato de datos y heartbeat

El área de transferencia solo mueve bytes; el significado lo pones tú, y debe estar escrito igual en los dos programas:

| Byte | `TA_LineToStation` (supervisor → estación) | Byte | `TA_StationToLine` (estación → supervisor) |
|---|---|---|---|
| 0-1 | `heartbeat` Int, el supervisor lo incrementa cada 500 ms | 0-1 | `heartbeatEcho` Int, copia del recibido |
| 2-3 | `recipeId` Int | 2-3 | `stationState` Int (valores de `convenciones.md`) |
| 4.0 | `lineEnable` Bool | 4-7 | `bottleCount` DInt |
| 4.1 | `faultResetRequest` Bool | 8-9 | `faultCode` Int |
| 5-7 | Reserva | 10-11 | Reserva |

En `PLC_Estacion` crea la tabla de tags `IO_Linea` con un tag por campo en las direcciones de entrada y salida del área: `lineHeartbeat`, `lineRecipeId`, `lineEnable`, `lineFaultReset`, `staHeartbeatEcho`, `staState`, `staBottleCount`, `staFaultCode`. El programa nunca usa esas direcciones directamente: un FB las vigila y las copia.

```scl
FUNCTION_BLOCK "FB_LineLink"
{ S7_Optimized_Access := 'TRUE' }
// Vigila el heartbeat del supervisor y entrega datos solo si el enlace está vivo.
VAR_INPUT
    heartbeatIn : Int;            // "lineHeartbeat" del área de transferencia
    recipeIdIn : Int;             // "lineRecipeId"
    lineEnableIn : Bool;          // "lineEnable"
    timeoutTime : Time := T#2S;   // sin cambio del contador por más de 2 s = enlace caído
END_VAR
VAR_OUTPUT
    linkOk : Bool;
    recipeId : Int;               // 0 = sin receta válida
    lineEnable : Bool;
END_VAR
VAR
    statLastHeartbeat : Int;
    instWatchdog : TON_TIME;
END_VAR

BEGIN
    // El temporizador corre mientras el contador NO cambia.
    #instWatchdog(IN := (#heartbeatIn = #statLastHeartbeat),
                  PT := #timeoutTime);
    #statLastHeartbeat := #heartbeatIn;

    #linkOk := NOT #instWatchdog.Q;

    // Sin enlace vivo, la estación ignora lo que haya en el área de entrada.
    IF #linkOk THEN
        #recipeId := #recipeIdIn;
        #lineEnable := #lineEnableIn;
    ELSE
        #recipeId := 0;
        #lineEnable := FALSE;
    END_IF;
END_FUNCTION_BLOCK
```

`FB_Station` llama a `FB_LineLink` como multiinstancia (`instLineLink`), y escribe en las salidas del área: `"staHeartbeatEcho" := "lineHeartbeat"`, el estado, el conteo y el código de falla. Si `linkOk` es FALSE, la estación termina el ciclo en curso de forma segura y no arranca otro; esa regla va en la especificación de L22.

La regla se programa en la región "Entradas y condiciones globales" de L10 y reutiliza el paro a fin de ciclo que ya existe. Agrega a `DB_Hmi` un Bool `useSupervisor` (arranque FALSE) y a `FB_Station` una Temp `tempLineOk`:

```scl
  // Enlace con el supervisor: solo cuenta si la estacion trabaja en linea
  #instLineLink(heartbeatIn := "lineHeartbeat",
                recipeIdIn := "lineRecipeId",
                lineEnableIn := "lineEnable");
  #tempLineOk := NOT "DB_Hmi".useSupervisor
    OR (#instLineLink.linkOk AND #instLineLink.lineEnable);

  IF NOT #tempLineOk THEN
    #statStopReq := TRUE;      // termina la botella y se detiene (L10)
  END_IF;
```

Y en el estado IDLE, la marcha exige también `#tempLineOk`:

```scl
      IF #instStartEdge.Q AND "autoSel" AND "stopPb" AND #tempLineOk
         AND NOT #tempFaultCond THEN
```

¿Por qué el selector `useSupervisor`? Sin él, desde esta lección la estación no arrancaría en ninguna prueba donde nadie mueva `lineHeartbeat`, incluidas las secuencias de L14 y casi toda la matriz de L22. Con `useSupervisor` = 0 la estación trabaja sola (local); con 1 obedece al supervisor. Para que el operador sepa por qué se detuvo, agrega una advertencia (clase `Warning`) en el bit 9 de `alarms.word1`: `"DB_Hmi".alarms.word1.%X9 := "DB_Hmi".useSupervisor AND NOT #instLineLink.linkOk;`.

## Ejemplo en PLCSIM

Lo que la ayuda de S7-PLCSIM V21 sí confirma (S50): puedes encender como máximo **dos** instancias estándar a la vez (5.2), justo las dos CPU de esta lección; en el modo "S7-PLCSIM Softbus (internal only)" las instancias se comunican de forma local (5.5); después de la primera carga, STEP 7 descarga a la instancia que tiene la IP de la PLC del proyecto, así que cada CPU necesita IP propia (5.1); y si simulas varias PLC con una HMI, arranca todas las simulaciones de PLC antes que la HMI (8.22).

Lo que **no está confirmado** en documentación Siemens: que dos instancias estándar intercambien datos cíclicos de I-device. La ayuda de PLCSIM V21 no menciona I-device ni PROFINET IO entre instancias (S50), y la de V17 solo documentaba comunicación por Softbus y conexiones TCP con TCON (S64). Por eso el ejemplo tiene tres niveles:

**Nivel A, siempre posible: configuración y exportación.**
1. Configura el I-device y las dos áreas como arriba; compila hardware y software de ambas CPU sin errores.
2. Exporta el GSD a `docs/gsd/`. Resultado esperado: un archivo XML con "PreConf" y tu designación en el nombre.

**Nivel B, siempre posible: probar cada lado contra el contrato con SIM tables.**
1. Arranca solo `PLC_Estacion` en PLCSIM ("Online" > "Simulation" > "Start", S65).
2. Pon `"DB_Hmi".useSupervisor` = 1. En una SIM table agrega `lineHeartbeat`, `lineRecipeId`, `lineEnable` (pon esta última en 1; son entradas del I-device, así que las puedes estimular como cualquier entrada) y observa `"instStation".instLineLink.linkOk`.
3. Cambia `lineHeartbeat` cada segundo a mano o con una secuencia de PLCSIM (L14) que lo incremente. Resultado esperado: `linkOk` = TRUE y la receta se acepta.
4. Detén el incremento. Resultado esperado: a los 2 s `linkOk` = FALSE, `recipeId` = 0 y la estación no arranca un ciclo nuevo (si estaba en marcha, termina la botella y queda en IDLE). Al terminar, regresa `useSupervisor` a 0.
5. Repite en `PLC_Supervisor`: estimula sus entradas (`staHeartbeatEcho`, `staState`) y verifica su lógica.

**Nivel C, experimento: las dos CPU a la vez.**
1. Enciende las dos instancias estándar en modo Softbus, con IP distintas (192.168.0.1 y 192.168.0.20), y carga cada CPU (S50, 5.1-5.2).
2. Observa en una tabla de observación del supervisor si `staHeartbeatEcho` sigue a su contador, y revisa el buffer de diagnóstico de ambas.
3. Interpreta: si el eco sigue al contador, el intercambio funciona en tu instalación; anótalo en `docs/intercambio-plc.md` con la versión exacta de PLCSIM. Si no (la estación aparece como falla en el supervisor o los valores no cambian), es una limitación del simulador, no de tu configuración: los niveles A y B ya validaron tu parte.

**¿Y S7-PLCSIM Advanced?** Con S7-1500 es una opción real si tienes su licencia: S7-PLCSIM V21 permite configurar una instancia S7-1500 como *Advanced* y solo esas instancias usan los modos TCP/IP (S50, 5.3 y 5.5). Pero **no resuelve este caso**: el manual de PLCSIM Advanced dice que no simula PROFINET IO ni la funcionalidad I-device (S19, 2.7.1). Lo que sí documenta es comunicación entre instancias Advanced con IP únicas (S19, 5.1.6.2), útil para Open User Communication, que este curso solo ve a nivel de criterio. No compres ni instales PLCSIM Advanced para esta lección.

## Práctica

1. `PLC_Supervisor` (CPU 1511-1 PN) agregado, `PLC_Estacion` como I-device con `TA_LineToStation` y `TA_StationToLine`.
2. `FB_LineLink` integrado en `FB_Station`; tabla de tags `IO_Linea`.
3. En el supervisor, un FB mínimo que incremente el heartbeat cada 500 ms y mande `recipeId` y `lineEnable`.
4. GSD exportado en `docs/gsd/`.
5. `docs/intercambio-plc.md` con el mapa de bytes, la regla de pérdida de enlace y el resultado de los niveles A, B y C (con capturas).

## Errores comunes

- **Invertir entradas y salidas**: lo que para el supervisor es %Q, para la estación es %I.
- **Contrato distinto en cada programa**: los mismos 8 bytes interpretados con otro orden o tipo. Un solo documento manda.
- **Confiar en lo que quede en el área de entrada después de una falla**: en S7-1500 la documentación leída no dice qué valor queda (S91); en S7-1200 G2 se conserva el último (S61). Sin heartbeat, la estación puede seguir con datos viejos.
- **Áreas al límite**: olvidar los bytes de estado ocultos y chocar con el error de 1440 bytes (S66).
- **Exportar sin compilar**: la exportación exige hardware compilado (S66).
- **Dar por hecho que PLCSIM Advanced simula el I-device**: su manual dice lo contrario (S19).
- **Abrir PUT/GET "porque es más fácil"** sin evaluar seguridad ni quién puede escribir en tu CPU.

## Tabla de decisión y plantilla de mapa de intercambio

| Criterio | I-device | PUT/GET | Open User Communication (TCP, ISO on TCP, UDP) |
|---|---|---|---|
| Tipo de intercambio | Cíclico, determinista, por PROFINET IO | Bajo pedido, una CPU lee o escribe en la otra | Bajo pedido, por instrucciones en ambos programas |
| Configuración | Hardware (áreas de transferencia) | Conexión S7 y programa del cliente | Programa en ambos extremos |
| Separar proyectos | Sí, con GSD | Requiere conocer direcciones del otro | Sí, por protocolo acordado |
| Riesgo | Bajo: solo las áreas definidas | Alto si se permite acceso de escritura a la CPU | Medio: depende de tu protocolo |
| CPU 1511-1 PN | Sí: "PROFINET IO-Device" (S90, S66) | Comunicación SIMATIC (S90) | Comunicación Open IE, opcionalmente cifrada (S90) |

> **Si usas S7-1200 G2:** las tres opciones están disponibles en la 1214C G2 (S61, incluida la sección 5.7 para PUT/GET).

Plantilla para `docs/intercambio-plc.md`:

```text
Área: TA_________   Dirección: _______ → _______   Longitud: __ bytes   Tipo: CD
Byte | Campo | Tipo | Unidad/valores | Quién escribe | Qué pasa si el enlace cae
```

## Puntos clave

- Un I-device es una CPU que se integra como IO device de otra; los datos viajan por áreas de transferencia consistentes.
- Lo que sale del controlador entra al I-device. Documenta la dirección desde los dos lados.
- Ante una falla, ambas CPU reciben OB 86; los valores de entrada solo vuelven a ser válidos con el OB 83 posterior. El heartbeat no es opcional.
- Exporta un GSD para entregar la interfaz sin entregar tu programa.
- En PLCSIM V21 valida cada lado contra el contrato; el intercambio I-device entre dos instancias no está confirmado y PLCSIM Advanced no lo simula.

## Quiz

1. ¿Qué es un área de transferencia y cuántos bytes puede tener como máximo?
2. El supervisor manda `recipeId`. ¿En qué área de memoria lo lee la estación?
3. Se corta el cable entre las dos CPU 1511-1 PN. ¿Qué OB se ejecuta en cada una y por qué no basta con eso para proteger la estación?
4. ¿Cuándo exportas el I-device como GSD?
5. Tienes licencia de S7-PLCSIM Advanced. ¿Te sirve para simular el intercambio I-device? Justifica con la documentación.

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Es la unidad de información que se intercambia de forma consistente entre IO controller e I-device; cada área puede tener hasta 1024 bytes, y la suma por dirección no debe pasar de 1440 bytes contando los bytes de estado (S66).
2. En sus entradas (%I): las salidas del IO controller son las entradas del I-device (S61).
3. OB 86 en ambas (S91). No basta porque la documentación leída no dice qué valor queda en las entradas del I-device durante la falla, y al regresar la conexión las entradas solo son válidas después del OB 83. Un heartbeat vigilado por temporizador detecta el enlace caído sin depender de eso. (En S7-1200 G2, además, el I-device conserva el último valor: S61.)
4. Cuando el IO controller está en otro proyecto o en otro sistema de ingeniería; el GSD lleva las áreas de transferencia y protege tu programa (S66, S14).
5. No. El manual de PLCSIM Advanced indica que no simula PROFINET IO ni la funcionalidad I-device (S19, 2.7.1). Sirve para otras cosas, como servidor web o comunicación TCP/IP entre instancias (S50, S19).

</details>

## Para profundizar

- **Bee**: no cubre I-device. Repaso de conexiones en cap. 14, págs. 360-362.
- **Hegamurl**: H21 "IO-Devices / PLC-PLC Communication" (aprox. 07:01-08:04 activar el modo I-device y las áreas de transferencia; 09:03-09:53 qué salida del controlador llega a qué entrada del dispositivo) [minutos aproximados: el subtítulo automático del video está mal reconocido], grabado en V16; H09 "PLC Simulation (PLCSIM S7-1500 V20)", 09:35 (Softbus de PLCSIM).

## Estado de verificación

| Elemento | Estado |
|---|---|
| Casilla "IO device" en "Operating mode", tabla "Assigned IO Controllers" / "Assign new IO Controller" (S7-1500 FW V3.1+), lista desplegable (hasta V3.0), "Parameter assignment of PN interface by higher-level IO controller", "I-device communication", "Transfer areas", relación CD, "Bi-directional address mapping" | Verificado en V21 (S66, página "Configuring the I-device" leída para esta revisión) |
| Selección del IO controller para S7-1200 G2 en V21 | [ruta no verificada en V21 para S7-1200 G2]; S66 solo distingue firmware de S7-1500 |
| Límites 1024 / 1440 bytes y bytes de estado | Verificado en V21 (S66) |
| CPU 1511-1 PN como IO controller e IO device, shared device con 4 IO controllers | Hoja técnica de la variante SIPLUS basada en 6ES7511-1AL03-0AB0 (S90) [fuente única] |
| OB 86 en ambas CPU ante falla, OB 83 por área de entrada al regresar | Manual "PROFINET with STEP 7", edición 11/2022 (época V18) (S91) [pendiente confirmar en edición V21] |
| Valor de las entradas del I-device S7-1500 durante la falla | **No verificado**: S91 no lo indica en la sección leída |
| Retención del último valor en I-device S7-1200 G2; OB 86 con 16#39 | [fuente única] S61 (manual G2, época V20) |
| Exportación del I-device como GSD (Designation, Description, Path, Export, "PreConf") | Verificado en V21 (S66) y V21.1 (S14) |
| Dos instancias estándar como máximo, Softbus, descarga por IP, orden PLC antes que HMI | Verificado en la ayuda de S7-PLCSIM V21 (S50, 5.1, 5.2, 5.5, 8.22) |
| Intercambio I-device entre dos instancias de S7-PLCSIM estándar V21 | **No verificado**. La ayuda V21 no lo menciona (S50); se ofrece prueba por lados (nivel B) y experimento (nivel C) |
| PLCSIM Advanced no simula PROFINET IO ni I-device | Manual de función de PLCSIM Advanced V6.0 Update 1, 03/2024 (S19, 2.7.1) [no se leyó una edición más reciente] |
| Sintaxis `TON_TIME` y atributo `S7_Optimized_Access` en fuente SCL | Sintaxis habitual de TIA; compila en tu proyecto antes de darla por buena |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S66 | Siemens AG | STEP 7 V21: Configuring the I-device; Rules for creating transfer areas; Exporting an I-device as a GSD file | https://docs.tia.siemens.cloud/r/en-us/v21/editing-devices-and-networks/creating-configurations/configuring-profinet-io/special-profinet-configurations/configuring-i-devices/configuring-the-i-device · https://docs.tia.siemens.cloud/r/en-us/v21/editing-devices-and-networks/creating-configurations/configuring-profinet-io/special-profinet-configurations/configuring-i-devices/rules-for-creating-transfer-areas · https://docs.tia.siemens.cloud/r/en-us/v21/editing-devices-and-networks/creating-configurations/configuring-profinet-io/special-profinet-configurations/configuring-i-devices/exporting-an-i-device-as-a-gsd-file |
| S14 | Siemens AG | Exporting an I-device as a GSD file (STEP 7 V21.1) | https://docs.tia.siemens.cloud/r/en-us/v21.1/editing-devices-and-networks/creating-configurations/configuring-profinet-io/special-profinet-configurations/configuring-i-devices/exporting-an-i-device-as-a-gsd-file?contentId=RfONE5ns2YrD4njs~Xafhw |
| S90 | Siemens AG | Hoja técnica SIPLUS S7-1500 CPU 1511-1 PN 6AG1511-1AL03-2AB0 (basada en 6ES7511-1AL03-0AB0), 13-feb-2026 (en alemán) | https://docs.rs-online.com/356c/A700000015310977.pdf |
| S91 | Siemens AG | PROFINET with STEP 7, Function Manual, 11/2022 (A5E03444486-AM), 6.2.7 "Diagnostics and interrupt characteristics" | https://cache.industry.siemens.com/dl/files/856/49948856/att_897210/v1/profinet_step7_v18_function_manual_en-US_en-US.pdf |
| S50 | Siemens AG | S7-PLCSIM online help, Operating Manual, V21, 11/2025 (A5E46238743-AJ), 5.1-5.5 y 8.22 | https://cache.industry.siemens.com/dl/files/161/109997161/att_1348284/v1/S7-PLCSIM_Help_en-US.pdf |
| S19 | Siemens AG | S7-PLCSIM Advanced Function Manual, V6.0 Update 1, 03/2024 (A5E37039512-AG), 2.7.1 y 5.1.6.2 | https://cache.industry.siemens.com/dl/files/578/109955578/att_1267815/v1/s7-plcsim_advanced_function_manual_en-US.pdf |
| S61 | Siemens AG | SIMATIC S7-1200 G2 System Manual V1.0.1 (04/2025), secciones 5.6.13, 5.6.14 y 5.7 | https://cache.industry.siemens.com/dl/files/293/109988293/att_1327503/v1/S71200_G2_system_manual_en-US_en-US.pdf |
| S64 | Siemens AG | S7-PLCSIM online help V17 (05/2021) y V18 (11/2022): Simulating communication; Communication modes | https://cache.industry.siemens.com/dl/files/780/109797780/att_1067574/v1/S7-PLCSIMenUS_en-US.pdf · https://cache.industry.siemens.com/dl/files/755/109814755/att_1120613/v1/PLCSIM_Help_en-US.pdf |
| S65 | Siemens AG | TIA Portal V21: Starting the simulation | https://docs.tia.siemens.cloud/r/en-us/v21/using-online-and-diagnostics-functions/simulating-devices-with-s7-plcsim/starting-the-simulation |
| H21 | Hegamurl | TIA Portal: IO-Devices / PLC-PLC Communication | https://www.youtube.com/watch?v=ZcgyhDg97oM |
| H09 | Hegamurl | TIA Portal: PLC Simulation (PLCSIM S7-1500 V20) | https://www.youtube.com/watch?v=tG7XShPeHG8 |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal | Libro del alumno (PDF local) |
