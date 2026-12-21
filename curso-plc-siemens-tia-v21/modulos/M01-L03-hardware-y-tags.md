# L03. Hardware, direccionamiento y tabla de tags a partir de una lista de E/S

> Módulo M01 · Prerrequisitos: L01, L02 · Duración estimada: 3-4 h · Versión: TIA Portal V21

## Objetivo

Al terminar esta lección podrás:

1. Configurar la CPU 1214C G2 y sus módulos de expansión a partir de la lista de E/S de la estación, sabiendo qué trae la CPU integrado y qué no.
2. Entender cómo TIA Portal asigna direcciones de E/S y qué pasa cuando las cambias.
3. Construir la tabla de tags `IO_Estacion` (a mano y por importación desde Excel) y decidir qué tags son accesibles y escribibles desde la HMI.
4. Revisar las propiedades de la CPU que un integrador nunca deja "en default sin pensar": seguridad, marcas de sistema y de reloj, ciclo.

## Prerrequisitos

- L01: proyecto `EstacionLlenado` con `PLC_Estacion` (CPU 1214C G2, 6ES7214-1AH50-0XB0, FW V4.1).
- L02: ciclo de scan e imagen de proceso.

## Por qué importa

La lista de E/S es el contrato entre el eléctrico y el programador. Si la configuración de hardware no la refleja exactamente, el programa puede estar "bien" y la máquina mal. En una integradora además se te va a pedir lo contrario: que un cambio de tablero (mover una entrada de borne) no obligue a tocar el programa. Eso solo se logra si programas con símbolos y no con direcciones.

## Qué trae la CPU 1214C G2 y qué no

Datos del manual de la G2 (S31) y de la presentación técnica de Siemens (S30):

| Característica | CPU 1214C G2 | Nota para el integrador |
|---|---|---|
| E/S digitales integradas | 14 entradas / 10 salidas | La variante DC/DC/DC (6ES7214-1AH50-0XB0) tiene salidas de 24 V DC |
| Entradas analógicas integradas | **No tiene** | La S7-1200 clásica traía 2 AI; en la G2 las analógicas van en signal board (SB) o signal module (SM) (S31, S30, S16) |
| Signal boards / communication boards | 2 máximo | Se montan al frente de la CPU |
| Módulos SM + CM | 10 máximo (hasta 3 CM) | En la G2 todos se montan **a la derecha**; los CM junto a la CPU (S31) |
| Imagen de proceso | 1024 bytes de entradas / 1024 bytes de salidas | |
| Memoria | 250 KB programa, 750 KB datos, 20 KB retentiva | |
| PROFINET | 2 puertos con switch, una interfaz | Hasta 31 dispositivos PROFINET (S31) |

Si vienes de una S7-1200 clásica (o de tutoriales grabados con ella, como los de Hegamurl), el punto que más tropieza es el analógico: el nivel del tanque `tankLevelRaw` necesita un módulo. Para la estación usarás un **SM 1231 AI 8x14 bit (6ES7231-4HF50-0XB0)**, que está en la lista de módulos de la G2 (S31). Alternativa más barata si solo hay pocas analógicas: SB 1231 AI 4x14 bit (6ES7231-4HD50-0XB0) (S31).

## Asignación de la lista de E/S

Cuenta antes de comprar: la lista de `convenciones.md` tiene 10 entradas digitales, 6 salidas digitales y 1 entrada analógica. Caben en la CPU más un módulo analógico, con 4 DI y 4 DQ de reserva para cambios de último momento.

| Tag | Tipo | Equipo | Dónde se cablea | Estado eléctrico normal |
|---|---|---|---|---|
| `startPb` | Bool | S1 | DI integrada | NA: 1 = presionado |
| `stopPb` | Bool | S2 | DI integrada | NC: 1 = no presionado |
| `resetPb` | Bool | S3 | DI integrada | NA |
| `autoSel` | Bool | S4 | DI integrada | 1 = Auto |
| `eStopOk` | Bool | S0 | DI integrada (simulada; ver nota de seguridad) | 1 = cadena cerrada |
| `bottleAtInfeed` | Bool | B1 | DI integrada | 1 = hay botella |
| `bottleAtFill` | Bool | B2 | DI integrada | 1 = hay botella |
| `bottleAtExit` | Bool | B3 | DI integrada | 1 = hay botella |
| `capperUp` | Bool | B4 | DI integrada | 1 = en posición |
| `capperDown` | Bool | B5 | DI integrada | 1 = en posición |
| `tankLevelRaw` | Int | LT1 | SM 1231 AI 8, canal 0 | 0 a 27648 en rango nominal de corriente (S31) |
| `conveyorRun` | Bool | M1 | DQ integrada | |
| `stopperExtend` | Bool | Y1 | DQ integrada | |
| `fillValveOpen` | Bool | Y2 | DQ integrada | |
| `capperExtend` | Bool | Y3 | DQ integrada | |
| `lampRun` | Bool | H1 | DQ integrada | |
| `lampFault` | Bool | H2 | DQ integrada | |

Nota de seguridad (decisión D8): `eStopOk` se simula como entrada estándar para fines didácticos. En una máquina real, el paro de emergencia exige tecnología de seguridad (por ejemplo una CPU F y E/S de seguridad); desde V20 la ingeniería fail-safe de la S7-1200 G2 viene integrada en STEP 7 Basic (S30), pero queda fuera del alcance de este curso.

## Cómo asigna direcciones TIA Portal

Según el manual de la G2 (S31):

- Al agregar CPU, SB y módulos, STEP 7 asigna direcciones automáticamente. Las ves y las cambias en la **vista general del dispositivo (Device overview)**, seleccionando el campo de dirección.
- Las digitales se asignan en grupos de 8 puntos (1 byte), aunque el módulo no use todos.
- Las analógicas se asignan en grupos de 4 canales y cada canal ocupa 2 bytes (una palabra, `%IW`).
- STEP 7 no te deja asignar direcciones de tamaño incorrecto o que choquen con otras.
- Los valores analógicos llegan como enteros: 0 a 27648 es el rango nominal en corriente y -27648 a 27648 en voltaje; fuera de eso es desborde o subdesborde. Para pasarlos a unidades de ingeniería se normaliza y escala (`NORM_X` y `SCALE_X`), tema de L12.

No escribas direcciones en esta lección "de memoria": mira las que TIA asignó en tu Device overview y cópialas a tu lista. Las que aparezcan en tu proyecto son las de tu ejemplo.

## Propiedades de la CPU que no se dejan sin revisar

| Propiedad (sección del inspector) | Qué revisar | Fuente |
|---|---|---|
| Protection & Security | Al insertar una CPU G2 se lanza el asistente de seguridad. Define control de acceso y niveles de acceso. Siemens recomienda desactivar el control de acceso solo durante la puesta en marcha y con personal autorizado. En la G2 la opción "Only allow secure PG/PC and HMI communication" no se puede desactivar; PUT/GET está desactivado por defecto. | S31, S16 |
| System and clock memory | Desactivadas por defecto. Si las activas, cada una ocupa un byte de marcas `%M`. La marca de sistema da `FirstScan`, `DiagStatusUpdate`, `AlwaysTRUE` y `AlwaysFALSE`; la de reloj da 8 frecuencias de 0.5 Hz a 10 Hz. Siemens advierte que nada debe escribir en esos bytes. | S31, S16 |
| Cycle | Tiempo máximo 150 ms y mínimo 1 ms por defecto (L02) | S31 |
| Startup | Comportamiento tras encender; arranque aun si la configuración real no coincide | S31 |
| PROFINET interface | Dirección IP; se trata en L20 | S31 |
| OPC UA | La S7-1200 G2 no tenía servidor OPC UA en su manual V1.0 ni en la guía de migración; Siemens lo lista como función futura en su hoja de ruta. No lo prometas sin revisar tu firmware. | S31, S16, S30 |

Hegamurl muestra el "nivel de protección" en una S7-1200 clásica con V15 (H03, 09:56); en la G2 ese esquema cambió a control de acceso con asistente de seguridad, así que úsalo solo como idea general.

Las rutas anteriores son las secciones del inspector descritas en el manual G2 de V20 [verificado en manual G2 de V20, pendiente confirmar en V21].

## La tabla de tags en V21

En V21 la documentación describe así las tablas de tags (S37):

- Cada CPU tiene una **tabla de tags estándar** (no se borra, no se renombra) y puedes crear **tablas definidas por el usuario** para agrupar. La tabla **"All tags"** muestra todo junto.
- Columnas de la pestaña PLC tags: Name, Data type, Address, Retain, **Visible in HMI engineering**, **Accessible from HMI/OPC UA/Web API**, **Writable from HMI/OPC UA/Web API**, Supervision, Monitor value (solo online y con "Monitor all"), Comment.
- Otras pestañas: User constants y System constants (estas últimas, como los identificadores de hardware, solo en la estándar y en "All tags").

Criterio de integrador para las tres columnas de HMI:

| Tipo de tag | Visible en ingeniería HMI | Accesible | Escribible |
|---|---|---|---|
| Entradas físicas (`startPb`, sensores) | Sí (para mostrar estado) | Sí | **No**: la HMI nunca escribe una entrada |
| Salidas físicas (`conveyorRun`, válvulas) | Sí | Sí | **No**: los comandos van por `DB_Hmi` (L08, L17) |
| Analógica cruda (`tankLevelRaw`) | No (la HMI usa el valor escalado) | Sí | No |

Importar desde Excel (S37): con la tabla abierta, botón **Import**; eliges el archivo, si importas tags, constantes o ambos, y la sincronización **por nombre** o **por dirección** (los existentes con el mismo nombre o dirección se sobrescriben); errores y advertencias quedan en un registro. El archivo `.xlsx` debe tener una primera hoja `PLCTags` y una segunda `TagTableProperties`; los encabezados van en inglés y solo pueden ser: Name, Path, Data Type, Logical Address, Comment, Hmi Visible, Hmi Accessible, Hmi Writeable, Typeobject ID, Version ID (los dos últimos no se tocan a mano). Truco: exporta primero una tabla pequeña con el botón de exportar y úsala como plantilla. Si aparece el mensaje de "Missing version ID", Siemens indica poner la propiedad extendida `TIA_Version` = `1.0` en el archivo.

Puente desde Studio 5000: la tabla de tags cumple el papel que tus nombres de E/S y alias cumplían en tu proyecto de Rockwell; la diferencia importante es que aquí el nombre simbólico es el que usa todo el programa, y la dirección se puede mover sin tocar la lógica.

## Ejemplo en PLCSIM

Objetivo: probar que cada entrada de la lista llega al tag correcto.

1. En la vista de dispositivos, agrega a la derecha de `PLC_Estacion` el SM 1231 AI 8 (6ES7231-4HF50-0XB0). Compila.
2. Abre el Device overview y anota las direcciones asignadas a DI, DQ y AI.
3. Crea la tabla de tags `IO_Estacion` (fuera de la tabla estándar) y declara los 17 tags con sus direcciones y comentarios (el comentario incluye el equipo: "S2 Botón de paro, NC").
4. Carga a PLCSIM y pon RUN.
5. En PLCSIM, crea una SIM table y carga los tags del proyecto (Hegamurl lo muestra en V15 en H02, 10:15, y en V20 en H09, 15:21-16:17).
6. En TIA Portal, abre `IO_Estacion` y activa "Monitor all" (S37).
7. Para cada entrada: cámbiala en la SIM table y observa la columna Monitor value de la tabla de tags.

Resultado esperado: cada entrada cambia solo su propio tag. Si al mover `bottleAtFill` cambia `bottleAtExit`, hay un error de dirección. Para `tankLevelRaw`, escribe 13824 en la SIM table: es la mitad de 27648, o sea 50% del rango.

Ojo con `stopPb`: déjala en 1 en la SIM table como estado normal de la máquina (botón NC no presionado). Si la dejas en 0, cuando programes en L04 verás la banda "que no arranca": no es un error de lógica, es que simulaste un paro presionado.

## Práctica

Entregable: hardware y tags de la estación listos para programar.

1. Configuración: `PLC_Estacion` (CPU 1214C G2, FW V4.1) + SM 1231 AI 8, compilada sin errores.
2. Tabla `IO_Estacion` con los 17 tags, comentarios con número de equipo y columnas de HMI según el criterio de esta lección. Hazla en Excel con el formato de S37 e impórtala.
3. Reasigna la dirección de entrada de la CPU en el Device overview (por ejemplo, cambia el byte de inicio de las DI integradas), compila y comprueba en la tabla de tags que las direcciones de los tags se actualizaron. Después regrésala. Anota en `L03-hardware.md` qué pasó.
4. Registra en `ENTORNO.md` las decisiones del asistente de seguridad y si activaste marcas de sistema o de reloj (y en qué byte).
5. Archiva `.zap21` fechado.

## Errores comunes

| Error | Consecuencia | Cómo evitarlo |
|---|---|---|
| Programar con `%I0.3` en lugar de `bottleAtFill` | Un cambio de cableado obliga a reescribir el programa | Símbolos siempre (S09, cap. 3.6) |
| Todo en la tabla estándar, sin comentarios | Nadie encuentra nada en planta | Tablas por función y comentario con número de equipo |
| Planear la analógica en la CPU G2 | La 1214C G2 no tiene AI integradas (S31) | SB o SM analógico desde el diseño |
| Elegir un firmware distinto al del equipo real | La carga falla o la CPU no arranca con la configuración | Firmware del equipo real; V4.1 recomendado con V21 (S16) |
| Activar marcas de reloj y escribir en ese byte | Funciones corrompidas (S31) | Documentar el byte y no escribirlo |
| Dejar `Writable from HMI` en entradas y salidas | La HMI puede forzar la máquina | Comandos HMI solo por `DB_Hmi` |
| Desactivar el control de acceso "para que no moleste" y olvidarlo | CPU sin protección en planta (S31) | Solo en puesta en marcha y documentado |

## Checklist de configuración de hardware y tags

- [ ] Número de artículo y firmware de cada módulo igual al del tablero real (o al de la lista de materiales).
- [ ] Analógicas en SB o SM; rango del canal configurado (corriente o voltaje) igual al del transmisor.
- [ ] Device overview revisado; direcciones copiadas a la lista de E/S.
- [ ] Tabla `IO_Estacion` completa, con comentario y equipo en cada tag.
- [ ] Columnas de HMI: entradas y salidas físicas sin escritura.
- [ ] Asistente de seguridad completado y decisiones documentadas.
- [ ] Marcas de sistema y reloj: desactivadas o documentadas con su byte.
- [ ] Reserva de E/S anotada (en la estación: 4 DI y 4 DQ libres).

## Puntos clave

- La CPU 1214C G2 trae 14 DI y 10 DQ, sin analógicas: el nivel del tanque requiere un SB o SM.
- TIA asigna direcciones en bytes para digitales y en palabras para analógicas; las cambias en el Device overview.
- Programar con símbolos permite mover direcciones sin tocar el programa.
- En V21 la tabla de tags controla visibilidad, acceso y escritura desde HMI/OPC UA/Web API; las E/S físicas no se escriben desde HMI.
- Seguridad, marcas de sistema y de reloj y ciclo son decisiones de ingeniería, no valores por defecto olvidados.

## Quiz

1. ¿Qué diferencia hay entre la dirección `%I0.2` y el símbolo `bottleAtFill`, y cuál usas en el programa?
2. Cambias la dirección de inicio de las entradas de la CPU en el Device overview. ¿Qué pasa con un programa escrito solo con símbolos?
3. ¿Por qué el proyecto debe usar el firmware del equipo real y cuál recomienda Siemens para la G2 con V21?
4. ¿Qué controlan las columnas "Accessible from HMI/OPC UA/Web API" y "Writable from HMI/OPC UA/Web API"?
5. ¿Para qué te sirve tener varias tablas de tags si una sola funciona?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. `%I0.2` es la posición física en la imagen de entradas; `bottleAtFill` es el nombre simbólico ligado a esa dirección en la tabla de tags. En el programa se usa el símbolo, para que un cambio de dirección no obligue a tocar la lógica (S09).
2. Las direcciones de los tags cambian a las nuevas y la lógica no necesita cambios: el programa referencia nombres, no direcciones. Solo compilas y cargas.
3. Porque la configuración que cargas debe corresponder al equipo real; con otro firmware la carga o el arranque pueden fallar. Siemens recomienda el firmware 4.1.X para la S7-1200 G2 con TIA Portal V21 o superior (S16).
4. Si HMI, OPC UA o Web API pueden acceder al tag en runtime, y si además pueden escribirlo (S37). En la estación, las E/S físicas son accesibles pero no escribibles.
5. Para agrupar por función (E/S de la estación, comunicación, diagnóstico), encontrar rápido los tags y mantener orden cuando el proyecto crece; la tabla "All tags" sigue dando la vista completa (S37).

</details>

## Para profundizar

- **Bee (B01)**: cap. 1, págs. 12-15 impresas (PDF 29-32): agregar y configurar dispositivos (con S7-1500 y V17; la lista de módulos de la G2 es la de esta lección).
- **Hegamurl**: H03 "Hardware Configuration" (V15, S7-1200 clásica), 02:25 (CPU compacta "C" y "PN"), 03:21 (elegir firmware), 06:10 (clock memory), 06:38-07:07 (direcciones de E/S), 08:59 (reasignar direcciones), 09:56 (nivel de protección; en la G2 es otro esquema). H04 "PLC Tags" (V15), 02:54-03:50 (lista de E/S), 06:40 (nueva tabla de tags), 07:12 (tag con comentario), 09:40 (importar desde Excel), 11:07 (accesibilidad desde HMI/OPC UA). H02, 10:15 (SIM table con tags del proyecto).

## Estado de verificación

| Afirmación o ruta | Estado | Fuente |
|---|---|---|
| E/S integradas, memoria, límites de módulos de la 1214C G2; sin analógicas integradas | Verificado (manual G2 V1.0 y presentación técnica 2026) | S31, S30, S16 |
| Números de artículo 6ES7214-1AH50-0XB0, 6ES7231-4HF50-0XB0, 6ES7231-4HD50-0XB0 | Verificado en manual G2 | S31 |
| Asignación automática de direcciones y cambio en Device overview | [verificado en manual G2 de V20, pendiente confirmar en V21] | S31 |
| Rango analógico 0-27648 / ±27648 | Verificado en manual G2 | S31 |
| Secciones del inspector: Protection & Security, System and clock memory, Cycle, Startup | [verificado en manual G2 de V20, pendiente confirmar en V21] | S31, S16 |
| Comunicación segura PG/PC y HMI no desactivable en G2; PUT/GET desactivado por defecto | Verificado (guía de migración) [fuente única] | S16 |
| Sin servidor OPC UA en G2 (manual V1.0 y guía de migración) | Verificado a esas fechas; estado en firmware actual no verificado | S31, S16, S30 |
| Columnas de la tabla de tags, tabla estándar, "All tags", "Monitor all" | Verificado en V21 | S37 |
| Importación desde Excel: botón Import, sincronización, formato `.xlsx` | Verificado en V21 | S37 |
| Botón de exportar de la tabla de tags (nombre exacto) | [ruta no verificada en V21] | — |
| SIM table "load project tags" | Solo en video (V15/V20) | H02, H09 |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S09 | Siemens AG | Programming Guideline for S7-1200/1500 V1.6 (cap. 3.6 Symbolic addressing) | https://cache.industry.siemens.com/dl/files/040/90885040/att_970576/v1/81318674_Programming_guideline_DOC_v16_en.pdf |
| S16 | Siemens AG | SIMATIC S7-1200 G2 Migration Guideline V1.3 | https://cache.industry.siemens.com/dl/files/503/109986503/att_1345406/v4/109986503_S7-1200G2_MigrationGuideline_DOC_en.pdf |
| S30 | Siemens AG | SIMATIC S7-1200 G2 Technical Data and Applications (2026) | https://assets.new.siemens.com/siemens/assets/api/uuid:b443c8fb-1a8c-42cc-8403-788d1565105c/SIMATIC-S7-1200-G2-Technical-data-and-applications_original.pdf |
| S31 | Siemens AG | S7-1200 G2 Programmable Logic Controller, System Manual V1.0 01/2025 (4.4.8.3, 4.4.12.3, 4.4.13, 4.6, A.5, comparación con S7-1200) | https://docs.tia.siemens.cloud/r/simatic_s7_1200_g2_manual_collection_enus_20/technical-specifications/general-technical-specifications |
| S37 | Siemens AG | STEP 7 V21, Declaring PLC tags: Overview of PLC tag tables; Structure of the PLC tag tables; Importing PLC tags; Format of the export file (*.xlsx) | https://docs.tia.siemens.cloud/r/en-us/v21/declaring-plc-tags/structure-of-the-plc-tag-tables |
| H02 | Hegamurl | TIA Portal: PLC Simulation (PLCSIM S7-1500) | https://www.youtube.com/watch?v=c6RNn3z00Fs |
| H03 | Hegamurl | TIA Portal: Hardware Configuration | https://www.youtube.com/watch?v=lqHIKYUWXvs |
| H04 | Hegamurl | TIA Portal: PLC Tags | https://www.youtube.com/watch?v=eE-zqSo6biI |
| H09 | Hegamurl | TIA Portal: PLC Simulation (PLCSIM S7-1500 V20) | https://www.youtube.com/watch?v=tG7XShPeHG8 |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal | libro del alumno |
