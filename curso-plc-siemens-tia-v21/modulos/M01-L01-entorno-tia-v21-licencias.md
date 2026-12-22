# L01. TIA Portal V21: instalación, licencias y un proyecto bien cuidado

> Módulo M01 · Prerrequisitos: ninguno · Duración estimada: 3-4 h · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

1. Comprobar que tu PC y tu instalación de TIA Portal V21 cumplen lo que Siemens pide, con el último Update de V21 y la versión exacta anotada.
2. Revisar tú mismo, en Help > "Installed software" y en el Automation License Manager, qué productos y licencias tienes (STEP 7 Professional, WinCC Unified y Comfort, S7-PLCSIM).
3. Dejar listo TIA Portal Openness para M09: comprobar que está instalado y que tu usuario de Windows pertenece al grupo "Siemens TIA Openness".
4. Crear el proyecto `EstacionLlenado` con la CPU base del curso (S7-1500, CPU 1511-1 PN), compilarlo y correrlo en S7-PLCSIM.
5. Archivar y recuperar el proyecto (.zap21) y documentar tu entorno en `ENTORNO.md`.

## Prerrequisitos

- PC con Windows de 64 bits en una edición que Siemens acepte para STEP 7 Professional (ver "Requisitos de la PC") y permisos de administrador.
- TIA Portal V21 instalado desde el medio oficial de Siemens. Tu instalador (18-dic) incluyó STEP 7 Professional + Safety, WinCC Unified y Startdrive, y tienes licencia completa de STEP 7 Professional, WinCC Comfort/Unified y S7-PLCSIM.
- Ninguna lección previa.

## Por qué importa

En una integradora, antes que tu velocidad importa que tu entorno sea confiable: versión, licencias, respaldos y permisos correctos. Un proyecto abierto en la versión equivocada se actualiza sin regreso; una licencia que crees tener y no está instalada te deja sin poder cargar a la máquina el día de la puesta en marcha. Esta lección deja todo verificado y anotado antes de la primera red, y prepara desde hoy lo que M09 necesita (Openness y la "copia para IA").

## Qué instalaste y qué licencias necesitas

Tu instalador trae más productos de los que el curso usa. Esta tabla te dice para qué sirve cada uno aquí:

| Producto | ¿Lo usa el curso? | Para qué / nota |
|---|---|---|
| STEP 7 Professional | Sí, en todo el curso | Configura y programa S7-1500 (CPU base), S7-1200 (incluida la G2), S7-300/400 y CPU ET 200. STEP 7 Basic solo cubre S7-1200 (S38 [fuente única, tabla 2020], S39). |
| S7-PLCSIM V21 | Sí, desde esta lección | Simula S7-1500, S7-1200, S7-1200 G2, ET 200SP y otras familias (S50). Simular con **Online > Simulation** no requiere licencia adicional de PLCSIM (S32). |
| WinCC Unified | Sí, M06 (L17-L19) | HMI principal del curso: Unified Comfort Panel (decisión D2). La simulación de runtime Unified tiene sus propios requisitos; se ven en L17 (S06). |
| WinCC Comfort (paneles clásicos) | Sí, solo L19A | Mantener Comfort Panels existentes. Comprueba en "Installed software" que el soporte de Comfort Panels esté instalado; qué paquete del instalador lo agrega no se verificó en V21 [ruta no verificada en V21]. |
| STEP 7 Safety | No (decisión D8) | El paro de emergencia se simula como entrada estándar. Una máquina real exige CPU F y E/S de seguridad. |
| Startdrive | No | Puesta en marcha de variadores SINAMICS; fuera del alcance. |
| TIA Portal Openness | Sí, M09 | API para automatizar TIA Portal; Talk2Tia (L24-L25) la usa. En V21.1 Siemens la documenta como parte inherente de TIA Portal que se instala automáticamente (S69). |
| S7-PLCSIM Advanced | No por ahora (decisión D3) | Opción aparte; solo si el simulador estándar no alcanza, y se dirá explícitamente. |

> **Si usas S7-1200 G2:** STEP 7 Professional también la configura. Desde V20, STEP 7 Basic ya soporta la S7-1200 G2 estándar y F (S30), así que una laptop con solo Basic sirve para la G2 pero no para la S7-1500. Los lenguajes de la G2 son LAD, FBD, SCL y CEM: no tiene GRAPH ni STL (S31).

## Requisitos de la PC y versión exacta

Según la página de requisitos de V21 (S32):

| Concepto | Mínimo | Recomendado |
|---|---|---|
| Procesador | Intel Core i3-6100U, 2.30 GHz | Intel Core i5-12600HE |
| RAM | 8 GB | 16 GB (32 GB en proyectos grandes) |
| Disco | SATA con 20 GB libres | SSD con 50 GB libres |
| Pantalla | 1024 x 768 | 15.6" Full HD |

Sistemas operativos aceptados (64 bits): Windows 10 solo en Enterprise 21H2/2021 LTSC; Windows 11 Professional 24H2, Enterprise 24H2, Enterprise 24H2 LTSC, Enterprise 23H2 y Home 24H2, esta última **solo para ediciones Basic** (S32). Con STEP 7 Professional, Windows 11 Home no está en la lista, y eso incluye **Home Single Language**, la edición que traen muchas laptops vendidas en México (revísalo en Configuración > Sistema > Información). Si tu laptop la trae, TIA Portal normalmente instala y funciona, pero estás fuera de lo que Siemens soporta: anótalo en `ENTORNO.md` como desviación, no abras tickets de soporte sin decirlo y planea pasar a Windows 11 Pro antes de trabajar con proyectos de clientes. Siemens tampoco lista versiones de Windows más nuevas que las de esta tabla; si tu número de compilación es mayor que el de 24H2 (26100), anótalo también. También se aceptan Windows Server 2022 y 2025 Standard. Siemens pide las actualizaciones de seguridad de Windows al día hasta el boletín de agosto de 2025 (S32).

Desde V21 no hay service packs, sino Updates periódicos y hotfixes. Numeración técnica: 21.0.0.0 es V21, 21.0.1.0 es V21 Update 1 y 21.0.1.1 es un hotfix sobre el Update 1 (S34). Los Updates son acumulativos y pueden traer equipos nuevos; un proyecto que use esos equipos solo abre con la versión actualizada (S34). El Readme de Updates de V21 llegaba al Update 3 en su edición de octubre de 2026 (S03). Por eso:

1. Abre **Help > "Installed software"**: ahí se despliega cada producto con su versión, y el enlace "Detailed information about installed software" abre el detalle (S32).
2. Anota en `ENTORNO.md` la versión técnica de TIA Portal, STEP 7 Professional, WinCC Unified, WinCC Comfort (si aparece), S7-PLCSIM y STEP 7 Safety y Startdrive.
3. Instala el último Update de V21 disponible en SiePortal o con TIA Administrator (S34) y vuelve a anotar la versión.

V21.1 existe desde noviembre de 2026 como versión completa de la línea V21, con un esquema nuevo de licencias (ligadas al firmware de la PLC y no a la versión del software), sin actualizaciones de proyecto dentro de la línea y con hardware en SIMATIC SD (S02, S04). Todo eso está **disponible en V21.1, no en tu V21**. El curso se queda en V21 porque es tu instalación y porque Talk2Tia (M09) declara V21.

## Licencias: revisarlas con el Automation License Manager

El Automation License Manager (ALM) se instala automáticamente con TIA Portal y se queda instalado aunque desinstales TIA Portal; su manual está en Windows, en "Start > Siemens Automation > Documentation" (S32). Lo que la documentación de V21 deja claro (S32):

- Las claves de licencia (license keys) se instalan, transfieren y respaldan con el ALM. Instalar una clave la quita de su ubicación de origen.
- Las claves **no se pueden copiar**; un intento de copia destruye la clave.
- Antes de formatear, restaurar o "optimizar" el disco, o de reinstalar Windows, transfiere las claves a otro medio.
- Atrasar la fecha del sistema invalida todas las licencias, y cambiar la zona horaria a una que no sea de hora completa puede romperlas.
- Sin clave válida, TIA Portal arranca en modo sin licencia y te avisa.

Procedimiento de revisión (la interfaz del ALM no se verificó en documentación V21; se describe la función, no los menús) [ruta no verificada en V21]:

1. Abre el Automation License Manager desde el menú Inicio de Windows.
2. Selecciona el disco local donde están tus claves y revisa la lista. Esperado: claves de **STEP 7 Professional**, de **WinCC** (Unified y Comfort, con el nombre que traiga tu licencia) y, si las compraste, de STEP 7 Safety y otras opciones.
3. Anota en `ENTORNO.md` el nombre de cada licencia, su tipo y su ubicación.
4. Si tus licencias vinieron en una USB de Siemens, deja las claves en el disco local como indica el instalador y guarda la USB en un lugar seguro; no la formatees.

Si un producto aparece en "Installed software" pero no tiene clave en el ALM, TIA Portal lo abrirá en modo sin licencia: resuélvelo con quien te dio la licencia antes de seguir, no con atajos.

## TIA Portal Openness: listo para M09

Openness es la puerta por la que Talk2Tia y cualquier otra herramienta externa entran a TIA Portal. Hoy solo la dejas preparada; el análisis de riesgos se hace en L24.

Lo que dice Siemens:

- En V21.1, Openness es "una función inherente de TIA Portal" que se instala automáticamente; según los productos instalados se agregan ensamblados `Siemens.Engineering` adicionales, y la instalación crea una sola vez el grupo local de Windows **"Siemens TIA Openness"**. Un administrador debe autorizar a cada usuario (S69).
- TIA Portal revisa si el usuario pertenece a ese grupo (directamente o a través de otro grupo) cada vez que una aplicación Openness intenta conectarse; si pertenece, la aplicación arranca y se conecta (S08).
- La página equivalente de V21 no se pudo consultar (error 401), así que lo anterior está [verificado en V20 y V21.1, pendiente confirmar en V21].

Procedimiento (S08, documentado en V20 con capturas de Windows 7; en Windows 11 la consola es la misma):

1. Comprueba el grupo: abre **Computer Management > Local Users and Groups > Groups** y busca "Siemens TIA Openness". Si no existe, Openness no quedó instalado: revisa "Installed software" y, si hace falta, usa el instalador (`Start.exe` > **"Modify/Upgrade"** > marcar el componente > **"Modify"**, S32; el nombre exacto del componente no se verificó en V21 [ruta no verificada en V21]).
2. Selecciona el grupo, menú **Action > "Add to Group"**, botón **Add**, escribe tu usuario de Windows, **Check Names** y **OK** dos veces. Según la configuración del equipo, necesitarás derechos de administrador.
3. Cierra sesión en Windows y vuelve a entrar para que el cambio tenga efecto.
4. Anota en `ENTORNO.md`: grupo existente, usuario agregado, fecha.

Advertencia de integrador: pertenecer al grupo significa que una aplicación Openness que **tú autorices** puede leer y modificar los proyectos abiertos con tu usuario. Cuando una aplicación desconocida intenta conectarse, TIA Portal te pregunta si permites su acceso (S63): hasta L24, responde "no" a cualquier aplicación que no hayas instalado a propósito.

## Compatibilidad de proyectos: lo que no tiene regreso

La documentación de V21 es tajante (S33):

- V21 abre proyectos de V14 en adelante, pero **antes los actualiza** a V21 (extensión `.ap21`).
- Proyectos anteriores a V14 no se abren directo: primero se abren en V14, que los actualiza, y después en V21 (S33, S01).
- Un proyecto V21 **solo abre en V21 o superior**. No hay forma de regresarlo a V20.
- La migración de proyectos clásicos (STEP 7 V5.x) ya no se hace dentro de V21 (S01).

Si el cliente trabaja en V19 y abres su proyecto en V21, le entregas algo que ya no puede abrir: pregunta la versión y trabaja sobre una copia.

## Un proyecto bien cuidado: archivar y recuperar

Un proyecto de TIA Portal es una carpeta con muchos archivos, no un solo archivo. Para respaldarlo o enviarlo se usa el **archivo de proyecto** (project archive), que comprime la carpeta completa en un solo archivo con extensión `.zap21` (en general, `.zap` más el número de versión) (S33).

Archivar (S33):

1. Guarda el proyecto: el archivo toma el último estado **guardado**, no lo que tengas sin guardar.
2. **Project > "Archive ..."**. Se abre el diálogo "Archive".
3. En "Source path" está el proyecto `.ap21`.
4. Activa **"Archive as compressed file"** (genera el `.zap21`).
5. Activa **"Discard restorable data"** para no incluir el índice de búsqueda ni el resultado de compilación de HMI; se regeneran solos al recuperar.
6. Activa **"Add date and time to the target name"**: así cada respaldo queda fechado.
7. Elige "Target path" y pulsa **Archive**. La ruta por defecto se cambia en **Options > Settings > General > Archive settings**.

Solo se archivan proyectos de la versión actual, y el proyecto no necesita estar abierto (S33).

Recuperar (S33): sin ningún proyecto abierto, **Project > "Open"**, botón **"Browse"**, eliges el `.zap21`, después la carpeta destino con **"Select folder"**. El proyecto se descomprime y se abre; si el archivo trae un proyecto de V14 a V20, TIA Portal te pide actualizarlo.

Regla de integrador para este curso: tendrás tres copias con papeles distintos.

| Copia | Dónde | Para qué |
|---|---|---|
| Proyecto de trabajo | `D:\TIA\EstacionLlenado` (o similar, fuera de carpetas sincronizadas) | Desarrollo diario |
| Archivos fechados `.zap21` | Carpeta de respaldos + nube o USB | Regresar a un punto conocido |
| Copia para IA | Carpeta separada, recuperada de un `.zap21` | Solo en M09; nunca se abre el original con herramientas de IA |

## Ejemplo en PLCSIM

Objetivo: probar que la cadena completa (TIA Portal, licencia, CPU, simulador) funciona.

1. Crea un proyecto nuevo llamado `EstacionLlenado` (S33 enlaza el tema "Creating a project"; los menús de creación no se verificaron en V21 [ruta no verificada en V21]).
2. Agrega un dispositivo: en el diálogo "Add new device" elige la **CPU 1511-1 PN**, número de artículo **6ES7511-1AL03-0AB0**, con el firmware más alto que te ofrezca el catálogo. Lo esperado es **V4.1**: la hoja de datos indica que esta CPU se configura con FW V4.1 a partir de TIA Portal V21 (S75 [visto solo en extracto del buscador]), y V21 trae funciones exclusivas de S7-1500 FW V4.1, como "Keep actual values" al cargar (S01). Renombra el dispositivo a `PLC_Estacion`.
3. Al insertar una CPU S7-1500 con firmware V2.9 o posterior, aparece el asistente de seguridad (Security Wizard), que configura la protección de los datos confidenciales de configuración, el modo de comunicación segura PG/PC y HMI y la protección de acceso a la PLC; se puede volver a abrir después desde la configuración de hardware (S76) [verificado en material de V17, pendiente confirmar en V21]. Para el curso en simulación: lee cada paso y anota en `ENTORNO.md` lo que elegiste; los detalles se ven en L03.
4. Compila el dispositivo. Debe terminar sin errores (el programa está vacío salvo `Main` [OB1]). La CPU 1511-1 PN no trae E/S integradas (S74): los módulos se agregan en L03.
5. Selecciona `PLC_Estacion` y usa **Online > Simulation** (S32). Se abre S7-PLCSIM y crea una instancia simulada.
6. Carga (download) la configuración y el programa a la instancia simulada y pon la CPU en RUN. Los nombres exactos de los diálogos de carga no se verificaron en V21 [ruta no verificada en V21]; Hegamurl muestra el flujo completo con S7-1500 en V15 (H02, 03:24 y 05:23) y en V20 (H09).

Qué observar y resultado esperado:

- En PLCSIM, la instancia aparece en RUN.
- En TIA Portal, al conectarte online, el árbol del proyecto muestra símbolos verdes de "sin diferencias" entre proyecto y CPU (el detalle de comparación se ve en L15).
- Si la simulación no arranca o aparece un aviso, no lo interpretes de memoria: copia el texto exacto en `ENTORNO.md` y revisa Help > "Installed software" y el ALM.

> **Si usas S7-1200 G2:** en el paso 2 elige la CPU 1214C G2 DC/DC/DC, **6ES7214-1AH50-0XB0**, firmware **V4.1**, el que Siemens recomienda para la G2 con V21 (S16, S30, S31); en el paso 3 STEP 7 también lanza el asistente de seguridad (S31). Nota del Readme de PLCSIM V21: con una instancia simulada de S7-1200 G2 (1212/1214, V4.1), "Upload device as new station" exige poner el modo de comunicación de la instancia en "TCP/IP" (S05).

## Práctica

Entregable: el entorno verificado y el proyecto base de la estación, respaldado y documentado.

1. `ENTORNO.md` lleno con la plantilla de esta lección: versiones de "Installed software", licencias del ALM, Openness y grupo, opciones del asistente de seguridad.
2. Proyecto `EstacionLlenado` con `PLC_Estacion` (CPU 1511-1 PN, 6ES7511-1AL03-0AB0, FW V4.1 o el que tengas), compilado y corriendo en PLCSIM.
3. Archivo `EstacionLlenado_<fecha>.zap21` creado con las opciones de la sección de archivo.
4. Recupera ese `.zap21` en otra carpeta (`D:\TIA\Pruebas\Recuperado`), ábrelo y compílalo. Comprueba que tenga el mismo dispositivo (`PLC_Estacion`, mismo número de artículo y firmware) y los mismos bloques que el original, y que corra en PLCSIM igual que antes. Cierra y borra la copia de prueba.
5. `ENTORNO.md` va al repositorio de portafolio en L23.

## Errores comunes

| Error | Consecuencia | Cómo evitarlo |
|---|---|---|
| Descargar instaladores o "cracks" de sitios no oficiales | Malware en la PC con la que te conectarás a máquinas de clientes; fin de tu credibilidad | Solo medio oficial de Siemens o SiePortal. H25 lista enlaces a pruebas oficiales (00:46 sitio oficial de Siemens y versión de prueba de 21 días; 18:00 ejecutar como administrador y Automation License Manager); tú ya tienes licencia completa |
| Abrir el proyecto de un cliente en una versión mayor | Queda actualizado y ya no abre en su versión (S33) | Preguntar versión; trabajar sobre una copia recuperada del `.zap` |
| Suponer que "si está instalado, está licenciado" | TIA Portal abre en modo sin licencia el día menos oportuno (S32) | Cruzar "Installed software" con las claves del ALM |
| Usar Windows 11 Home con STEP 7 Professional | Edición no soportada para Professional (S32) | Windows 11 Professional o Enterprise de la lista |
| Archivar sin guardar | El `.zap21` no trae tus últimos cambios (S33) | Guardar, luego archivar |
| Formatear o restaurar Windows con las claves instaladas | Pierdes la licencia (S32) | Transferir claves con el ALM antes |
| Atrasar la fecha de la PC "para probar algo" | Invalida todas las licencias (S32) | Nunca cambiar fecha; usar PLCSIM para pruebas de tiempo |
| Aceptar cualquier aplicación Openness que pida acceso | Una herramienta desconocida puede modificar tu proyecto con tu usuario (S08, S63) | Hasta L24, negar todo lo que no instalaste a propósito |
| Elegir en el catálogo un firmware distinto al del equipo real | La carga falla o pierdes funciones como "Keep actual values" (S01) | En planta, el firmware de la placa de la CPU; en el curso, V4.1 |
| Confundir V21.1 con un parche de V21 | Expectativas falsas sobre licencias y funciones (S02, S04) | V21.1 es otra versión de la línea; tu curso es V21 |

## Checklist de entorno y plantilla ENTORNO.md

Checklist (márcalo antes de L02):

- [ ] Windows en una edición de la lista de S32 válida para STEP 7 Professional, con actualizaciones al día.
- [ ] TIA Portal V21 con el último Update; versiones anotadas desde Help > "Installed software".
- [ ] Claves de STEP 7 Professional y WinCC visibles en el ALM; cada producto instalado tiene su licencia.
- [ ] Soporte de WinCC Unified y de Comfort Panels presente (este último para L19A).
- [ ] S7-PLCSIM V21 instalado y probado con Online > Simulation.
- [ ] Grupo "Siemens TIA Openness" existente y tu usuario agregado; sesión cerrada y reabierta.
- [ ] Proyecto `EstacionLlenado` con CPU 1511-1 PN corriendo en PLCSIM.
- [ ] Primer `.zap21` creado, recuperado y probado.
- [ ] Carpetas de trabajo, respaldos y "copia para IA" definidas.

Plantilla `ENTORNO.md`:

```markdown
# Entorno de desarrollo - EstacionLlenado

| Elemento | Valor |
|---|---|
| Windows (edición y versión) | |
| TIA Portal (versión técnica, p. ej. 21.0.x.x, y Update) | |
| STEP 7 (edición y versión) | Professional |
| WinCC Unified / soporte de Comfort Panels (versión) | |
| S7-PLCSIM (versión) | |
| Otros productos instalados (STEP 7 Safety, Startdrive) | |
| Licencias en el ALM (nombre, tipo, ubicación) | |
| Grupo "Siemens TIA Openness" existe / usuario agregado (fecha) | |
| CPU base | CPU 1511-1 PN, 6ES7511-1AL03-0AB0, FW ____ |
| Opciones elegidas en el asistente de seguridad | |
| Carpeta de trabajo / respaldos / copia para IA | |
| Desviaciones (p. ej. edición de Windows no listada) | |
| Fecha de la última revisión | |
```

## Puntos clave

- STEP 7 Professional configura S7-1500 y S7-1200 (incluida la G2); simular con Online > Simulation no pide licencia extra de PLCSIM.
- "Instalado" no es "licenciado": cruza Help > "Installed software" con el Automation License Manager y anota ambos.
- V21 recibe Updates acumulativos y hotfixes; instala el último y anota la versión técnica.
- Openness ya queda listo para M09: grupo "Siemens TIA Openness" con tu usuario, y ninguna aplicación desconocida autorizada.
- Abrir un proyecto en V21 lo actualiza sin regreso; el `.zap21` es tu respaldo: guardar, archivar con fecha, probar la recuperación.

## Quiz

1. Tu laptop trae Windows 11 Home 24H2 y vas a trabajar con STEP 7 Professional. ¿Está soportado? ¿Qué haces?
2. ¿Qué pasa si abres en tu TIA Portal V21 un proyecto que el cliente mantiene en V19?
3. ¿Qué diferencia hay entre V21 Update 2 y V21.1?
4. ¿Por qué eliges FW V4.1 para la CPU 1511-1 PN en este curso, y qué elegirías en un proyecto real?
5. Agregaste tu usuario al grupo "Siemens TIA Openness" y una aplicación que no conoces pide acceso a TIA Portal. ¿Qué haces y por qué?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. No: la página de requisitos de V21 acepta Windows 11 Home 24H2 solo para ediciones Basic (S32). Anótalo como desviación en `ENTORNO.md` y pasa a Windows 11 Professional o Enterprise de la lista.
2. TIA Portal te pide actualizarlo a V21 y, una vez actualizado, el proyecto solo abre en V21 o superior (S33). Por eso se trabaja sobre una copia y se pregunta la versión del cliente.
3. Un Update es una mejora acumulativa dentro de V21 (21.0.2.0 en la numeración técnica) (S34). V21.1 es una versión completa de la línea V21 con funciones y esquema de licencias nuevos (S02, S04); en el curso se trata como "disponible en V21.1, no en tu V21".
4. Porque es el firmware que V21 ofrece para esta CPU (S75) y habilita funciones nuevas de V21, como "Keep actual values" al cargar (S01). En un proyecto real eliges el firmware de la CPU física instalada, porque la configuración cargada debe corresponder al equipo.
5. Negarle el acceso. El grupo permite que TIA Portal acepte conexiones Openness de tu usuario (S08), y TIA Portal te pregunta por cada aplicación desconocida (S63): una herramienta no revisada podría leer o modificar tus proyectos. Las herramientas se autorizan en M09, después del análisis de riesgos de L24.

</details>

## Para profundizar

- **Bee (B01)**: cap. 1, págs. 4-35 impresas (PDF 21-52): vistas Portal y Proyecto, árbol del proyecto, librerías y entorno de prueba online. Está escrito para V17 y con S7-1500, como la CPU base del curso; los conceptos aplican, los menús de V21 se toman de esta lección.
- **Hegamurl**: H15 "Archive and Retrieve Projects" (V16), 01:25 (archivar) y 04:10 (recuperar); en V21 la extensión es `.zap21`. H02 (V15, S7-1500), 03:24 y 05:23, y H09 (V20, S7-1500) para ver el flujo de simulación. H25 "How to get SIEMENS TIA Portal V15..V20" (00:46 sitio oficial de Siemens y versión de prueba de 21 días; 18:00 ejecutar como administrador y Automation License Manager), solo como referencia de enlaces oficiales.

## Estado de verificación

| Afirmación o ruta | Estado | Fuente |
|---|---|---|
| Requisitos de hardware y sistemas operativos de V21; Windows 11 Home solo para ediciones Basic | Verificado en V21 | S32 |
| Help > "Installed software" | Verificado en V21 | S32 |
| `Start.exe` > "Modify/Upgrade" > "Modify" | Verificado en V21 | S32 |
| "Online > Simulation" sin licencia adicional de PLCSIM | Verificado en V21 | S32 |
| Familias que simula PLCSIM V21 (incluye S7-1500 y S7-1200 G2) | Verificado (ayuda de PLCSIM V21) | S50 |
| Comportamiento de claves de licencia y ALM | Verificado en V21 (función); interfaz del ALM [ruta no verificada en V21] | S32 |
| Updates y hotfixes; numeración técnica; Readme hasta Update 3 | Verificado (documentos Siemens V21) | S34, S03 |
| Project > "Archive ..." y sus opciones; `.zap21`; Options > Settings > General > Archive settings | Verificado en V21 | S33 |
| Project > "Open" > "Browse" > "Select folder" para recuperar | Verificado en V21 | S33 |
| Compatibilidad V14+ y proyectos V21 solo en V21+ | Verificado en V21 | S33, S01 |
| STEP 7 Professional configura S7-1500; Basic solo S7-1200 | Verificado en hoja de datos V20 y folleto [fuente única, tabla 2020] | S38, S39 |
| Openness inherente, instalado automáticamente, crea el grupo "Siemens TIA Openness" | [verificado en V21.1, pendiente confirmar en V21] (página V21 devolvió 401) | S69 |
| Procedimiento para agregar usuarios al grupo y cerrar sesión | [verificado en V20, pendiente confirmar en V21] | S08 |
| Firewall de Openness (pregunta por cada aplicación desconocida) | Verificado en repositorio oficial de Siemens | S63 |
| CPU 1511-1 PN 6ES7511-1AL03-0AB0 con FW V4.1 desde TIA Portal V21 | Solo extracto del buscador de la hoja de datos [fuente única]; el alumno lo confirma en el catálogo | S75 |
| "Keep actual values" exige S7-1500 FW V4.1 | Verificado en V21 | S01 |
| Asistente de seguridad al insertar S7-1500 FW V2.9+ | [verificado en material de V17, pendiente confirmar en V21] | S76 |
| Soporte de Comfort Panels: qué paquete del instalador lo agrega | [ruta no verificada en V21] | — |
| Menús de creación de proyecto, de carga a PLCSIM y de la interfaz del ALM | [ruta no verificada en V21] | — |
| Nombre exacto del componente Openness en el instalador | [ruta no verificada en V21] | — |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S01 | Siemens AG | What's new in V21: SIMATIC STEP 7 ("Keep actual values", S7-1500 FW V4.1) | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21/simatic-step-7 |
| S02 | Siemens AG | What's new in TIA Portal V21.1 | https://docs.tia.siemens.cloud/r/en-us/v21.1/what-s-new-in-tia-portal?contentId=XTbdzoW~ePq2u~BZAEtfvg |
| S03 | Siemens AG | Liesmich TIA Portal Updates (Readme de Updates V21: Update 1, 2, 3) | https://docs.tia.siemens.cloud/r/de-de/v21-updates/liesmich-tia-portal-updates |
| S04 | Siemens AG | Comunicado: fin de las actualizaciones de proyecto dentro de la línea V21 | https://press.siemens.com/global/en/node/7501 |
| S05 | Siemens AG | S7-PLCSIM Readme V21 | https://cache.industry.siemens.com/dl/files/163/109997163/att_1348297/v1/Readme_enUS_en-US.pdf |
| S06 | Siemens AG | Simulating a project (RT Unified), V21 | https://docs.tia.siemens.cloud/r/en-us/v21/simulate-runtime-rt-unified/simulating-unified-pc-rt-unified/simulating-a-project-rt-unified |
| S08 | Siemens AG | Adding users to the "Siemens TIA Openness" user group (V20) | https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-openness-api-for-automation-of-engineering-workflows/basics/installation/adding-users-to-the-siemens-tia-openness-user-group |
| S16 | Siemens AG | SIMATIC S7-1200 G2 Migration Guideline V1.3 | https://cache.industry.siemens.com/dl/files/503/109986503/att_1345406/v4/109986503_S7-1200G2_MigrationGuideline_DOC_en.pdf |
| S30 | Siemens AG | SIMATIC S7-1200 G2 Technical Data and Applications (2026) | https://assets.new.siemens.com/siemens/assets/api/uuid:b443c8fb-1a8c-42cc-8403-788d1565105c/SIMATIC-S7-1200-G2-Technical-data-and-applications_original.pdf |
| S31 | Siemens AG | S7-1200 G2 Programmable Logic Controller, System Manual V1.0 01/2025 | https://docs.tia.siemens.cloud/r/simatic_s7_1200_g2_manual_collection_enus_20/plc-concepts-configuration-and-programming/program-structure/execution-of-the-user-program |
| S32 | Siemens AG | TIA Portal V21, Installation: requirements, installed software, modifying products, licensing, license keys | https://docs.tia.siemens.cloud/r/en-us/v21/installation |
| S33 | Siemens AG | TIA Portal V21, Editing projects: project archives and compatibility between versions | https://docs.tia.siemens.cloud/r/en-us/v21/editing-projects/archiving-and-retrieving-projects/creating-a-project-archive |
| S34 | Siemens AG | TIA Portal V21 Updates: Version numbering and faster support through hotfixes | https://cache.industry.siemens.com/dl/files/775/109989775/att_1356675/v1/VersionNumbering_TIA_V21_Updates_enUS.pdf |
| S38 | Siemens K.K. (Japón) | Folleto "TIAポータル SIMATIC STEP 7" (tabla Basic/Professional, mayo 2020) | https://assets.new.siemens.com/siemens/assets/api/uuid:cfbfc625-bf15-4a2a-8db2-176ec9dfc598/tia-portal-step7.pdf |
| S39 | Siemens AG | Hoja de datos 6ES7822-0AA24-0YA5, SIMATIC STEP 7 Basic V20 (copia en RS) | https://docs.rs-online.com/220c/A700000015530276.pdf |
| S50 | Siemens AG | S7-PLCSIM online help, Operating Manual, V21, 11/2025 (A5E46238743-AJ) | https://cache.industry.siemens.com/dl/files/161/109997161/att_1348284/v1/S7-PLCSIM_Help_en-US.pdf |
| S63 | Siemens AG | tia-portal-ai-extensions (GitHub), skill `licensing-and-firewall` | https://github.com/siemens/tia-portal-ai-extensions |
| S69 | Siemens AG | TIA Portal Openness V21.1: Requirements; Installing TIA Portal Openness | https://docs.tia.siemens.cloud/r/en-us/v21.1/tia-portal-openness-api-for-automation-of-engineering-workflows/basics/installation/installing-tia-portal-openness |
| S74 | Siemens AG | Datenblatt 6AG1511-1AL03-2AB0, SIPLUS S7-1500 CPU 1511-1 PN basada en 6ES7511-1AL03-0AB0 (13.02.2026; copia en RS) | https://docs.rs-online.com/356c/A700000015310977.pdf |
| S75 | Siemens AG | Hoja de datos 6ES7511-1AL03-0AB0, CPU 1511-1 PN (inglés; copia Mouser; leída solo como extracto de buscador) | https://www.mouser.lt/datasheet/3/5917/10/6ES75111AL030AB0_datasheet_en.pdf |
| S76 | Siemens AG (DI FA) | TIA Portal V17 Launch Webinar: Technical Highlights (05/2021), pág. 34 "Security Wizard" | https://assets.new.siemens.com/siemens/assets/api/uuid:1dbdbf0e-eb1c-429b-b043-2e78e818d8b2/v17-launch-webinar-tia-portal-v17-technical-highlights.pdf |
| H02 | Hegamurl | TIA Portal: PLC Simulation (PLCSIM S7-1500) | https://www.youtube.com/watch?v=c6RNn3z00Fs |
| H09 | Hegamurl | TIA Portal: PLC Simulation (PLCSIM S7-1500 V20) | https://www.youtube.com/watch?v=tG7XShPeHG8 |
| H15 | Hegamurl | TIA Portal: Archive and Retrieve Projects | https://www.youtube.com/watch?v=hNMcCgKdKe0 |
| H25 | Hegamurl | How to get SIEMENS TIA Portal V15..V20 | https://www.youtube.com/watch?v=xE25v2Y2_t4 |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal | libro del alumno |
