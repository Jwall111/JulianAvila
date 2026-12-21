# L21. Comunicación PLC-PLC con I-device

> Módulo M07 · Prerrequisitos: L20, L08, L14 · Duración estimada: 3.5 h · Versión: TIA Portal V21

## Objetivo

Al terminar esta lección podrás:

1. Explicar qué es un I-device (intelligent IO device), qué es un área de transferencia (transfer area) y en qué dirección viajan los datos desde el punto de vista de cada CPU.
2. Configurar el `PLC_Estacion` (S7-1200 G2) como I-device del `PLC_Supervisor` (otra S7-1200 G2) dentro del mismo proyecto.
3. Exportar el I-device como archivo GSD para usarlo en otro proyecto.
4. Diseñar y documentar un contrato de datos con vigilancia de vida (heartbeat), y probar cada lado en S7-PLCSIM aunque el simulador no confirme el intercambio cíclico entre instancias.
5. Elegir con criterio entre I-device, PUT/GET y Open User Communication.

## Prerrequisitos

- L20: red PROFINET, nombres e IP; OB 86 y `DB_Diag`.
- L08: DB globales y valores de arranque.
- L14: SIM tables y secuencias de PLCSIM.

## Por qué importa

Una estación de llenado rara vez vive sola: arriba hay un supervisor de línea que le manda receta y pide producción. Con I-device, para el controlador superior la otra CPU es "una remota más", con intercambio cíclico y determinista, y el fabricante de la máquina entrega un GSD con la interfaz sin entregar su programa (S61). Es la situación típica de una integradora que entrega una máquina a la línea de otro proveedor.

## Qué es un I-device y cómo viajan los datos

Un I-device es una CPU que, además de controlar su propio proceso, se integra como IO device en el sistema IO de un controlador superior (S61, S66). Puede no tener periferia propia o, como en nuestra estación, ser a la vez IO controller de su propia ET 200SP: así se forman sistemas jerárquicos (S61).

Los datos se intercambian por **áreas de transferencia**: cada una es una unidad de información que se transfiere de forma consistente entre el IO controller y el I-device (S61). La regla de dirección es la fuente de la mitad de los errores:

| Dato | Para el `PLC_Supervisor` (IO controller) | Para el `PLC_Estacion` (I-device) |
|---|---|---|
| Lo que el supervisor manda (receta, habilitación) | Salidas (%Q) | Entradas (%I) |
| Lo que la estación reporta (estado, conteo) | Entradas (%I) | Salidas (%Q) |

El manual del G2 lo dice así: los datos de salida del IO controller son los datos de entrada del I-device, y viceversa (S61). PROFINET usa los términos proveedor y consumidor en lugar de entrada y salida (S66).

### Límites que debes conocer

| Límite | Valor | Fuente |
|---|---|---|
| Tamaño máximo de un área de transferencia | 1024 bytes | S66; también en G2 (S61) |
| Suma de áreas de entrada (y, por separado, de salida) | 1440 bytes, contando 1 byte de estado oculto por submódulo | S66 |
| IO devices propios si la CPU es I-device | 30 (29 si es I-device compartido) | S61 |
| I-device compartido en S7-1200 G2 | Hasta 2 IO controllers | S61 |

Los bytes de estado (payload flags) no aparecen en la configuración, pero cuentan: el ejemplo de la documentación V21 muestra áreas de 1000 + 438 bytes que suman 1438 y, con los flags, 1441, lo que da error de compilación (S66). Diseña con margen.

### Qué pasa cuando se cae la red

Según el manual del G2 (S61), al perder la comunicación el **controlador escribe cero** en sus áreas de entrada, pero el **I-device conserva el último valor** de las suyas: con el cable roto, la estación sigue "viendo" la última receta y habilitación. El manual propone limpiarlas en el OB 86 cuando `LADDR` es el ID de hardware del I-device (constante de sistema HW_Device, p. ej. "Local~PROFINET_interface_1~IODevice") y `Event_Class` vale 16#39. Aquí agregamos además un **heartbeat**: un contador del supervisor que la estación vigila con un temporizador.

## Configurar el I-device dentro del proyecto

Procedimiento del manual del S7-1200 G2 (S61), contrastado con la página V21 (S66):

1. En la vista de redes tienes `PLC_Supervisor` y `PLC_Estacion` (ambas CPU 1214C G2).
2. Selecciona la interfaz PROFINET de `PLC_Estacion`; en la ventana de inspección (Inspector window), en la navegación de áreas, abre "Operating mode" y marca la casilla "IO device".
3. Asigna el IO controller. En el manual del G2: lista desplegable "Assigned IO controller" (S61). La página V21 indica que en S7-1500 con firmware V3.1 o superior se usa la tabla "Assigned IO Controllers" con "Assign new IO Controller", y la lista desplegable hasta V3.0 (S66). Cuál de las dos te muestra el G2 en V21 [ruta no verificada en V21 para S7-1200 G2]: usa la que aparezca.
4. Opcional: "Parameter assignment of PN interface by higher-level IO controller". Como `PLC_Estacion` tiene su propia ET 200SP abajo, deja que el I-device asigne sus parámetros (S61, S66).
5. En la sección "I-device communication", en la columna "Transfer areas", haz clic en el primer campo, acepta o cambia el nombre, deja el tipo de relación CD y ajusta direcciones y longitud (S61, S66).
6. Cada área aparece como entrada propia bajo "I-device communication", donde puedes comentarla (S66).
7. Compila el hardware de ambas CPU.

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

En `PLC_Estacion` crea la tabla de tags `IO_Linea` con un tag por campo en las direcciones de entrada y salida del área (por ejemplo `lineHeartbeat`, `lineRecipeId`, `lineEnable`, `lineFaultReset`, `staHeartbeatEcho`, `staState`, `staBottleCount`, `staFaultCode`). El programa nunca usa esas direcciones directamente: un FB las vigila y las copia.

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

    // Sin enlace vivo, la estación ignora los últimos valores retenidos.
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

## Ejemplo en PLCSIM

S7-PLCSIM estándar permite encender hasta **dos** instancias estándar a la vez (S64, ayuda V18), justo las dos CPU de esta lección. Lo que **no está confirmado** en documentación Siemens es que dos instancias estándar intercambien datos cíclicos de I-device: la ayuda de PLCSIM documenta comunicación entre instancias por el Softbus local y, en V17, conexiones TCP con TCON, sin mencionar PROFINET IO ni I-device (S64). Por eso el ejemplo tiene tres niveles:

**Nivel A, siempre posible: configuración y exportación.**
1. Configura el I-device y las dos áreas como arriba; compila hardware y software de ambas CPU sin errores.
2. Exporta el GSD a `docs/gsd/`. Resultado esperado: un archivo XML con "PreConf" y tu designación en el nombre.

**Nivel B, siempre posible: probar cada lado contra el contrato con SIM tables.**
1. Arranca solo `PLC_Estacion` en PLCSIM ("Online" > "Simulation" > "Start", S65).
2. En una SIM table agrega `lineHeartbeat`, `lineRecipeId`, `lineEnable` (son entradas del I-device, así que las puedes estimular como cualquier entrada) y observa `"instStation".instLineLink.linkOk`.
3. Cambia `lineHeartbeat` cada segundo a mano o con una secuencia de PLCSIM (L14) que lo incremente. Resultado esperado: `linkOk` = TRUE y la receta se acepta.
4. Detén el incremento. Resultado esperado: a los 2 s `linkOk` = FALSE, `recipeId` = 0 y la estación no arranca un ciclo nuevo.
5. Repite en `PLC_Supervisor`: estimula sus entradas (`staHeartbeatEcho`, `staState`) y verifica su lógica.

**Nivel C, experimento: las dos CPU a la vez.**
1. Arranca ambas instancias con IP distintas (requisito para comunicar instancias, S64) y carga cada CPU.
2. Observa en una tabla de observación del supervisor si `staHeartbeatEcho` sigue a su contador, y revisa el buffer de diagnóstico de ambas.
3. Interpreta: si el eco sigue al contador, el intercambio funciona en tu instalación; anótalo en `docs/intercambio-plc.md` con versión de PLCSIM. Si no (la estación aparece como falla en el supervisor o los valores no cambian), es una limitación del simulador, no de tu configuración: los niveles A y B ya validaron tu parte.

**Alternativa documentada para simular el intercambio completo**: S7-PLCSIM Advanced. Siemens anuncia soporte de S7-1200 G2 en PLCSIM Advanced con firmware V4.1 y TIA Portal V21 (S60) y en PLCSIM Advanced V8.0 (S21). Es un producto con licencia propia, no incluido en STEP 7 Basic; el curso no lo exige.

## Práctica

1. `PLC_Supervisor` agregado, `PLC_Estacion` como I-device con `TA_LineToStation` y `TA_StationToLine`.
2. `FB_LineLink` integrado en `FB_Station`; tabla de tags `IO_Linea`.
3. En el supervisor, un FB mínimo que incremente el heartbeat cada 500 ms y mande `recipeId` y `lineEnable`.
4. GSD exportado en `docs/gsd/`.
5. `docs/intercambio-plc.md` con el mapa de bytes, la regla de pérdida de enlace y el resultado de los niveles A, B y C (con capturas).

## Errores comunes

- **Invertir entradas y salidas**: lo que para el supervisor es %Q, para la estación es %I.
- **Contrato distinto en cada programa**: los mismos 8 bytes interpretados con otro orden o tipo. Un solo documento manda.
- **Confiar en el último valor**: el I-device conserva sus entradas al perder la red (S61). Sin heartbeat u OB 86, la estación sigue con datos viejos.
- **Áreas al límite**: olvidar los bytes de estado ocultos y chocar con el error de 1440 bytes (S66).
- **Exportar sin compilar**: la exportación exige hardware compilado (S66).
- **Abrir PUT/GET "porque es más fácil"** sin evaluar seguridad ni quién puede escribir en tu CPU.

## Tabla de decisión y plantilla de mapa de intercambio

| Criterio | I-device | PUT/GET | Open User Communication (TCP, ISO on TCP, UDP) |
|---|---|---|---|
| Tipo de intercambio | Cíclico, determinista, por PROFINET IO | Bajo pedido, una CPU lee o escribe en la otra | Bajo pedido, por instrucciones en ambos programas |
| Configuración | Hardware (áreas de transferencia) | Conexión S7 y programa del cliente | Programa en ambos extremos |
| Separar proyectos | Sí, con GSD | Requiere conocer direcciones del otro | Sí, por protocolo acordado |
| Riesgo | Bajo: solo las áreas definidas | Alto si se permite acceso de escritura a la CPU | Medio: depende de tu protocolo |
| Disponible en S7-1200 G2 | Sí (S61) | Sí (S61, sección 5.7) | Sí (S61) |

Plantilla para `docs/intercambio-plc.md`:

```text
Área: TA_________   Dirección: _______ → _______   Longitud: __ bytes   Tipo: CD
Byte | Campo | Tipo | Unidad/valores | Quién escribe | Qué pasa si el enlace cae
```

## Puntos clave

- Un I-device es una CPU que se integra como IO device de otra; los datos viajan por áreas de transferencia consistentes.
- Lo que sale del controlador entra al I-device. Documenta la dirección desde los dos lados.
- El I-device conserva sus últimas entradas al perder la red: heartbeat u OB 86 no son opcionales.
- Exporta un GSD para entregar la interfaz sin entregar tu programa.
- En PLCSIM estándar valida cada lado contra el contrato; el intercambio cíclico entre dos instancias no está confirmado.

## Quiz

1. ¿Qué es un área de transferencia y cuántos bytes puede tener como máximo?
2. El supervisor manda `recipeId`. ¿En qué área de memoria lo lee la estación?
3. ¿Qué hace el I-device con sus áreas de entrada si se corta el cable, y cómo lo resuelves?
4. ¿Cuándo exportas el I-device como GSD?
5. Da una ventaja del I-device frente a PUT/GET.

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Es la unidad de información que se intercambia de forma consistente entre IO controller e I-device; cada área puede tener hasta 1024 bytes, y la suma por dirección no debe pasar de 1440 bytes contando los bytes de estado (S61, S66).
2. En sus entradas (%I): las salidas del IO controller son las entradas del I-device (S61).
3. Conserva el último valor (S61). Lo resuelves con un heartbeat vigilado por temporizador y, como propone el manual, limpiando las entradas en el OB 86 cuando llega el evento de falla del I-device.
4. Cuando el IO controller está en otro proyecto o en otro sistema de ingeniería; el GSD lleva las áreas de transferencia y protege tu programa (S66, S61).
5. Ejemplos: intercambio cíclico y determinista; solo se exponen las áreas definidas; separa proyectos con un GSD; no requiere abrir acceso de lectura y escritura a toda la CPU.

</details>

## Para profundizar

- **Bee**: no cubre I-device. Repaso de conexiones en cap. 14, págs. 360-362.
- **Hegamurl**: H21 "IO-Devices / PLC-PLC Communication" [minuto no verificado], grabado en V16; H09 "PLC Simulation (PLCSIM S7-1500 V20)", 09:35 (Softbus de PLCSIM).

## Estado de verificación

| Elemento | Estado |
|---|---|
| Casilla "IO device" en "Operating mode", sección "I-device communication", columna "Transfer areas", relación CD, "Parameter assignment of PN interface by higher-level IO controller" | Verificado en V21 (S66) y en el manual del G2 (S61) |
| Selección del IO controller para S7-1200 G2 en V21 | [ruta no verificada en V21 para S7-1200 G2]; S66 solo distingue firmware de S7-1500 |
| Límites 1024 / 1440 bytes y bytes de estado | Verificado en V21 (S66) |
| Retención de entradas en el I-device al perder la red; OB 86 con 16#39 | [fuente única] S61 (manual G2, época V20) |
| Exportación del I-device como GSD (Designation, Description, Path, Export, "PreConf") | Verificado en V21 (S66) y V21.1 (S14) |
| Intercambio I-device entre dos instancias de S7-PLCSIM estándar V21 | **No verificado**. La ayuda de PLCSIM (V17/V18) no lo documenta; se ofrece prueba por lados (nivel B) y PLCSIM Advanced |
| Máximo dos instancias estándar encendidas | Ayuda de PLCSIM V18 (S64) [pendiente confirmar en V21] |
| PLCSIM Advanced con S7-1200 G2 | S60 (FW V4.1/V21) y S21 (V8.0): dos fuentes Siemens; licencia aparte |
| Sintaxis `TON_TIME` y atributo `S7_Optimized_Access` en fuente SCL | Sintaxis habitual de TIA; compila en tu proyecto antes de darla por buena |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S66 | Siemens AG | STEP 7 V21: Configuring the I-device; Rules for creating transfer areas; Exporting an I-device as a GSD file | https://docs.tia.siemens.cloud/r/en-us/v21/editing-devices-and-networks/creating-configurations/configuring-profinet-io/special-profinet-configurations/configuring-i-devices/configuring-the-i-device · https://docs.tia.siemens.cloud/r/en-us/v21/editing-devices-and-networks/creating-configurations/configuring-profinet-io/special-profinet-configurations/configuring-i-devices/rules-for-creating-transfer-areas · https://docs.tia.siemens.cloud/r/en-us/v21/editing-devices-and-networks/creating-configurations/configuring-profinet-io/special-profinet-configurations/configuring-i-devices/exporting-an-i-device-as-a-gsd-file |
| S14 | Siemens AG | Exporting an I-device as a GSD file (STEP 7 V21.1) | https://docs.tia.siemens.cloud/r/en-us/v21.1/editing-devices-and-networks/creating-configurations/configuring-profinet-io/special-profinet-configurations/configuring-i-devices/exporting-an-i-device-as-a-gsd-file?contentId=RfONE5ns2YrD4njs~Xafhw |
| S61 | Siemens AG | SIMATIC S7-1200 G2 System Manual V1.0.1 (04/2025), secciones 5.6.13 y 5.6.14 | https://cache.industry.siemens.com/dl/files/293/109988293/att_1327503/v1/S71200_G2_system_manual_en-US_en-US.pdf |
| S60 | Siemens AG | SIMATIC S7-1200 G2 Technical Data and Applications (2026) | https://assets.new.siemens.com/siemens/assets/api/uuid:b443c8fb-1a8c-42cc-8403-788d1565105c/SIMATIC-S7-1200-G2-Technical-data-and-applications_original.pdf |
| S64 | Siemens AG | S7-PLCSIM online help V17 (05/2021) y V18 (11/2022): Simulating communication; Communication modes | https://cache.industry.siemens.com/dl/files/780/109797780/att_1067574/v1/S7-PLCSIMenUS_en-US.pdf · https://cache.industry.siemens.com/dl/files/755/109814755/att_1120613/v1/PLCSIM_Help_en-US.pdf |
| S65 | Siemens AG | TIA Portal V21: Starting the simulation | https://docs.tia.siemens.cloud/r/en-us/v21/using-online-and-diagnostics-functions/simulating-devices-with-s7-plcsim/starting-the-simulation |
| S21 | Siemens AG (SITRAIN) | Curso TIA Portal V21 novedades (QJS82FH) | https://www.sitrain-learning.siemens.com/en/show/product/course/QJS82FH/description.do |
| H21 | Hegamurl | TIA Portal: IO-Devices / PLC-PLC Communication | https://www.youtube.com/watch?v=ZcgyhDg97oM |
| H09 | Hegamurl | TIA Portal: PLC Simulation (PLCSIM S7-1500 V20) | https://www.youtube.com/watch?v=tG7XShPeHG8 |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal | Libro del alumno (PDF local) |
