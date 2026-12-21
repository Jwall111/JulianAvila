# Inventario de fuentes — Curso PLC Siemens con TIA Portal V21

Fase 1 (investigación y planeación). Fecha de corte de la investigación: 2026-12-21.

Convenciones:

- **Nivel de autoridad**: A = documentación oficial Siemens; B = PLC Skill Tree (Hans Schrynemakers), solo contenido público y gratuito, solo como referencia de estructura; C = videos de Hegamurl; D = otras fuentes técnicas (se indica qué aportan que A-C no tienen).
- **Estado de lectura**: *completa* = se leyó todo el documento o toda la sección pertinente; *parcial* = se leyó solo una parte (se dice cuál y por qué); *fallida* = no se pudo leer (se dice por qué); *solo listado* = identificada pero no procesada.
- Las páginas de docs.tia.siemens.cloud se muestran con la etiqueta "Automatic translation" en algunos idiomas; se usaron las versiones en inglés (en-US) siempre que existieron.
- **[fuente única]** marca una afirmación que solo sostiene una fuente. Si la fuente es oficial de Siemens se acepta como dato de producto, pero se presentará con atribución ("según Siemens...").

---

## 1. Tabla de fuentes

### A — Documentación oficial Siemens

| ID | Autor/Org | Título | Versión que cubre | Fecha | URL | Lectura | Qué cubre |
|---|---|---|---|---|---|---|---|
| S01 | Siemens AG (TIA Portal Information System) | What's new in V21 (What's new in TIA Portal) | TIA Portal V21 (STEP 7, WinCC Unified) | 11/2025 | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21 | completa | Novedades V21: botón de información del Engineering Copilot TIA Standard; solo se actualizan proyectos V14 o superiores; SIMATIC SD (exportación de texto de LAD/FBD/SCL/DB/UDT, integración con Git); descarga con "Keep actual values" sin reinicializar DB (S7-1500 FW V4.1, DB optimizados); filtros de búsqueda global; tipos de datos *named value* (NVT) y su control en tablas de observación; DB de hasta 60,000 líneas; Trace de eventos; PID_Temp V2.0; ProDiag con nombre/etiqueta; mejoras WinCC Unified (alarm indicator, alarm line, alarmas discretas con enteros, parameter sets, thresholds, Audit, Reporting); referencia a la introducción de CPU S7-1200 G2. |
| S02 | Siemens AG (TIA Portal Information System) | What's new in TIA Portal V21.1 | TIA Portal V21.1 | 11/2026 | https://docs.tia.siemens.cloud/r/en-us/v21.1/what-s-new-in-tia-portal?contentId=XTbdzoW~ePq2u~BZAEtfvg | parcial (secciones de concepto de versión, licencias, STEP 7, S7-1200 G2, Unified; no se leyeron todas las secciones de Motion/SiVArc) | V21.1 es versión completa de la línea V21 (no service pack); dentro de la línea no se requiere actualizar proyectos; nuevo esquema de licencias (la licencia depende del firmware de la PLC y la versión de runtime HMI; licencias mixtas); "Validate and repair"; programación multinúcleo; snapshots borrables; copia protegida en S7-1200 G2 FW V4.2 no soportada por S7-PLCSIM ni S7-PLCSIM Advanced. |
| S03 | Siemens AG | Liesmich TIA Portal Updates (Readme de Updates V21: Update 1, 2, 3) | V21 Update 1-3 | 10/2026 (última edición) | https://docs.tia.siemens.cloud/r/de-de/v21-updates/liesmich-tia-portal-updates | completa (en alemán) | Productos válidos: STEP 7 Basic/Professional V21, WinCC Basic/Comfort/Advanced/Professional V21, WinCC Unified Comfort/PC V21, TIA Portal Openness V21. Mejoras de estabilidad, NVT online, OPC UA sin reinicio en ciertos casos, comando "Für SIMATIC SD vorbereiten" (preparar para SIMATIC SD) al actualizar desde V20; notas importantes de WinCC Unified (licencias de clientes web en Unified Comfort Panels, usuarios, alarmas, LTime). |
| S04 | Siemens AG (comunicado de prensa, Erlangen) | "Continuous access to new software: Siemens ends project upgrades in TIA Portal within the V21 line" | V21.1 | 19-nov-2026 | https://press.siemens.com/global/en/node/7501 | completa | Separación software/licencia en todos los productos de ingeniería TIA (incl. STEP 7, WinCC Unified, Startdrive); fin de actualizaciones de proyecto dentro de la línea V21; Source Documents incluyen configuración de hardware; programación multinúcleo S7-1500; V21.1 se conecta al Eigen Engineering Agent; descarga fin de noviembre 2026, entrega física diciembre 2026. |
| S05 | Siemens AG | S7-PLCSIM Readme V21 (A5E51611959-AP) | S7-PLCSIM V21 | 11/2025 | https://cache.industry.siemens.com/dl/files/163/109997163/att_1348297/v1/Readme_enUS_en-US.pdf | completa (5 págs.) | Novedades PLCSIM V21: "Activity Log", pestaña "Global Properties"; secuencias en formato de tabla; vista Essentials ampliada; problema conocido: instancia simulada S7-1200 G2 (1212/1214, V4.1) requiere modo de comunicación "TCP/IP" para "Upload device as new station". |
| S06 | Siemens AG | Simulating a project (RT Unified) | WinCC Unified V21 | 03/2026 | https://docs.tia.siemens.cloud/r/en-us/v21/simulate-runtime-rt-unified/simulating-unified-pc-rt-unified/simulating-a-project-rt-unified | completa | Requisitos (Unified Runtime instalado, usuario configurado, grupos de Windows); orden: iniciar primero la simulación WinCC y luego S7-PLCSIM; rutas de menú para iniciar/detener; acceso por navegador a https://localhost; sin licencia la simulación corre en modo demo con recordatorio a la hora. |
| S07 | Siemens AG | What's new in TIA Portal Openness? | TIA Portal Openness V21/V21.1 | 11/2026 | https://docs.tia.siemens.cloud/r/en-us/v21.1/tia-portal-openness-api-for-automation-of-engineering-workflows/what-s-new-in-tia-portal-openness | completa | Aplicaciones/Add-Ins basados en V21 corren en V21.1 sin modificación; Openness V21/V21.1 solo soporta .NET Framework 4.8; bibliotecas en `PublicAPI\V21.1\net48`; importación SimaticML V19-V21.1; nuevas funciones (validar/reparar proyecto, borrar snapshots, asignación de núcleos a OB, VCI con pantallas Unified, etc.). |
| S08 | Siemens AG | Adding users to the "Siemens TIA Openness" user group | Openness V20 (en) / V21 (zh) | 01/2025 (V20) | https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-openness-api-for-automation-of-engineering-workflows/basics/installation/adding-users-to-the-siemens-tia-openness-user-group | parcial (el cuerpo de la página en inglés no se pudo extraer; se usó el fragmento de la versión V21 en chino del buscador) | El grupo local "Siemens TIA Openness" se crea al instalar TIA Portal; TIA Portal verifica la pertenencia del usuario cada vez que una aplicación Openness intenta acceder. [verificado en V20, pendiente confirmar texto completo en V21] |
| S09 | Siemens AG (SIOS 81318674) | Programming Guideline for S7-1200/1500, V1.6 | TIA Portal V15 (aplica a S7-1200/1500) | 12/2018 | https://support.industry.siemens.com/cs/attachments/90885040/81318674_Programming_guideline_DOC_v16_en.pdf | parcial-amplia (índice completo, capítulos 2-4 y 7 "most important recommendations"; capítulo 5 Safety solo hojeado por estar fuera de alcance) | Bloques optimizados, VARIANT, OB/FC/FB/DB, multiinstancias, instancias como parámetro, descarga sin reinicialización, call-by-value/reference, memoria, retentividad, direccionamiento simbólico, ARRAY, PLC data types, acceso slice, redes SCL en LAD/FBD, librerías y tipos, consejos SCL (REGION, CASE, FOR), "No bit memory but global data blocks". Versión antigua: los conceptos se mantienen, los menús no se toman de aquí. |
| S10 | Siemens AG (SIOS 109478084) | Programming Styleguide for S7-1200/S7-1500, V1.1 | TIA Portal (2015) | 06/2015 | https://cache.industry.siemens.com/dl/files/084/109478084/att_851379/v1/81318674_Programming_Styleguide_DOCU_v11_en.pdf | completa (43 págs.) | Reglas y recomendaciones: idioma inglés, camelCase, prefijos (`inst`, `stat`, `temp`, `type`), constantes en mayúsculas, multiinstancias, solo variables locales en bloques, intercambio por interfaz, salidas escritas una vez por ciclo, CASE con ELSE, estilo PLCopen, librerías y versionado. Existe una V2.0 en alemán (enlace 404 al intentar descargarla). |
| S11 | Siemens AG | SIMATIC S7-1500 Cycle and response times, Function Manual (A5E03461504-02) | S7-1500 | 02/2014 (existe edición 11/2023 en alemán, no leída) | https://cache.industry.siemens.com/dl/files/558/59193558/att_112303/v1/s71500_cycle_and_reaction_times_function_manual_en-US_en-US.pdf | parcial (capítulos 1-3: ciclo, tiempo de ciclo, imágenes de proceso parciales) | Definición de ciclo (actualizar PIPI 0, procesar programa cíclico, actualizar PIPQ 0); fases del ciclo; 32 imágenes de proceso parciales; tiempo de ciclo variable por interrupciones (OB30, comunicación); tiempo mínimo de ciclo por defecto 1 ms; tiempo máximo de ciclo. |
| S12 | Siemens AG | S7-1200 G2 Programmable Logic Controller — Program cycle OB | S7-1200 G2, manual V20 | 12/2024 | https://docs.tia.siemens.cloud/r/simatic_s7_1200_g2_manual_collection_enus_20/plc-concepts-configuration-and-programming/program-structure/organization-blocks-obs/program-cycle-ob | completa | OB de ciclo de programa (Main OB1 por defecto, varios OB cíclicos en orden numérico), evento de ciclo una vez por scan, tiempo mínimo de ciclo, información de arranque `Initial_Call` y `Remanence`; durante el ciclo la CPU escribe salidas, lee entradas y ejecuta los OB cíclicos. [verificado en V20, pendiente confirmar en V21] |
| S13 | Siemens AG | S7-1200 manual collection — Watch tables and force tables (y sección "Online and diagnostic tools") | S7-1200, manual V20 | 11/2024 | https://docs.tia.siemens.cloud/r/simatic_s7_1200_manual_collection_enus_20/programming-concepts/debugging-and-testing-the-program/watch-tables-and-force-tables | parcial (solo se obtuvieron títulos de secciones; el cuerpo no se extrajo) | Confirma la existencia de: tablas de observación, disparadores (triggers), habilitar salidas en STOP, forzado y "Operation of the Force function", comparación online/offline, comparación de topología, eventos de diagnóstico. El contenido detallado se leerá en Fase 2. |
| S14 | Siemens AG | Exporting an I-device as a GSD file (STEP 7) | STEP 7 V21.1 | 11/2026 | https://docs.tia.siemens.cloud/r/en-us/v21.1/editing-devices-and-networks/creating-configurations/configuring-profinet-io/special-profinet-configurations/configuring-i-devices/exporting-an-i-device-as-a-gsd-file?contentId=RfONE5ns2YrD4njs~Xafhw | completa | Para usar un I-device en otro proyecto se exporta como GSD; requisitos (I-device con área de transferencia, hardware compilado); pasos: seleccionar I-device o interfaz PROFINET > Inspector "Operating mode > I-device communication" > "Export"; tras instalar el GSD aparece en "Additional field devices > PROFINET IO". |
| S15 | Siemens AG | GSD files for IO devices (STEP 7) y navegación de "Assigning addresses and names to PROFINET devices" | STEP 7 V21.1 | 11/2026 | https://docs.tia.siemens.cloud/r/en-us/v21.1/editing-devices-and-networks/creating-configurations/configuring-profinet-io/using-gsd-files/gsd-files-for-io-devices?contentId=PHM_apy_TPKROGK2QnYy~A | parcial (cuerpo del GSDML completo; asignación de nombre/IP solo títulos) | GSDML en XML según esquema de PROFIBUS International; convención de nombre `GSDML-V<esquema>-<fabricante>-<equipo>-<fecha>.xml`; versionado por esquema y fecha. Existencia de temas "Assigning the device name and IP address", "Assign device name via communication table" y "via memory card". |
| S16 | Siemens AG (SIOS 109986503) | SIMATIC S7-1200 G2 Migration Guideline V1.3 | S7-1200 G2, TIA V20/V21 | 05/2026 | https://cache.industry.siemens.com/dl/files/503/109986503/att_1345406/v4/109986503_S7-1200G2_MigrationGuideline_DOC_en.pdf | parcial (introducción, requisitos, licencias) | G2 desarrollada junto con TIA V20; se recomienda firmware 4.1.X (TIA Portal V21 o superior); OPC UA del G2 no soportado en V20/FW 1.X; desde V20 la licencia Safety Basic está incluida en la licencia base. |
| S17 | Siemens AG | Simulating PID_Temp with PLCSIM (S7-1200, S7-1500, S7-1200 G2) | STEP 7 V21 | sin fecha visible | https://docs.tia.siemens.cloud/r/en-us/v21/pid-control/pid-control-s7-1200-s7-1500-s7-1200-g2/using-pid_temp-s7-1200-s7-1500-s7-1200-g2/simulating-pid_temp-with-plcsim-s7-1200-s7-1500-s7-1200-g2 | parcial (solo extracto del buscador) | "PID_Temp can only be simulated for CPU S7-1500 and CPU S7-1200 G2 with PLCSIM" — confirma que PLCSIM V21 simula S7-1200 G2. |
| S18 | Siemens AG | Eigen Engineering Agent (página de producto; la URL de "Engineering Copilot TIA Standard" redirige aquí) | TIA Portal (V21.1 según S04) | modificada 2026-11-24 | https://www.siemens.com/en-us/products/tia-portal/eigen-engineering-agent/ | completa | Agente de IA conectado a TIA Portal: generación SCL/LAD, pruebas, revisión de guía de estilo, JavaScript para Unified, configuración de drives y hardware/PROFINET; prueba gratis de 1 mes vía Siemens Xcelerator/DEX; cifras de mercadotecnia (2-5x, hasta 80%, hasta 50%). |
| S19 | Siemens AG | S7-PLCSIM Advanced Function Manual | PLCSIM Advanced (edición 02/2024) | 02/2024 | https://cache.industry.siemens.com/dl/files/578/109955578/att_1267815/v1/s7-plcsim_advanced_function_manual_en-US.pdf | parcial (introducción, familias soportadas) | PLCSIM Advanced orientado a S7-1500/ET 200SP; en esa edición indica usar S7-PLCSIM para la familia S7-1200. Edición anterior a V21: no se usa para afirmar compatibilidad con G2. |
| S20 | Siemens AG (SCE) | SCE course overview 2026 | TIA Portal (cursos para educadores) | 02/2026 | https://assets.new.siemens.com/siemens/assets/api/uuid:55862ae4-35dc-4fef-93b6-d1a3403de7c5/sce-course-overview-en.pdf | completa (estructura) | Progresión oficial de cursos: Basic (programación PLC) → Advanced → Visualización → PROFIBUS/PROFINET → Safety/Security/SCL/Graph → Control → SIMIT. Se usa como confirmación oficial del orden del skill tree. |
| S21 | Siemens AG (SITRAIN) | Curso "TIA Portal V21 – novedades" (listado SITRAIN QJS82FH) | V21 | 2026 | https://www.sitrain-learning.siemens.com/en/show/product/course/QJS82FH/description.do | parcial (solo extracto del buscador; la página requiere sesión) | Temario de novedades V21: descarga de DB sin reinicialización, nueva interfaz del Web Server, seguimiento de cambios del proyecto, PROFIsafe BaseID, soporte S7-1200 G2 en S7-PLCSIM Advanced V8.0. [fuente única] para "PLCSIM Advanced V8.0 soporta G2". |

### B — PLC Skill Tree (Hans Schrynemakers), solo contenido público y gratuito

| ID | Autor | Título | Versión TIA | Fecha | URL | Lectura | Qué cubre / uso |
|---|---|---|---|---|---|---|---|
| K01 | Hans Schrynemakers | Página principal PLCSKILLTREE (descripción de la guía gratuita "5 Simple Steps to Drastically Improve your PLC Program Structure in TIA Portal") | genérico | consultada 2026-12-21 | https://www.plcskilltree.com | completa | Enfoque: programación estructurada y modular, datos estructurados. La guía gratuita requiere registro por correo: no se descargó (no se comparte información del usuario con terceros). |
| K02 | Hans Schrynemakers | Structuring PLC Applications: Rockwell Studio 5000 vs. Siemens TIA Portal | genérico | 11-sep-2024 | https://www.plcskilltree.com/blog/structuring-plc-applications-rockwell-studio-5000-vs-siemens-tia-portal | completa | Equivalencias Tasks/Programs/Routines/AOI/UDT de Rockwell con OB/grupos/FB/DB/PLC data types de Siemens. Muy relevante porque el alumno viene de Studio 5000. Uso: estructura del "puente" AB→TIA (no se copia contenido). |
| K03 | Hans Schrynemakers | Why Your TIA Portal Projects are Always A Mess (And How to Fix It) | genérico | 15-oct-2025 | https://www.plcskilltree.com/blog/why-your-tia-portal-projects-are-always-a-mess | completa | Secuencia de 4 pasos: naming y estructura → modularizar → interfaces claras → mentalidad y mantenimiento. Uso: orden de la rama "Estructura" del skill tree. |
| K04 | Hans Schrynemakers | 7 Strategies for Designing Troubleshooting-Friendly PLC Applications | genérico | 14-abr-2024 | https://www.plcskilltree.com/blog/7-tips-for-designing-troubleshooting-friendly-PLC-applications | completa | Lógica modular, anidamiento máximo 3-4 niveles, datos en estructuras, nombres cortos, lógica fácil de rastrear con referencias cruzadas, comentarios, quitar lógica muerta. Uso: criterios de "Ladder mantenible" y diagnóstico. |
| K05 | Hans Schrynemakers | Store (catálogo público de cursos) | genérico | consultada 2026-12-21 | https://www.plcskilltree.com/store | completa | Progresión pública: "TIA Portal PLC Programming Basics" → "TIA Portal HMI Basics" (bundle "All Basics") → material avanzado (shift register descargable). Uso: secuencia PLC antes que HMI. No se accedió a contenido de pago. |
| K06 | Hans Schrynemakers | How to Download and Install the Siemens Eigen Engineering Agent AI (Free Trial) | TIA (2026) | 03-nov-2026 | https://www.plcskilltree.com/blog/siemens-eigen-engineering-agent-free-trial | completa | Experiencia práctica: prueba de 1 mes que se convierte en suscripción anual si no se cancela (cancelar al menos 3 días antes); requiere "Industry Organization Account"; versiones alojadas en EU o US; instalar en el mismo Windows que TIA Portal. Aporta la visión crítica del proceso de alta. |

Nota: no se encontró públicamente un "árbol de habilidades" gráfico de PLC Skill Tree; la marca da nombre al sitio, pero el árbol no se publica. Lo que se toma de B es la **secuencia** (PLC básico → HMI → estructura/mantenibilidad → avanzado) y los **criterios de calidad** de estructura, no contenido.

### C — Videos de Hegamurl (YouTube @Hegamurl)

Transcripciones obtenidas con marcas de tiempo (subtítulo automático en inglés) mediante el actor de Apify `johnvc/YoutubeTranscripts`. Los minutos indicados se leyeron en esas marcas de tiempo. Los videos sin transcripción en inglés se citan sin minuto.

| ID | Video (ID) | Versión TIA en video | Fecha | URL | Lectura | Qué cubre (minutos verificados) |
|---|---|---|---|---|---|---|
| H01 | TIA Portal: PLC Programming (Beginner Intro) (40wUdqGZ2rw), 13:26 | V15 | ~2019 | https://www.youtube.com/watch?v=40wUdqGZ2rw | completa | 02:54 OB1 y ejecución cíclica automática; 03:50 SR flip-flop; 08:32-09:29 sensor que manda 1 sin pieza y contacto NC; 09:29 rama OR en paralelo; 10:25 título de red; 10:55 asignación directa. |
| H02 | TIA Portal: PLC Simulation (PLCSIM S7-1500) (c6RNn3z00Fs), 21:00 | V15 | 11-feb-2019 | https://www.youtube.com/watch?v=c6RNn3z00Fs | completa | 03:24 iniciar simulación; 05:23 cargar y RUN; 06:22 online y monitoreo; 08:19 vista expandida y proyecto de simulación; 10:15 SIM table "load project tags"; 14:59 secuencias con condición de disparo. |
| H03 | TIA Portal: Hardware Configuration (lqHIKYUWXvs), 11:06 | V15 | ~2018 | https://www.youtube.com/watch?v=lqHIKYUWXvs | completa | 00:57 agregar dispositivo; 02:25 CPU compacta "C" y "PN"; 03:21 elegir firmware; 06:10 clock memory; 06:38-07:07 direcciones E/S; 08:59 reasignar direcciones; 09:56 advertencia de nivel de protección. |
| H04 | TIA Portal: PLC Tags (eE-zqSo6biI), 12:23 | V15 | ~2018 | https://www.youtube.com/watch?v=eE-zqSo6biI | completa | 02:54-03:50 lista de E/S; 06:40 nueva tabla de tags; 07:12 tag con comentario; 09:40 importar desde Excel; 11:07 accesibilidad desde HMI/OPC UA. |
| H05 | TIA Portal: HMI/TP Integration (cUN7lic-1hE), 28:15 | V15 (Comfort) | ~2019 | https://www.youtube.com/watch?v=cUN7lic-1hE | completa | 01:29 agregar Comfort Panel; 04:23 conexión HMI-PLC; 06:22 tags; 11:18-13:13 eventos de botón; 14:14 switch; 17:15 campo E/S con tag de proceso; 20:13 tags HMI; 22:15-26:21 simulación con PLCSIM y ciclo de actualización. |
| H06 | TIA Portal: HMI Easy Alarms (nMGtGfOX_2U), 18:20 | V15 (Comfort) | ~2019 | https://www.youtube.com/watch?v=nMGtGfOX_2U | completa | 03:27-04:26 alarmas discretas con tag entero y bit; 06:30 clase de alarma; 07:26 prueba; 12:23 acuse; 13:18-16:24 alarmas analógicas. |
| H07 | TIA Portal: IF THEN ELSE ELSIF in SCL (kc4BmLucoXw), 19:26 | V15/V16 | ~2020 | https://www.youtube.com/watch?v=kc4BmLucoXw | completa | 00:27 cuándo usar SCL; 03:22 plantilla IF; 04:27 uso de arreglos; 14:21-15:19 ELSE/ELSIF. |
| H08 | TIA Portal: Sequential Programming (S7-GRAPH) (CefjNWi0g9s), 32:13 | V15/V16 | ~2019 | https://www.youtube.com/watch?v=CefjNWi0g9s | completa | 03:51 pasos y transiciones; 12:56 calificador N; 27:50 modo automático. |
| H09 | TIA Portal: PLC Simulation (PLCSIM S7-1500 V20) (tG7XShPeHG8), 18:24 | V20 | 2025 | https://www.youtube.com/watch?v=tG7XShPeHG8 | completa | 00:59-01:55 tres variantes de PLCSIM; 02:54 licencia; 03:51-04:49 PLCSIM Advanced para comunicación externa; 06:45-08:38 desactivar comunicación externa al simular; 09:35 PLCSIM soft bus; 10:30 descarga solo por interfaz PLCSIM; 15:21-16:17 SIM tables; 17:15 guardar workspace. |
| H10 | TIA Portal: PLC Simulation Sequences (PLCSIM S7-1500 V20) (Xw1Wt-HuHis), 15:38 | V20 | 2025 | https://www.youtube.com/watch?v=Xw1Wt-HuHis | completa | 03:46-04:44 crear secuencia; 10:28-12:25 secuencia de inicialización; 14:15 una sola secuencia activa a la vez. |
| H11 | TIA Portal: PLC Simulation Hardware Events (PLCSIM S7-1500 V20) (UWGL6ilusJs), 14:38 | V20 | 2025 | https://www.youtube.com/watch?v=UWGL6ilusJs | completa | 00:57-01:55 eventos de hardware (interrupciones, falla de estación); 05:47-06:42 provocar falla de módulo; 07:39 "reparar"; 11:25 OB de error de diagnóstico; 09:31 y 13:18 PLCSIM se cuelga durante la grabación. |
| H12 | TIA Portal: FREE AI-Code Generation (MZkDtS6_bGs), 19:49 | V20 aprox. | 2025-2026 | https://www.youtube.com/watch?v=MZkDtS6_bGs | completa | 01:00 PLCSIM enlazado a TIA; 01:30 lista de E/S como contexto; 08:48-10:39 importar fuente SCL externa y generar bloques; 13:03 la IA no consideró paro y paro de emergencia como NC; 17:03 condición de carrera detectada; 17:34 "no es un reemplazo completo". |
| H13 | TIA Portal: Static vs Temp Variables (bayULTiT_A0), 14:27 | V16 aprox. | ~2021 | https://www.youtube.com/watch?v=bayULTiT_A0 | completa | 04:16 Temp pierde su valor; 08:26-09:51 Static reservada en memoria; 11:17 resumen de diferencias. |
| H14 | TIA Portal: Overlapping Access (Advanced Cross References) (jj4vnTIWLak), 11:16 | V16 aprox. | ~2021 | https://www.youtube.com/watch?v=jj4vnTIWLak | completa | 04:13 acceso solapado (byte que incluye el bit); 05:38 "check for overlapping accesses". |
| H15 | TIA Portal: Archive and Retrieve Projects (hNMcCgKdKe0), 6:54 | V16 | ~2020 | https://www.youtube.com/watch?v=hNMcCgKdKe0 | completa | 01:25 archivar proyecto comprimido; 04:10 recuperar. |
| H16 | TIA Portal: How to use Timers (TON, TOF, TP, TONR) (9OmEf2rRYgw), 15:32 | V15/V16 | ~2019 | https://www.youtube.com/watch?v=9OmEf2rRYgw | fallida para minutos (sin subtítulo en inglés) | Temporizadores IEC. [minuto no verificado] |
| H17 | TIA Portal: FC's and FB's When and How to use them (B0KjK0C5Hi0), 26:59 | V15/V16 | ~2019 | https://www.youtube.com/watch?v=B0KjK0C5Hi0 | fallida para minutos (solo subtítulo automático en alemán, ilegible) | FC vs FB, interfaz, Temp, Static, DB de instancia. [minuto no verificado] |
| H18 | TIA Portal: DB's (Data Blocks)... why and how?! (osuiU0Rn4OM), 18:23 | V15/V16 | ~2019 | https://www.youtube.com/watch?v=osuiU0Rn4OM | fallida para minutos | DB de instancia/global, valores de arranque, retentividad, snapshots. [minuto no verificado] |
| H19 | TIA Portal: Function Block Instances (Single, Multi, Parameter) (an3sUW6j0vY), 18:57 | V16 | ~2020 | https://www.youtube.com/watch?v=an3sUW6j0vY | fallida para minutos | Tipos de instancia. [minuto no verificado] |
| H20 | Data Types and How to know what you need! (QQIRjqPiDMU), 23:08 | V16 | ~2020 | https://www.youtube.com/watch?v=QQIRjqPiDMU | fallida para minutos | Tipos de datos. [minuto no verificado] |
| H21 | TIA Portal: IO-Devices / PLC-PLC Communication (ZcgyhDg97oM), 15:47 | V16 | ~2020 | https://www.youtube.com/watch?v=ZcgyhDg97oM | fallida para minutos | I-device PROFINET (según descripción: todas las S7-1500 y S7-1200 desde FW 4.0). [minuto no verificado] |
| H22 | TIA Portal: Analog Processing / NORM_X and SCALE_X (bSKgQRJbZ6g), 25:29 | V15/V16 | ~2019 | https://www.youtube.com/watch?v=bSKgQRJbZ6g | fallida para minutos | Escalamiento analógico y visualización en HMI. [minuto no verificado] |
| H23 | TIA Portal: Functions (and how to reuse them) (C8nqdIif91E), 21:32 | V15/V16 | ~2019 | https://www.youtube.com/watch?v=C8nqdIif91E | fallida para minutos | FC reutilizable, símbolos locales/globales. [minuto no verificado] |
| H24 | TIA Portal: Clock Memory (dV7g9-6V1Wk), 15:35 | V15 | ~2019 | https://www.youtube.com/watch?v=dV7g9-6V1Wk | solo listado | Byte de marcas de ciclo. [minuto no verificado] |
| H25 | How to get SIEMENS TIA Portal V15..V20 (xE25v2Y2_t4), 20:20 | V15-V20 | 2025 | https://www.youtube.com/watch?v=xE25v2Y2_t4 | solo listado | Enlaces a trials oficiales. [minuto no verificado] |
| H26 | TIA Portal: HMI Faceplates Part 3 - UDT implementation (vxVSMVLh2Mw), 17:24 | V16 aprox. | ~2021 | https://www.youtube.com/watch?v=vxVSMVLh2Mw | solo listado | Faceplates ligados a UDT (Comfort). [minuto no verificado] |

### D — Otras fuentes técnicas

| ID | Autor/Org | Título | Versión | Fecha | URL | Lectura | Qué cubre | Qué aporta que A-C no tienen |
|---|---|---|---|---|---|---|---|---|
| O01 | InsideApp S.r.l. (Italia) | Talk2Tia — repositorio GitHub (README, LICENSE, SECURITY.md, CHANGELOG, docs/getting-started.md) | Talk2Tia 1.3.0 para TIA Portal V21 | 2026-12-21 (v1.3.0) | https://github.com/insideapp-srl/talk2tia | completa | Servidor MCP open source (licencia MIT con aviso adicional de responsabilidad industrial) que usa la API oficial Openness; 125 herramientas; requisitos (Windows 10/11 x64, TIA Portal V21 con opción Openness, usuario en grupo "Siemens TIA Openness", .NET 4.8); instalación (MSI, winget, .mcpb, plugin de Claude Code); perfil de solo lectura; confirmaciones; guardas de descarga; diagnóstico vía CPU Web API; no afiliado a Siemens. | Es la única fuente sobre Talk2Tia (requisito explícito del usuario). Ninguna fuente A-C documenta un servidor MCP para TIA. |
| O02 | InsideApp S.r.l. | Talk2Tia — documentación (talk2tia.insideapp.it/docs) | 1.x | consultada 2026-12-21 | https://talk2tia.insideapp.it/docs | completa | Perfil `readonly` (`--read-only`, `TALK2TIA_READONLY=1`): qué incluye (lectura, ir online, comparación online, snapshots de DB) y qué excluye (escritura, guardar, compilar, descargar, `obj_set/invoke/create`); orden de selección toolsets→profile→allow→deny; `deny` siempre gana; `plc_download` requiere aprobación explícita y no detiene la CPU salvo `allowStop=true`; diagnóstico Web API soportado en S7-1500, ET 200SP CPU, S7-1200 G2 y PLCSIM Advanced con web server; PLCSIM clásico no mencionado. | Detalle operativo del perfil de solo lectura necesario para diseñar el flujo seguro. Mismo publicador que O01: cuenta como una sola fuente independiente. |
| O03 | Model Context Protocol (proyecto abierto, originado por Anthropic) | MCP Specification 2025-11-25 | MCP 2025-11-25 | 25-nov-2025 | https://modelcontextprotocol.io/specification/2025-11-25 | completa (resumen general y sección de seguridad) | Arquitectura host/cliente/servidor sobre JSON-RPC 2.0; primitivas tools/resources/prompts; principios de seguridad: consentimiento y control del usuario, privacidad de datos, "Tools represent arbitrary code execution", consentimiento explícito antes de invocar herramientas, anotaciones no confiables salvo servidor confiable. | Fundamento normativo de MCP; Siemens no documenta MCP en las fuentes A leídas. |
| O04 | Directorios de servidores MCP (mcpservers.org, lobehub) | Listados de otros servidores MCP para TIA Portal (T-IA Connect, TiaCommander, Init_Tia_MCP, vscode-tiaportal-mcp) | V17-V21 según listado | 2026 | https://mcpservers.org/servers/heilingbrunner/vscode-tiaportal-mcp | parcial (solo extractos del buscador; no se leyeron los repositorios) | Muestra que existen alternativas a Talk2Tia con licencias y versiones distintas (p. ej. una propietaria en beta gratuita, otra MIT para V20). | Contexto de ecosistema para la decisión de herramienta. No se usará como base de ningún paso del laboratorio. |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal (ISBN 978-1-80181-722-6) | TIA Portal V17 | abril 2022 | (libro del usuario, PDF local) | parcial (índice detallado y verificación de numeración; págs. impresas = pág. PDF − 17) | Lectura complementaria por lección. No es autoridad sobre V21. | Profundidad en diseño de objetos de control estándar, UDT e interfaces HMI con ejemplos completos. |

---

## 2. Hallazgos clave sobre V21

### Verificado (con fuente)

| Hallazgo | Fuentes | Confianza |
|---|---|---|
| TIA Portal V21 existe y está liberado; la documentación "What's new in V21" y el Readme de PLCSIM V21 están fechados 11/2025. | S01, S05, S03 | Alta |
| V21 recibió Update 1, 2 y 3 (Readme de updates editado 10/2026). | S03 | Media [fuente única, oficial] |
| TIA Portal V21.1 es una versión completa de la línea V21 (no service pack), disponible para descarga a fines de noviembre de 2026; dentro de la línea V21 ya no hay actualización de proyectos. | S02, S04 | Alta (2 fuentes oficiales) |
| Desde V21.1 la licencia depende del firmware de la PLC y la versión de runtime HMI, no de la versión del software; se permiten licencias mixtas. | S02, S04 | Alta |
| Desde V21 solo se pueden actualizar proyectos V14 o superiores; la migración de proyectos clásicos (STEP 7 V5.x) ya no se hace dentro de V21. | S01 | Media [fuente única, oficial] |
| SIMATIC SD (Source Documents) en V21 exporta/importa LAD, FBD, SCL, bloques mixtos, DB y tipos de datos como texto (`.s7dcl` + `.s7res`) e integra con Git. En V21.1 se agrega la configuración de hardware. | S01, S02, S04, O01 | Alta |
| Descarga con "Keep actual values" (sin reinicializar valores actuales aun con cambios estructurales en DB) requiere S7-1500 FW V4.1 y DB optimizados, con restricciones. | S01 | Media [fuente única, oficial] |
| Tipos de datos *named value* (NVT): detalles, control en tablas de observación con valores con nombre, comentarios como tooltip. | S01, S03 | Alta para existencia; detalles [fuente única] |
| S7-PLCSIM V21 incluye "Activity Log" y pestaña "Global Properties"; secuencias en tabla. | S05 | Media [fuente única, oficial] |
| S7-PLCSIM V21 simula S7-1200 G2 (problema conocido con "Upload as new station"; PID_Temp simulable en G2; bloques con protección de copia de G2 no soportados por PLCSIM). | S05, S17, S02 | Alta |
| WinCC Unified se puede simular junto con S7-PLCSIM en V21; sin licencia de runtime corre en modo demo. Orden: primero WinCC, luego PLCSIM. | S06 | Media [fuente única, oficial] |
| WinCC Basic/Comfort/Advanced/Professional siguen existiendo en V21; Siemens enfoca las mejoras de V21 y V21.1 en facilitar la transición a WinCC Unified. | S03, S01, S02 | Alta |
| En V21 existen "Unified Basic Panels" además de Unified Comfort Panels (mencionados en la nota de alarmas discretas con enteros). | S01 | Baja-media [fuente única] |
| Openness V21/V21.1 solo soporta .NET Framework 4.8; las apps V21 corren en V21.1 sin cambios. | S07, O01 | Alta (2 fuentes independientes) |
| Acceso Openness exige pertenecer al grupo local "Siemens TIA Openness". | S08, O01 | Media-alta [S08 verificado en V20/V21-zh] |
| V21 agrega un botón de información sobre el "Engineering Copilot TIA Standard"; el producto ahora se llama Eigen Engineering Agent y V21.1 se conecta a él; prueba de 1 mes. | S01, S18, S04, K06 | Alta |
| Para S7-1200 G2 Siemens recomienda firmware 4.1.X con TIA Portal V21 o superior. | S16 | Media [fuente única, oficial] |
| S7-PLCSIM Advanced V8.0 soporta S7-1200 G2. | S21 | Baja [fuente única; extracto de SITRAIN] |
| Talk2Tia apunta solo a TIA Portal V21 (lee ensamblados de `V21\net48`). | O01, O02 | Media [fuente única: mismo publicador] |

### No verificado / pendiente

- **Rutas de menú exactas de V21** para tablas de observación/forzado, Trace, comparación online/offline, buffer de diagnóstico, asignación de nombre de dispositivo PROFINET e instalación de GSDML: solo se confirmó la existencia de los temas en la documentación V20/V21.1 (S13, S15). Se leerán las páginas V21 completas en Fase 2 antes de escribir cada lección; donde solo haya V20 se marcará "[verificado en V20, pendiente confirmar en V21]".
- **Licencia de PLCSIM**: Hegamurl afirma que PLCSIM (no Advanced) funciona con la licencia estándar de STEP 7 (H09 02:54, H02). No se encontró confirmación oficial de V21. [fuente única por autor]
- **Prueba (trial) de V21.1**: un buscador reporta que la página de TIA Portal ofrece 21 días de prueba de V21.1; no se leyó la página de descarga de SiePortal. No se verificó si el trial incluye la opción **TIA Portal Openness** (requisito de Talk2Tia).
- **Compatibilidad de Talk2Tia con V21.1**: Talk2Tia declara V21; S07 indica que las apps Openness V21 corren en V21.1 sin cambios, pero no hay confirmación del autor.
- **Comunicación I-device entre dos instancias de PLCSIM (no Advanced)** en V21: no verificado. H09 menciona el "PLCSIM soft bus" entre dispositivos simulados (09:35), pero no prueba I-device.
- **Requisitos de sistema del Eigen Engineering Agent** (versiones de TIA soportadas): la página de requisitos no se leyó.
- **Styleguide V2.0** (versión más reciente en alemán): el enlace devolvió 404; se usa V1.1 (2015).
- **Edición 11/2023 del manual "Cycle and response times"**: solo existe confirmada en alemán por buscador; se leyó la edición inglesa 02/2014.

---

## 3. Afirmaciones [fuente única]

1. Desde V21 solo se actualizan proyectos V14 o superiores (S01).
2. "Keep actual values" requiere S7-1500 FW V4.1 y DB optimizados; no aplica a cambios de dimensión de arreglo, longitud de String, tipo de dato o retentividad (S01).
3. DB de hasta 60,000 líneas visibles (S01).
4. PLCSIM V21: "Activity Log" y "Global Properties" (S05).
5. Simulación Unified: iniciar WinCC antes que PLCSIM; modo demo sin licencia (S06).
6. Existencia de "Unified Basic Panels" (S01).
7. Firmware 4.1.X recomendado para S7-1200 G2 con V21 (S16).
8. PLCSIM Advanced V8.0 soporta S7-1200 G2 (S21, extracto).
9. PLCSIM (no Advanced) funciona con la licencia estándar de STEP 7 (H02, H09: mismo autor).
10. Detalles del perfil de solo lectura, herramientas y guardas de Talk2Tia (O01, O02: mismo publicador).
11. Cifras de beneficio del Eigen Engineering Agent (2-5x, hasta 80%, hasta 50%) — afirmación comercial (S18).
12. Proceso de alta del Eigen Engineering Agent: cuenta de organización, cancelación 3 días antes de la renovación (K06).
13. "Los FB se pueden modificar en runtime sin pasar a STOP" como ventaja frente a AOI de Rockwell (K02). Se presentará matizado con las condiciones de descarga de S01/B01 cap. 13.
14. GSDML: convención de nombres y versionado por esquema y fecha (S15).
15. Anidamiento de bloques máximo de 3-4 niveles como criterio de diagnóstico fácil (K04).
16. En la prueba de Hegamurl, la IA omitió que los botones de paro y paro de emergencia son NC y generó una condición de carrera (H12).

## 4. Conceptos con quórum (3+ fuentes independientes)

| Concepto | Fuentes |
|---|---|
| Ciclo de scan: leer entradas a la imagen de proceso → ejecutar OB cíclicos → escribir salidas; el tiempo de ciclo varía por interrupciones | S11, S12, H01 (02:54), K02, B01 cap. 4 |
| OB1 como OB cíclico principal y OB de eventos (cíclicos, hardware, arranque, error) | S09, S12, K02, H01, H11 |
| FB con DB de instancia conserva Static; Temp se pierde entre llamadas | S09, S10, K02, H13, B01 cap. 2 |
| Usar PLC data types (UDT) para estructurar datos e interfaces | S09, S10, K02, B01 cap. 3 |
| Multiinstancias para temporizadores y FB anidados | S09, S10, B01 cap. 8, H19 (título) |
| Direccionamiento simbólico y DB globales en lugar de marcas (M) | S09, S10, K02, H04 |
| Convenciones de nombres y comentarios como base de mantenibilidad | S10, K03, K04, B01 cap. 15 |
| Probar sin hardware con PLCSIM: SIM tables, secuencias, monitoreo | S05, H02, H09, H10, B01 cap. 7 |
| Exportación en texto (SIMATIC SD) para control de versiones con Git | S01, S02, S04, O01 |
| La IA genera código que requiere revisión humana y pruebas antes de llegar a una máquina | O01 (licencia), O03 (consentimiento), H12, K06 |
| WinCC Unified como sucesor; Basic/Comfort/Advanced aún disponibles en V21 | S01, S02, S03 |
| PLCSIM V21 simula S7-1200 G2 | S02, S05, S17 |
| Eigen Engineering Agent (antes Engineering Copilot TIA) como oferta oficial de IA | S01, S04, S18, K06 |

## 5. Fuentes descartadas o fallidas

| Fuente | Motivo |
|---|---|
| automation.com — "Siemens TIA Portal V21 engineering efficiency plant availability" | HTTP 403. Cubierta por S01/S04. |
| myshare-cms.siemens.com (varias páginas "siemens tia portal v21 download", "force table") | Texto generado automáticamente, incoherente según el buscador; no confiable pese al dominio. |
| industrialmonitordirect.com (varios artículos sobre forzado, G2 FW 4.1, PID) | Contenido con contradicciones internas y frente a Siemens; no aporta nada que no se pueda verificar en A. |
| Programming Styleguide V2.0 (alemán) | Enlace 404. |
| Página SIOS 81318674 (portal) | Página dinámica con JavaScript; no se extrajo contenido. Se usaron los PDF directos. |
| plcskilltree.thinkific.com (páginas de curso y "about") | 404; el sitio se movió a plcskilltree.com. |
| Guía gratuita "5 Simple Steps..." (Schrynemakers) | Requiere registro con correo; no se descargó. |
| Contenido de pago de PLC Skill Tree | Excluido por regla del usuario. |
| eeNews Europe, DCD Brasil, TI Inside (notas de prensa V21) | Redundantes con S04; no se leyeron. |
| Videos de Hegamurl sobre Unity, GRAFCET/FluidSIM | Fuera de alcance. |
| Videos de Hegamurl sobre Safety (Parts 1-5) y Startdrive G120 | Fuera de alcance (Safety y drives solo se mencionan). |

## 6. Metadatos de investigación

- **Profundidad**: Deep.
- **Búsquedas realizadas**: 25 (16 WebSearch, 7 búsquedas Firecrawl exitosas más 3 rechazadas por falta de créditos, 1 búsqueda en Apify Store, 1 listado del canal de Hegamurl).
- **Fuentes inventariadas**: 58 numeradas (21 Siemens, 6 Skill Tree, 26 Hegamurl, 4 otras D, 1 libro del usuario), más las descartadas de la sección 5.
- **Fuentes leídas completas**: 35 (S01, S03, S04, S05, S06, S07, S10, S12, S14, S18, S20, K01-K06, H01-H15, O01, O02, O03).
- **Fuentes leídas parcialmente**: 12 (S02, S08, S09, S11, S13, S15, S16, S17, S19, S21, O04, B01).
- **Source readers lanzados**: 0. Esta ejecución no tenía la herramienta Agent; se usó el *fallback* de lectura directa (WebFetch, Firecrawl scrape, Tavily extract, curl + pdftotext).
- **Fuentes verificadas directamente**: todas las de nivel A y O01/O02 (lectura propia, no resúmenes de terceros).
- **Fallos**: 1 HTTP 403 (automation.com); 2 HTTP 404 (Styleguide V2.0, thinkific); 1 página SIOS dinámica sin contenido; descarga directa del Programming Guideline devolvió HTML (se recuperó vía Firecrawl); créditos de Firecrawl agotados a mitad de la investigación (se continuó con WebFetch, Tavily y Apify); YouTube directo bloqueado con captcha.
- **Quórum**: 13 conceptos con 3+ fuentes (sección 4); 16 afirmaciones [fuente única] (sección 3).
- **Rondas recursivas (paso 3.5)**: 1 ronda tras el temario preliminar, dirigida a huecos: PROFINET/I-device/GSDML (S14, S15), S7-1200 G2 y PLCSIM (S16, S17, S19, S21), Openness (S07, S08), ciclo de scan (S11, S12), estructura oficial de cursos (S20), Skill Tree público (K02-K06), videos recientes de Hegamurl V20 e IA (H09-H15).
- **Videos de YouTube procesados**: 23 intentados; 15 con transcripción con marcas de tiempo (minutos verificados), 8 sin subtítulo en inglés utilizable (citados como "[minuto no verificado]"); 3 solo listados (H24-H26).
- **Estado de YouTube**: la API directa (youtube-transcript-api) y la página de YouTube están bloqueadas desde esta IP (captcha); la vía Firecrawl/Alexandria quedó sin créditos; las transcripciones se obtuvieron con el actor de Apify `johnvc/YoutubeTranscripts` (costo aproximado USD 0.07 en total) y una verificación cruzada con Tavily Extract (texto sin marcas de tiempo).
- **Libro de Bee**: mapeo por índice detallado; numeración verificada (página impresa = página del PDF − 17). No se copió texto.
