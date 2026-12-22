# L20. PROFINET básico: IP, nombre de dispositivo, GSDML y topología

> Módulo M07 · Prerrequisitos: L03, L14, L16 · Duración estimada: 3 h · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

1. Distinguir dirección IP, nombre de dispositivo PROFINET (PROFINET device name) y nombre convertido (converted name).
2. Agregar una ET 200SP como IO device del `PLC_Estacion` (S7-1500, CPU 1511-1 PN) con su plan de nombres e IP.
3. Instalar un GSDML de terceros y leer su versión en el nombre del archivo.
4. Usar la vista de topología (topology view) para documentar puertos.
5. Probar en S7-PLCSIM V21 la reacción a la falla de la estación (OB 86), sabiendo qué no reproduce el simulador.

## Prerrequisitos

- L03: configuraste la CPU 1511-1 PN y la tabla de tags `IO_Estacion`.
- L14: sabes arrancar una instancia de S7-PLCSIM y usar SIM tables.
- L16: conoces el buffer de diagnóstico, los OB de error y los eventos simulados de PLCSIM.

## Por qué importa

En puesta en marcha, una de las primeras tareas que te encargarán es "levantar la red": que cada variador, terminal de válvulas o remota tenga nombre e IP y que el PLC la vea. Ahí se pierden horas por un nombre que TIA convirtió, una IP repetida o un GSDML de otra versión. La documentación de V21 es clara: el IO controller solo puede dirigirse a un IO device después de que este tiene nombre (S66). Sin nombre correcto no hay intercambio de datos, por buena que sea la IP.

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

Dos herramientas alternativas que vas a encontrar en planta son PRONETA y SIMATIC Automation Tool; el manual del S7-1200 G2 las menciona para asignar nombre e IP (S61). Y un recordatorio del simulador: STEP 7 solo puede hacer parpadear LED en PLC físicos, no en una instancia simulada (S50, 4.7.2). "Flash LED" es una habilidad de planta, no de PLCSIM.

> **Si usas S7-1200 G2:** la documentación V21 agrega una nota para S7-1200: para asignar IP o nombre directamente, la CPU no debe estar protegida por contraseña; si está protegida contra escritura, no se puede (S66).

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

## Límites de la CPU 1511-1 PN como IO controller

Datos de la hoja técnica de Siemens (versión SIPLUS 6AG1511-1AL03-2AB0, basada en la 6ES7511-1AL03-0AB0, edición 13-feb-2026; S90). Si en L03 elegiste otra referencia, consulta su hoja.

| Dato | Valor | Fuente |
|---|---|---|
| Interfaces PROFINET | 1 (X1), con 2 puertos y switch integrado | S90 |
| IO devices conectables | Hasta 128 (de ellos, hasta 64 con IRT); en total hasta 512 periféricos descentralizados por AS-i, PROFIBUS o PROFINET | S90 |
| Funciona como IO device (I-device) | Sí; como shared device, hasta 4 IO controllers | S90 |

Más IO devices y equipos lentos alargan el arranque; si el tiempo de configuración es muy corto aparecen falsas fallas de estación, según el manual del G2 (S61). El tiempo de actualización se configura por equipo en "Advanced options > Realtime settings > IO cycle", con "Calculate update time automatically" o "Set update time manually" (S61) [ruta tomada del manual del S7-1200 G2 V1.0.1 (04/2025); es una propiedad del IO device, pendiente confirmar en V21 con S7-1500].

> **Si usas S7-1200 G2:** la CPU 1214C G2 maneja hasta 31 IO devices con máximo 512 submódulos; 30 si además es I-device y 29 si es I-device compartido (S61, S60). Tiene 2 puertos PROFINET con IRT (S60). Ajusta la fila 8 del checklist.

## Ejemplo en PLCSIM

**Qué vas a simular**: la ET 200SP `IO_Estacion` conectada al `PLC_Estacion` (CPU 1511-1 PN), y la reacción del programa cuando la estación falla.

1. **Agregar la estación**. En la vista de redes, del catálogo de hardware abre "Distributed I/O > ET 200SP > Interface modules > PROFINET" y arrastra el módulo de interfaz que corresponda a tu catálogo [ruta del catálogo tomada del manual del G2 (S61); el catálogo de hardware es el mismo para cualquier CPU, confírmala en tu V21]. Agrégale los módulos de E/S digitales y analógicos necesarios para la lista de E/S de `convenciones.md` (la CPU 1511-1 PN no tiene E/S integradas, así que todas las señales de campo viven en la ET 200SP). Nómbrala `IO_Estacion`.
2. **Asignar el IO controller**. En la estación, clic derecho en el enlace "Not assigned" > "Assign new IO controller" y elige `PLC_Estacion` (S61). La vista de redes muestra la subred y el sistema IO.
3. **Plan de red**. Ejemplo de `convenciones.md`: `PLC_Estacion` 192.168.0.1; `IO_Estacion` 192.168.0.2; `HMI_Estacion` 192.168.0.10; `PLC_Supervisor` 192.168.0.20 (se usa en L21). Anota el nombre convertido de cada equipo.
4. **Mover los tags**. En la tabla `IO_Estacion`, reasigna las direcciones de los tags a las del ET 200SP. Como el programa usa nombres simbólicos (L03), no cambias una sola red.
5. **Diagnóstico de la estación**. En L16 creaste OB 86 ("Rack or Station Failure") y `DB_Diag.ioStationOk` (valor de arranque TRUE). Ahora que existe `IO_Estacion`, cambia el código de OB 86 por el de abajo, que además comprueba **qué** estación falló.
6. **Compilar y simular**. Compila hardware y software. Selecciona `PLC_Estacion` y usa "Online" > "Simulation" > "Start" (S65). Carga en la instancia de PLCSIM y pasa a RUN.
7. **Probar E/S**. En una SIM table, cambia `bottleAtFill` y confirma en el programa que la entrada llega con su nombre simbólico.
8. **Provocar la falla**. En una SIM view de PLCSIM V21, agrega un evento "Rack or station failure (OB 86)", enlázalo a la instancia de `PLC_Estacion`, pon en LADDR el identificador de hardware (Hardware Identifier) de la estación, que encuentras en las constantes de sistema de sus propiedades, y elige la causa "Rack or station error occurred" (S50, 6.4.1-6.4.4). Dispara el evento. Observa: entrada en el buffer de diagnóstico, ejecución del OB 86, `"DB_Diag".ioStationOk` en FALSE y `FB_Station` pasando a `FAULT`.
9. **Recuperar**. Dispara el mismo evento con la causa "Rack or station error resolved" (S50, 6.4.4). Verifica que `ioStationOk` vuelve a TRUE y que la máquina espera reset. Hegamurl muestra estos pasos con una S7-1500 en PLCSIM V20 (H11, 00:57-01:55, 05:47-06:42 y 07:39).

**Resultado esperado**: ante la falla de la remota, salidas a estado seguro y alarma; al recuperarse, la estación queda sana pero la máquina no arranca sola.

**Lo que PLCSIM no reproduce**: asignación del nombre en el equipo, "Flash LED" (S50, 4.7.2), LLDP y topología real, tiempos de actualización reales y cableado. Eso queda en tu checklist de puesta en marcha.

```scl
// OB 86 "Rack or Station Failure" de PLC_Estacion
// #LADDR y #Event_Class son variables de arranque del OB.
// La constante de hardware de la estación está en la tabla de tags estándar,
// pestaña "System constants". El nombre de abajo es ilustrativo:
// usa el que generó TIA en tu proyecto.
IF #LADDR = "IO_Estacion~IODevice" THEN
    // 16#39 = evento entrante (la estación falló); 16#38 = saliente.
    // Valores documentados para S7-1500 en la ayuda de STEP 7 V21 (S93).
    "DB_Diag".ioStationOk := (#Event_Class <> 16#39);
END_IF;
```

Cómo validar el código con el simulador: si en el paso 8 `ioStationOk` no cae a FALSE, o en el paso 9 no regresa a TRUE, revisa primero que LADDR del evento sea el de la estación. En `FB_Station` no agregas nada: desde L16, `DB_Diag.ioFault` incluye `NOT "DB_Diag".ioStationOk`, así que la pérdida de la estación lleva a `FAULT` y dispara la alarma A02 de L19.

## Práctica

Entregable que hace crecer el proyecto `EstacionLlenado` y el portafolio:

1. Las E/S de la estación pasan a `IO_Estacion` (ET 200SP) y el programa compila sin cambios en la lógica.
2. `docs/red.md` en tu repositorio, con la tabla de la herramienta de abajo llena (equipo, nombre de proyecto, nombre convertido, IP, máscara, puerto/vecino).
3. OB 86 y `DB_Diag` funcionando, con la prueba de falla y recuperación de estación registrada (captura del buffer de diagnóstico y del estado `FAULT`).
4. Si tienes acceso al GSDML de un equipo real (variador o terminal de válvulas de la planta donde trabajaste), instálalo y registra en `docs/red.md` el nombre completo del archivo, su versión de esquema y su fecha. Si no, deja la fila con "pendiente".

## Errores comunes

- **Cambiar la IP "para que el PLC la vea"** cuando el problema es el nombre (S66).
- **Asignar al equipo el nombre del proyecto y no el convertido** (S66).
- **Nombres duplicados**, o una remota de repuesto con el nombre de otra máquina.
- **GSDML de otra versión** o de un sitio no oficial.
- **Instalar GSD con el editor de hardware abierto** (S66 pide cerrarlo).
- **Creer que PLCSIM validó la red**: validó tu lógica de diagnóstico.
- **LADDR equivocado en el evento de PLCSIM**: el OB 86 corre, pero tu `IF` no reconoce la estación (S50, 6.4.2).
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
| 7 | OB 86 y reacción segura probadas (falla y recuperación) | PLCSIM + evento "Rack or station failure" | |
| 8 | Número de IO devices dentro del límite de la CPU | 128 en CPU 1511-1 PN (S90); 31 en 1214C G2 | |

## Puntos clave

- El IO controller encuentra al IO device por su nombre; la IP viene después. Nombre faltante o distinto = sin intercambio de datos.
- El nombre que se carga es el convertido; léelo y documéntalo.
- El GSDML se identifica por esquema, fabricante, equipo y fecha; instálalo desde la fuente del fabricante con el editor cerrado.
- La vista de topología documenta y compara puertos; es la base del reemplazo de equipos sin reconfigurar.
- PLCSIM V21 simula el evento de falla de estación (OB 86) con su LADDR; prueba tu reacción, no la red física.

## Quiz

1. ¿Qué identifica a un IO device frente a su IO controller en PROFINET?
2. Tu estación se llama `IO_Estacion` en el proyecto. ¿Qué nombre debes asignar al equipo real y dónde lo consultas?
3. Lee `GSDML-V2.4-Fabricante-Valvulas-20250310.xml`: ¿qué significa cada parte?
4. ¿Cuántos IO devices puede manejar la CPU 1511-1 PN y cuántos de ellos con IRT? ¿Y una 1214C G2 que además es I-device?
5. Menciona dos cosas que PLCSIM no te permite validar de una red PROFINET.

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Su nombre de dispositivo PROFINET. El IO controller solo puede dirigirse a un IO device que ya tiene nombre; la IP se asigna automáticamente al arrancar, a partir de la del controlador (S66).
2. El nombre convertido, porque `IO_Estacion` tiene mayúsculas y guion bajo, que no están permitidos. Lo lees en las propiedades de la interfaz PROFINET; es el que se carga en el equipo (S66).
3. `GSDML` texto fijo; `V2.4` versión del esquema; `Fabricante` fabricante; `Valvulas` equipo; `20250310` versión del archivo en forma de fecha; `.xml` extensión (S66). El ejemplo es inventado para practicar.
4. Hasta 128 IO devices, de ellos hasta 64 con IRT (S90). En la 1214C G2, el máximo baja de 31 a 30 si la CPU es I-device (S61).
5. Por ejemplo: la asignación del nombre en el equipo, "Flash LED", la topología real con LLDP, los tiempos de actualización reales y el cableado (S50, 4.7.2).

</details>

## Para profundizar

- **Bee**: cap. 14, págs. 360-364 (conexiones y Devices & networks). Escrito para V17.
- **Hegamurl**: H03 "Hardware Configuration", 02:25 (CPU con interfaz PN); H11 "PLC Simulation Hardware Events", 00:57-01:55 (tipos de evento, incluida la falla de estación), 05:47-06:42 (provocar falla) y 07:39 (reparar). Grabado con S7-1500 en V20.

## Estado de verificación

| Elemento | Estado |
|---|---|
| Nombre convertido y sus reglas, "Generate PROFINET device name automatically", IP automática, "Assign PROFINET device name", "Flash LED", "Assign name", "SIMATIC Card Reader > Save Device Name to Memory Card", "Manage general station description files (GSD)", "Installed GSDs", "Additional field devices > PROFINET IO", pestañas de topología | Verificado en páginas /v21/ (S66) |
| "Online" > "Simulation" > "Start" | Verificado en V21 (S65) |
| Evento "Rack or station failure (OB 86)" en PLCSIM V21, causas "occurred/resolved", LADDR = Hardware Identifier; LED no parpadean en simulación | Verificado en la ayuda de S7-PLCSIM V21 (S50, 4.7.2 y 6.4) |
| Límites de la CPU 1511-1 PN (128/64 IO devices, 1 interfaz con 2 puertos, shared device con 4 IO controllers) | Hoja técnica Siemens de la variante SIPLUS basada en 6ES7511-1AL03-0AB0 (S90) [fuente única; confirma con la hoja de la referencia exacta de tu L03] |
| Ruta del catálogo ET 200SP, "Assign new IO controller" | Manual del S7-1200 G2 V1.0.1 (S61) [pendiente confirmar en V21 con S7-1500] |
| "Advanced options > Realtime settings > IO cycle" | S61 [pendiente confirmar en V21] |
| `Event_Class` 16#39 (entrante) y 16#38 (saliente) | Verificado en V21 para S7-1500 (S93); también en el manual del S7-1200 G2 (S61) |
| Nombre de la constante de sistema de la estación | No verificado: el código usa un nombre ilustrativo |
| Límites de la 1214C G2 (31/30/29) | S61, S60 (manual de la época V20) |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S66 | Siemens AG | STEP 7 V21, Editing devices and networks: Assigning addresses and names to PROFINET devices; Assigning the device name and IP address; GSD files for IO devices; Installing the GSD file; Overview of the topology view | https://docs.tia.siemens.cloud/r/en-us/v21/editing-devices-and-networks/creating-configurations/configuring-profinet-io/configure-profinet-io/addressing-profinet-devices/assigning-the-device-name-and-ip-address · https://docs.tia.siemens.cloud/r/en-us/v21/editing-devices-and-networks/creating-configurations/configuring-profinet-io/configure-profinet-io/addressing-profinet-devices/assigning-addresses-and-names-to-profinet-devices · https://docs.tia.siemens.cloud/r/en-us/v21/editing-devices-and-networks/creating-configurations/configuring-profinet-io/using-gsd-files/gsd-files-for-io-devices · https://docs.tia.siemens.cloud/r/en-us/v21/editing-devices-and-networks/creating-configurations/configuring-profinet-io/using-gsd-files/installing-the-gsd-file · https://docs.tia.siemens.cloud/r/en-us/v21/editing-devices-and-networks/configure-networks/displaying-and-configuring-topology/overview-of-the-topology-view |
| S50 | Siemens AG | S7-PLCSIM online help, Operating Manual, V21, 11/2025 (A5E46238743-AJ), 4.7.2 y 6.4 | https://cache.industry.siemens.com/dl/files/161/109997161/att_1348284/v1/S7-PLCSIM_Help_en-US.pdf |
| S90 | Siemens AG | Hoja técnica SIPLUS S7-1500 CPU 1511-1 PN 6AG1511-1AL03-2AB0 (basada en 6ES7511-1AL03-0AB0), 13-feb-2026 (en alemán) | https://docs.rs-online.com/356c/A700000015310977.pdf |
| S93 | Siemens AG | STEP 7 V21: Functional description of S7-1500 CPUs, Diagnostic interrupt OB, Pull/plug interrupt OB, Rack error OB (start information) | https://docs.tia.siemens.cloud/r/en-us/v21/functional-description-of-s7-1500-cpus-s7-1500/organization-blocks-s7-1500/description-of-all-types-of-organization-blocks-s7-1500/diagnostic-interrupt-ob-s7-1500 |
| S92 | Siemens AG (Application Example 98210758) | Diagnostics in User Program with S7-1500, V2.0, 09/2025 (TIA Portal V20), cap. 4.8 "Rack or station failure [OB86]" | https://cache.industry.siemens.com/dl/files/758/98210758/att_1343037/v1/98210758_Alarm_instructions_in_the_User_Program_with_S7_1500_TIAV20_V20_en.pdf |
| S15 | Siemens AG | GSD files for IO devices (STEP 7 V21.1) | https://docs.tia.siemens.cloud/r/en-us/v21.1/editing-devices-and-networks/creating-configurations/configuring-profinet-io/using-gsd-files/gsd-files-for-io-devices?contentId=PHM_apy_TPKROGK2QnYy~A |
| S61 | Siemens AG | SIMATIC S7-1200 G2 Programmable Logic Controller, System Manual V1.0.1 (04/2025), cap. 5.6 PROFINET | https://cache.industry.siemens.com/dl/files/293/109988293/att_1327503/v1/S71200_G2_system_manual_en-US_en-US.pdf |
| S60 | Siemens AG | SIMATIC S7-1200 G2 Technical Data and Applications (presentación, 2026) | https://assets.new.siemens.com/siemens/assets/api/uuid:b443c8fb-1a8c-42cc-8403-788d1565105c/SIMATIC-S7-1200-G2-Technical-data-and-applications_original.pdf |
| S65 | Siemens AG | TIA Portal V21: Simulating devices with S7-PLCSIM / Starting the simulation | https://docs.tia.siemens.cloud/r/en-us/v21/using-online-and-diagnostics-functions/simulating-devices-with-s7-plcsim/starting-the-simulation |
| S20 | Siemens AG (SCE) | SCE course overview 2026 (PROFINET en la progresión oficial) | https://assets.new.siemens.com/siemens/assets/api/uuid:55862ae4-35dc-4fef-93b6-d1a3403de7c5/sce-course-overview-en.pdf |
| H03 | Hegamurl | TIA Portal: Hardware Configuration | https://www.youtube.com/watch?v=lqHIKYUWXvs |
| H11 | Hegamurl | TIA Portal: PLC Simulation Hardware Events (PLCSIM S7-1500 V20) | https://www.youtube.com/watch?v=UWGL6ilusJs |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal | Libro del alumno (PDF local) |
