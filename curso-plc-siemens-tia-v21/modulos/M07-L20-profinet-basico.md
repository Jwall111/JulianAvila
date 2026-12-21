# L20. PROFINET básico: IP, nombre de dispositivo, GSDML y topología

> Módulo M07 · Prerrequisitos: L03, L14, L16 · Duración estimada: 3 h · Versión: TIA Portal V21

## Objetivo

Al terminar esta lección podrás:

1. Distinguir dirección IP, nombre de dispositivo PROFINET (PROFINET device name) y nombre convertido (converted name).
2. Agregar una ET 200SP como IO device del `PLC_Estacion` (S7-1200 G2) con su plan de nombres e IP.
3. Instalar un GSDML de terceros y leer su versión en el nombre del archivo.
4. Usar la vista de topología (topology view) para documentar puertos.
5. Probar en S7-PLCSIM la reacción a la falla de la estación, sabiendo qué no reproduce el simulador.

## Prerrequisitos

- L03: configuraste la CPU 1214C G2 y la tabla de tags `IO_Estacion`.
- L14: sabes arrancar una instancia de S7-PLCSIM y usar SIM tables.
- L16: conoces el buffer de diagnóstico y los OB de error.

## Por qué importa

En puesta en marcha, una de las primeras tareas que te encargarán es "levantar la red": que cada variador, terminal de válvulas o remota tenga nombre e IP y que el PLC la vea. Ahí se pierden horas por un nombre que TIA convirtió, una IP repetida o un GSDML de otra versión. El manual del S7-1200 G2 es claro: si el nombre falta o no coincide entre proyecto y red, el intercambio PROFINET IO no arranca (S61).

## Los dos identificadores: dirección IP y nombre de dispositivo

| Identificador | Para qué sirve | Quién lo asigna |
|---|---|---|
| Dirección IP | Comunicación TCP/IP (programación, HMI, servidor web) | Propiedades del módulo; a los IO devices se la asigna el IO controller al arrancar |
| Nombre de dispositivo PROFINET | La "identidad" con la que el IO controller encuentra al IO device | Proyecto y, además, guardado en el equipo real |

Según la documentación de V21 (S66), las IP de los IO devices se asignan automáticamente, normalmente al arrancar la CPU, con la máscara del IO controller y en orden ascendente desde su IP. Pero el IO controller solo puede dirigirse a un IO device **después** de que tenga nombre. Por eso el nombre es lo primero que revisas cuando "el PLC no ve la remota".

### Nombre automático y nombre convertido

Con la opción "Generate PROFINET device name automatically" activa, TIA Portal deriva el nombre PROFINET del nombre configurado de la CPU, el CP o el IM; mientras esté activa no puedes editar el nombre PROFINET directamente, y para fijarlo de forma independiente desactivas la opción (S66).

El **nombre convertido** es el que realmente se carga en el equipo. TIA lo genera cuando el nombre no cumple la norma IEC 61158-6-10 o empieza con número. Las reglas (S66):

- Una o varias etiquetas separadas por puntos; máximo 240 caracteres en total.
- Solo minúsculas, números, guion y punto; cada etiqueta hasta 63 caracteres.
- No puede empezar ni terminar con guion, empezar con número, tener la forma n.n.n.n ni empezar con "port-xyz".

Consecuencia práctica: un nombre de proyecto como `IO_Estacion` lleva mayúscula y guion bajo, así que TIA generará un nombre convertido distinto. No adivines cómo queda: léelo en el campo del nombre convertido y escríbelo tal cual en tu plan de red. Es el que tiene que coincidir en el equipo.

### ¿IP en el proyecto o en el equipo?

En la interfaz PROFINET eliges "IP address is set in the project" (se carga con el hardware) o "IP address is set directly at the device" (en línea, por programa con T_CONFIG en S7-1200/1500 o, en I-devices, desde el IO controller). La subred del IO device debe coincidir con la del IO controller (S66).

## Asignar el nombre en el equipo real (lo que PLCSIM no hace)

PLCSIM no tiene un equipo físico que "bautizar", pero en planta es lo primero que harás. Según la documentación de V21 (S66):

**En línea**

1. Conecta la PG/PC directamente a la subred Ethernet por la interfaz PROFINET.
2. En la vista de redes (network view), abre el menú contextual de la subred o del IO device y elige "Assign device name".
3. En el diálogo "Assign PROFINET device name" selecciona la interfaz PG/PC y el nombre de dispositivo en la lista superior.
4. Selecciona el IO device en la tabla (puedes filtrarla) y usa "Flash LED" para confirmar físicamente cuál es.
5. Haz clic en "Assign name".

**Fuera de línea, con tarjeta de memoria**: en el menú "Project", "SIMATIC Card Reader > Save Device Name to Memory Card"; al insertar la tarjeta en el IO device, este adopta el nombre (S66).

El manual del S7-1200 G2 agrega dos herramientas alternativas: PRONETA y SIMATIC Automation Tool (S61). Y una nota para S7-1200: para asignar IP o nombre directamente, la CPU no debe estar protegida por contraseña; si está protegida contra escritura, no se puede (S66).

## GSDML: cómo entra un equipo de terceros al catálogo

Un equipo de otro fabricante entra al catálogo con su archivo **GSDML** (Generic Station Description Markup Language), un XML validado contra el esquema de PROFIBUS International (S66, S15). Su nombre te dice la versión; ejemplo de la documentación, `GSDML-V1.0-Siemens-ET200S-20030616.xml` (S66):

| Parte | Significado |
|---|---|
| `GSDML` | Texto fijo |
| `V1.0` | Versión del esquema GSDML |
| `Siemens` | Fabricante |
| `ET200S` | Equipo |
| `20030616` | Versión del archivo en forma de fecha; sube al corregir errores o agregar funciones |

**Instalación en V21** (S66):

1. Cierra el editor de hardware y redes.
2. Menú "Options" > "Manage general station description files (GSD)".
3. En la pestaña "Installed GSDs" selecciona la carpeta donde guardaste los archivos.
4. Marca uno o varios archivos y haz clic en "Install". Opcional: "Save log file" para tener registro.
5. "Close". Los equipos aparecen en el catálogo de hardware en "Additional field devices > PROFINET IO". Los GSD se guardan con el proyecto.

Fuente segura siempre: la página de descargas del fabricante. Un GSDML de un foro puede ser de otra revisión de hardware.

## Topología: qué puerto va con cuál

La vista de redes muestra subredes lógicas; la de topología, todos los componentes Ethernet (switches y cables incluidos) y sus puertos. Sirve para **mostrar** interconexiones y diagnóstico de puertos, **configurarlas** y **comparar** la topología planeada con la real; la vista de tabla tiene las pestañas "Topology overview" y "Topology comparison" (S66).

Te importa porque reemplazar un equipo sin medio intercambiable (cambiar una remota dañada sin reasignar el nombre a mano) exige puertos interconectados en el proyecto y equipos con LLDP (S66). Para leer la topología en línea, el equipo necesita IP válida y tu PC debe estar en su subred (S66).

## Límites del S7-1200 G2 como IO controller

| Dato | Valor | Fuente |
|---|---|---|
| IO devices por red | Hasta 31, con máximo 512 submódulos | S61, S60 |
| Si la CPU también es I-device | 30 | S61 |
| Si es I-device compartido (shared I-device) | 29 | S61 |
| Puertos PROFINET de la CPU 1214C G2 | 2 (IRT) | S60 |

Más IO devices y equipos lentos alargan el arranque; si el "Configuration time" es muy corto, aparecen falsas fallas de estación (S61). El tiempo de actualización se configura por equipo en "Advanced options > Realtime settings > IO cycle", con "Calculate update time automatically" o "Set update time manually" (S61) [verificado en el manual del G2 V1.0.1, 04/2025, de la época V20; pendiente confirmar en V21].

## Ejemplo en PLCSIM

**Qué vas a simular**: la ET 200SP `IO_Estacion` conectada al `PLC_Estacion`, y la reacción del programa cuando la estación falla.

1. **Agregar la estación**. En la vista de redes, del catálogo de hardware abre "Distributed I/O > ET 200SP > Interface modules > PROFINET" y arrastra el módulo de interfaz que corresponda a tu catálogo (S61). Agrégale los módulos de E/S digitales y analógicas necesarios para la lista de E/S de `convenciones.md`. Nómbrala `IO_Estacion`.
2. **Asignar el IO controller**. En la estación, clic derecho en el enlace "Not assigned" > "Assign new IO controller" y elige `PLC_Estacion` (S61). La vista de redes muestra la subred y el sistema IO.
3. **Plan de red**. Ejemplo (ajústalo si L17 ya asignó otra IP a la HMI): `PLC_Estacion` 192.168.0.1; `IO_Estacion` 192.168.0.2; `PLC_Supervisor` 192.168.0.20 (se usa en L21). Anota el nombre convertido de cada equipo.
4. **Mover los tags**. En la tabla `IO_Estacion`, reasigna las direcciones de los tags a las del ET 200SP. Como el programa usa nombres simbólicos (L03), no cambias una sola red.
5. **Diagnóstico de la estación**. Agrega el OB de falla de rack o estación ("Rack or Station Failure OB", OB 86) y el DB global `DB_Diag` con un Bool `ioStationOk` (valor de arranque TRUE). Código abajo.
6. **Compilar y simular**. Compila hardware y software. Selecciona `PLC_Estacion` y usa "Online" > "Simulation" > "Start" (S65). Carga en la instancia de PLCSIM y pasa a RUN.
7. **Probar E/S**. En una SIM table, cambia `bottleAtFill` y confirma en el programa que la entrada llega con su nombre simbólico.
8. **Provocar la falla**. Con los eventos de hardware de PLCSIM, simula la falla de la estación `IO_Estacion` (Hegamurl lo muestra en H11, 00:57-01:55 y 05:47-06:42, con S7-1500 en V20). Observa: entrada en el buffer de diagnóstico, ejecución del OB 86, `"DB_Diag".ioStationOk` en FALSE y `FB_Station` pasando a `FAULT`. Después "repara" la estación (H11, 07:39) y verifica que `ioStationOk` vuelve a TRUE y que la máquina espera reset.

**Resultado esperado**: ante la falla de la remota, salidas a estado seguro y alarma.

**Lo que PLCSIM no reproduce**: asignación del nombre en el equipo, LLDP y topología real, tiempos de actualización reales y cableado. Eso queda en tu checklist de puesta en marcha.

```scl
// OB 86 "Rack or Station Failure" de PLC_Estacion
// #LADDR y #Event_Class son variables de arranque del OB.
// La constante de hardware de la estación está en la tabla de tags estándar,
// pestaña "System constants", con tipo HW_Device. El nombre de abajo es
// ilustrativo: usa el que generó TIA en tu proyecto.
IF #LADDR = "IO_Estacion~IODevice" THEN
    // 16#39 = evento entrante (la estación falló), según el manual del G2 (S61).
    // Cualquier otro valor se trata como recuperación; confirma el valor
    // del evento saliente en la ayuda de tu versión.
    "DB_Diag".ioStationOk := (#Event_Class <> 16#39);
END_IF;
```

En `FB_Station`, la condición de falla incluye `NOT "DB_Diag".ioStationOk` (la transición a `FAULT` la definiste en L10).

## Práctica

Entregable que hace crecer el proyecto `EstacionLlenado` y el portafolio:

1. Las E/S de la estación pasan a `IO_Estacion` (ET 200SP) y el programa compila sin cambios en la lógica.
2. `docs/red.md` en tu repositorio, con la tabla de la herramienta de abajo llena (equipo, nombre de proyecto, nombre convertido, IP, máscara, puerto/vecino).
3. OB 86 y `DB_Diag` funcionando, con la prueba de falla de estación registrada (captura del buffer de diagnóstico y del estado `FAULT`).
4. Si tienes acceso al GSDML de un equipo real (variador o terminal de válvulas de la planta donde trabajaste), instálalo y registra en `docs/red.md` el nombre completo del archivo, su versión de esquema y su fecha. Si no, deja la fila con "pendiente".

## Errores comunes

- **Cambiar la IP "para que el PLC la vea"** cuando el problema es el nombre (S66, S61).
- **Asignar al equipo el nombre del proyecto y no el convertido** (S66).
- **Nombres duplicados**, o una remota de repuesto con el nombre de otra máquina.
- **GSDML de otra versión** o de un sitio no oficial.
- **Instalar GSD con el editor de hardware abierto** (S66 pide cerrarlo).
- **Creer que PLCSIM validó la red**: validó tu lógica de diagnóstico.
- **No tener OB 86** (ver L16).

## Checklist de puesta en marcha PROFINET

| # | Verificación | Cómo | Hecho |
|---|---|---|---|
| 1 | Plan de IP en una sola subred, sin duplicados | Tabla de `docs/red.md` | |
| 2 | Nombre convertido de cada equipo anotado | Propiedades de la interfaz PROFINET | |
| 3 | GSDML de fuente oficial, versión anotada | Nombre del archivo | |
| 4 | Puertos interconectados en la vista de topología | Topology overview | |
| 5 | Nombre asignado en cada equipo real | "Assign device name" + "Flash LED" | |
| 6 | Topología planeada = real | Topology comparison | |
| 7 | OB 86 y reacción segura probadas | PLCSIM + evento de hardware | |
| 8 | Número de IO devices dentro del límite de la CPU | 31 (30 si es I-device) | |

## Puntos clave

- El IO controller encuentra al IO device por su nombre; la IP viene después. Nombre faltante o distinto = sin intercambio de datos.
- El nombre que se carga es el convertido; léelo y documéntalo.
- El GSDML se identifica por esquema, fabricante, equipo y fecha; instálalo desde la fuente del fabricante con el editor cerrado.
- La vista de topología documenta y compara puertos; es la base del reemplazo de equipos sin reconfigurar.
- PLCSIM prueba tu reacción a la falla de la estación, no la red física.

## Quiz

1. ¿Qué identifica a un IO device frente a su IO controller en PROFINET?
2. Tu estación se llama `IO_Estacion` en el proyecto. ¿Qué nombre debes asignar al equipo real y dónde lo consultas?
3. Lee `GSDML-V2.4-Fabricante-Valvulas-20250310.xml`: ¿qué significa cada parte?
4. ¿Cuántos IO devices puede manejar el S7-1200 G2 si además lo configuras como I-device?
5. Menciona dos cosas que PLCSIM no te permite validar de una red PROFINET.

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Su nombre de dispositivo PROFINET. El IO controller solo puede dirigirse a un IO device que ya tiene nombre; la IP se asigna automáticamente al arrancar, a partir de la del controlador (S66).
2. El nombre convertido, porque `IO_Estacion` tiene mayúsculas y guion bajo, que no están permitidos. Lo lees en las propiedades de la interfaz PROFINET; es el que se carga en el equipo (S66).
3. `GSDML` texto fijo; `V2.4` versión del esquema; `Fabricante` fabricante; `Valvulas` equipo; `20250310` versión del archivo en forma de fecha; `.xml` extensión (S66). El ejemplo es inventado para practicar.
4. 30: el máximo baja de 31 a 30 si la CPU es I-device, y a 29 si es I-device compartido (S61).
5. Por ejemplo: la asignación del nombre en el equipo, la topología real con LLDP, los tiempos de actualización reales y el cableado.

</details>

## Para profundizar

- **Bee**: cap. 14, págs. 360-364 (conexiones y Devices & networks). Escrito para V17.
- **Hegamurl**: H03 "Hardware Configuration", 02:25 (CPU con interfaz PN); H11 "PLC Simulation Hardware Events", 00:57-01:55 (tipos de evento, incluida la falla de estación), 05:47-06:42 (provocar falla) y 07:39 (reparar). Grabado con S7-1500 en V20.

## Estado de verificación

| Elemento | Estado |
|---|---|
| Nombre convertido y sus reglas, "Generate PROFINET device name automatically", IP automática, "Assign PROFINET device name", "Flash LED", "Assign name", "SIMATIC Card Reader > Save Device Name to Memory Card", "Manage general station description files (GSD)", "Installed GSDs", "Additional field devices > PROFINET IO", pestañas de topología | Verificado en páginas /v21/ (S66) |
| "Online" > "Simulation" > "Start" | Verificado en V21 (S65) |
| Ruta del catálogo ET 200SP, "Assign new IO controller", límites 31/30/29, OB 86 con `Event_Class` 16#39 | Manual del S7-1200 G2 V1.0.1 (04/2025) (S61) [verificado en documentación de la época V20, pendiente confirmar en V21] |
| "Advanced options > Realtime settings > IO cycle" | S61 [verificado en V20, pendiente confirmar en V21] |
| Falla de estación simulada con eventos de hardware de PLCSIM | Mostrado en H11 con S7-1500 en V20 [pendiente confirmar con S7-1200 G2 en PLCSIM V21] |
| Nombre de la constante de sistema de la estación | No verificado: el código usa un nombre ilustrativo |
| Valor de `Event_Class` del evento saliente | No verificado [fuente única para 16#39: S61] |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S66 | Siemens AG | STEP 7 V21, Editing devices and networks: Assigning addresses and names to PROFINET devices; Assigning the device name and IP address; GSD files for IO devices; Installing the GSD file; Overview of the topology view | https://docs.tia.siemens.cloud/r/en-us/v21/editing-devices-and-networks/creating-configurations/configuring-profinet-io/configure-profinet-io/addressing-profinet-devices/assigning-the-device-name-and-ip-address · https://docs.tia.siemens.cloud/r/en-us/v21/editing-devices-and-networks/creating-configurations/configuring-profinet-io/configure-profinet-io/addressing-profinet-devices/assigning-addresses-and-names-to-profinet-devices · https://docs.tia.siemens.cloud/r/en-us/v21/editing-devices-and-networks/creating-configurations/configuring-profinet-io/using-gsd-files/gsd-files-for-io-devices · https://docs.tia.siemens.cloud/r/en-us/v21/editing-devices-and-networks/creating-configurations/configuring-profinet-io/using-gsd-files/installing-the-gsd-file · https://docs.tia.siemens.cloud/r/en-us/v21/editing-devices-and-networks/configure-networks/displaying-and-configuring-topology/overview-of-the-topology-view |
| S15 | Siemens AG | GSD files for IO devices (STEP 7 V21.1) | https://docs.tia.siemens.cloud/r/en-us/v21.1/editing-devices-and-networks/creating-configurations/configuring-profinet-io/using-gsd-files/gsd-files-for-io-devices?contentId=PHM_apy_TPKROGK2QnYy~A |
| S61 | Siemens AG | SIMATIC S7-1200 G2 Programmable Logic Controller, System Manual V1.0.1 (04/2025), cap. 5.6 PROFINET | https://cache.industry.siemens.com/dl/files/293/109988293/att_1327503/v1/S71200_G2_system_manual_en-US_en-US.pdf |
| S60 | Siemens AG | SIMATIC S7-1200 G2 Technical Data and Applications (presentación, 2026) | https://assets.new.siemens.com/siemens/assets/api/uuid:b443c8fb-1a8c-42cc-8403-788d1565105c/SIMATIC-S7-1200-G2-Technical-data-and-applications_original.pdf |
| S65 | Siemens AG | TIA Portal V21: Simulating devices with S7-PLCSIM / Starting the simulation | https://docs.tia.siemens.cloud/r/en-us/v21/using-online-and-diagnostics-functions/simulating-devices-with-s7-plcsim/starting-the-simulation |
| S20 | Siemens AG (SCE) | SCE course overview 2026 (PROFINET en la progresión oficial) | https://assets.new.siemens.com/siemens/assets/api/uuid:55862ae4-35dc-4fef-93b6-d1a3403de7c5/sce-course-overview-en.pdf |
| H03 | Hegamurl | TIA Portal: Hardware Configuration | https://www.youtube.com/watch?v=lqHIKYUWXvs |
| H11 | Hegamurl | TIA Portal: PLC Simulation Hardware Events (PLCSIM S7-1500 V20) | https://www.youtube.com/watch?v=UWGL6ilusJs |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal | Libro del alumno (PDF local) |
