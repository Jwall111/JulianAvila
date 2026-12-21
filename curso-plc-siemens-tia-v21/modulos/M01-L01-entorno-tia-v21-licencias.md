# L01. TIA Portal V21: instalación, licencias y un proyecto bien cuidado

> Módulo M01 · Prerrequisitos: ninguno · Duración estimada: 3-4 h · Versión: TIA Portal V21

## Objetivo

Al terminar esta lección podrás:

1. Comprobar que tu PC y tu instalación de TIA Portal V21 cumplen lo que Siemens pide, y que tienes el último Update de V21.
2. Saber con precisión qué cubre tu licencia de STEP 7 Basic (CPU, paneles, simulador, Openness) y revisarlo tú mismo.
3. Crear el proyecto `EstacionLlenado` con la CPU de referencia del curso (S7-1200 G2, CPU 1214C G2), compilarlo y correrlo en S7-PLCSIM.
4. Archivar y recuperar el proyecto (.zap21) y documentar tu entorno en `ENTORNO.md`.

## Prerrequisitos

- PC con Windows 10/11 de 64 bits y permisos de administrador (la sección "Requisitos de la PC" dice exactamente qué ediciones acepta Siemens).
- TIA Portal V21 con STEP 7 Basic instalado desde el medio oficial de Siemens (USB o descarga de SiePortal), con tu licencia completa.
- Ninguna lección previa.

## Por qué importa

En una integradora, antes que tu velocidad importa que tu entorno sea confiable: versión, licencia y respaldos correctos. Un proyecto abierto en la versión equivocada se actualiza sin regreso; una licencia mal entendida te hace prometer una CPU que no puedes programar. Esta lección lo resuelve antes de la primera red y prepara la "copia para IA" de M09.

## Qué cubre tu licencia de STEP 7 Basic

La pregunta "¿qué puedo hacer con mi licencia?" tiene respuesta concreta en las fuentes de Siemens. Resumen:

| Producto o función | ¿Lo cubre STEP 7 Basic? | Fuente y nota |
|---|---|---|
| S7-1200 (incluida la S7-1200 G2, estándar y F) | Sí | S30: desde V20, STEP 7 Basic soporta CPU y E/S S7-1200 (G2) estándar y fail-safe, y E/S ET 200SP. S39 (hoja de datos V20): "for configuration of SIMATIC S7-1200; SIMATIC Basic Panels; SIMATIC Unified Basic Panels". |
| S7-1500, S7-300/400, CPU ET 200 | No: requieren STEP 7 Professional | S38 (folleto de Siemens Japón, tabla de funciones con fecha mayo 2020). [fuente única] para la tabla, pero coherente con S39, que solo lista S7-1200. Por eso el curso usa S7-1200 G2 (decisión D1). |
| S7-PLCSIM (simulador estándar) | Sí, incluido; **simular la 1214C G2 con licencia Basic: no confirmado por fuente** | S32: simular la PLC con el comando de STEP 7 "Online > Simulation" no requiere licencia adicional de PLCSIM. S38 también lo marca como incluido. S05 confirma que PLCSIM V21 simula la 1212/1214 G2 V4.1, pero no dice con qué edición de STEP 7. Un hilo del foro de Siemens (solo extracto) reporta que simular una G2 pidió licencia de STEP 7 Professional o de PLCSIM Advanced, y otra respuesta dice que con Basic funciona: lo resuelves con la prueba práctica de abajo. |
| S7-PLCSIM Advanced | No (opción, y solo listada para Professional) | S38 [fuente única]. El curso no lo necesita (decisión D3). |
| WinCC Basic: Basic Panels y Unified Basic Panels | Sí | S39 (V20). Para V21 solo se vio el texto de la hoja de datos 6ES7822-0AA25-0YA5 en un buscador: [pendiente confirmar texto completo en V21]. |
| WinCC Comfort (Comfort Panels) | No: es una opción aparte | S38 [fuente única, tabla 2020]. Importa para M06 y para la lección puente L19A. |
| TIA Portal Openness | **No confirmado para STEP 7 Basic en V21** | S38 lo marca como incluido en Basic, pero es una tabla de 2020 [fuente única]. Los requisitos de Openness de V21.1 consultados por el líder del curso solo citan STEP 7/WinCC Professional como ejemplo. Lo compruebas tú en tu PC con la prueba práctica de abajo. Se usará en M09 con Talk2Tia. |
| GRAPH y STL | No en S7-1200 | S31 (manual del G2): los lenguajes del S7-1200 G2 son LAD, FBD, SCL y CEM. |

Ojo: "Basic" no es algo que se "desbloquee" dentro del proyecto; define qué familias de CPU puedes configurar. Y aunque el simulador de PLC viene incluido, la simulación de pantallas WinCC puede pedir licencias de runtime (S32); eso se ve en M06.

## Requisitos de la PC y versión exacta

Según la página de requisitos de V21 (S32):

| Concepto | Mínimo | Recomendado |
|---|---|---|
| Procesador | Intel Core i3-6100U, 2.30 GHz | Intel Core i5-12600HE |
| RAM | 8 GB | 16 GB (32 GB en proyectos grandes) |
| Disco | SATA con 20 GB libres | SSD con 50 GB libres |
| Pantalla | 1024 x 768 | 15.6" Full HD |

Sistemas operativos aceptados (64 bits): Windows 10 solo en Enterprise 21H2/2021 LTSC; Windows 11 Professional 24H2, Enterprise 24H2, Enterprise 24H2 LTSC, Enterprise 23H2 y Home 24H2 (esta última solo para ediciones Basic). También Windows Server 2022 y 2025 Standard. Siemens pide las actualizaciones de seguridad de Windows al día hasta el boletín de agosto de 2025 (S32). Si tu laptop trae Windows 10 Home o Pro, no está en la lista.

Desde V21 no hay service packs, sino Updates periódicos y hotfixes. Numeración técnica: 21.0.0.0 es V21, 21.0.1.0 es V21 Update 1 y 21.0.1.1 es un hotfix sobre el Update 1 (S34). Los Updates son acumulativos y pueden traer equipos nuevos; un proyecto que use esos equipos solo abre con la versión actualizada (S34). Por eso:

- Instala el último Update de V21 disponible en SiePortal o con TIA Administrator (S34).
- Revisa qué tienes instalado en **Help > "Installed software"**; ahí se despliega cada producto con su versión, y el enlace "Detailed information about installed software" abre el detalle (S32).

V21.1 existe desde noviembre de 2026 como versión completa de la línea V21, con un esquema nuevo de licencias (la licencia depende del firmware de la PLC y no de la versión del software), sin actualizaciones de proyecto dentro de la línea y con hardware en SIMATIC SD (S02, S04). Todo eso está **disponible en V21.1, no en tu V21**. El curso se queda en V21 porque es tu instalación y porque Talk2Tia (M09) declara solo V21.

## Compatibilidad de proyectos: lo que no tiene regreso

La documentación de V21 es tajante (S33):

- V21 abre proyectos de V14 en adelante, pero **antes los actualiza** a V21 (extensión `.ap21`).
- Proyectos anteriores a V14 no se abren directo: primero se abren en V14, que los actualiza, y después en V21 (S33, S01).
- Un proyecto V21 **solo abre en V21 o superior**. No hay forma de regresarlo a V20.
- La migración de proyectos clásicos (STEP 7 V5.x) ya no se hace dentro de V21 (S01).

Si el cliente trabaja en V19 y abres su proyecto en V21, le entregas algo que ya no puede abrir: pregunta la versión y trabaja sobre una copia.

## Licencias: revisarlas con el Automation License Manager

El Automation License Manager (ALM) se instala automáticamente con TIA Portal y se queda instalado aunque desinstales TIA Portal (S32). Siemens remite su manual a "Start > Siemens Automation > Documentation" en Windows (S32). Lo que la documentación de V21 sí deja claro:

- Las claves de licencia (license keys) se instalan, transfieren y respaldan con el ALM. Instalar una clave la quita de su ubicación de origen (S32).
- Las claves **no se pueden copiar**; un intento de copia destruye la clave (S32).
- Antes de formatear, restaurar o "optimizar" el disco, o de reinstalar Windows, desinstala las claves (transfiérelas a otro medio) (S32).
- Atrasar la fecha del sistema invalida todas las licencias, y cambiar la zona horaria a una que no sea de hora completa puede romperlas (S32).
- Sin clave válida, TIA Portal arranca en modo sin licencia y te avisa (S32).

Procedimiento de revisión (la interfaz del ALM no se verificó en documentación V21; se describe la función, no los menús) [ruta no verificada en V21]:

1. Abre el Automation License Manager desde el menú Inicio de Windows.
2. Selecciona el disco local donde están tus claves y revisa la lista: debe aparecer la clave de **STEP 7 Basic** con su tipo de licencia.
3. Anota en `ENTORNO.md` el nombre de la licencia, el tipo y la ubicación. Si hay claves de WinCC Comfort o WinCC Unified más allá de WinCC Basic, anótalas: definen qué panel podrás usar en M06.
4. Si tu licencia está en una USB de Siemens, deja la clave en el disco local como indica el instalador y guarda la USB en un lugar seguro; no la formatees.

Comprobar Openness (lo necesitarás en M09):

1. En TIA Portal, **Help > "Installed software"** (S32): busca en la lista una entrada de TIA Portal Openness. El nombre exacto del renglón no se verificó en V21 [ruta no verificada en V21].
2. En Windows, revisa que exista el grupo local **"Siemens TIA Openness"**; se crea al instalar TIA Portal y TIA Portal comprueba la pertenencia del usuario cada vez que una aplicación Openness intenta acceder (S08) [verificado en V20, pendiente confirmar en V21]. No agregues tu usuario todavía: eso se hace en L24, con el análisis de riesgos.
3. Si Openness no aparece, se agrega con el instalador: doble clic en `Start.exe` del medio de instalación, opción **"Modify/Upgrade"**, marcar el componente y **"Modify"** (S32). El nombre exacto del componente en la lista no se verificó en V21.

### Verificación práctica de lo que ninguna fuente confirma

Dos preguntas no las confirma ninguna fuente (ver la tabla de cobertura): (a) si S7-PLCSIM simula la CPU 1214C G2 con tu licencia de STEP 7 Basic y (b) si TIA Portal Openness funciona con STEP 7 Basic V21. Las respondes tú con evidencia, en `ENTORNO.md`:

| Prueba | Cómo | Qué registrar |
|---|---|---|
| Licencias presentes | Automation License Manager, como en la sección anterior | Nombre y tipo de cada clave (STEP 7 Basic, WinCC, PLCSIM si aparece por separado) |
| Simulación de la G2 con Basic | Ejecuta el "Ejemplo en PLCSIM" de esta lección completo, hasta tener la instancia en RUN | Si la simulación arrancó o si TIA Portal o PLCSIM mostraron un aviso de licencia; copia el texto exacto del aviso y una captura |
| Openness instalado | Help > "Installed software" y grupo local "Siemens TIA Openness" | Si aparece la entrada de Openness y si existe el grupo |
| Openness usable con Basic | No se prueba aún: requiere agregar tu usuario al grupo y una aplicación Openness, y eso se decide en L24 con el análisis de riesgos | "Pendiente L24" |

Si aparece un aviso de licencia, no busques atajos: documéntalo y avisa al responsable del curso o a tu integradora. Si Openness no está o no funciona con Basic, M09 se ajustará; conviene saberlo desde hoy.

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
2. Agrega un dispositivo: en el diálogo "Add new device" elige la CPU 1214C G2 por número de artículo y firmware (S31). Para el curso: **6ES7214-1AH50-0XB0** (CPU 1214C DC/DC/DC, 14 DI / 10 DQ integradas) (S30, S31) y firmware **V4.1**, que es el que Siemens recomienda para la G2 con V21 (S16) y el que menciona el Readme de PLCSIM V21 (S05). Renombra el dispositivo a `PLC_Estacion`.
3. Al insertar una CPU S7-1200 G2, STEP 7 lanza el asistente de seguridad (security wizard) (S31) [verificado en manual G2 de V20, pendiente confirmar en V21]. Para este curso en simulación: lee cada paso y anota en `ENTORNO.md` lo que elegiste. Los detalles se ven en L03.
4. Compila el dispositivo. Debe terminar sin errores (el programa está vacío salvo `Main` [OB1]).
5. Selecciona `PLC_Estacion` y usa **Online > Simulation** (S32). Se abre S7-PLCSIM y crea una instancia simulada.
6. Carga (download) la configuración y el programa a la instancia simulada y pon la CPU en RUN. Los nombres exactos de los diálogos de carga no se verificaron en V21 [ruta no verificada en V21]; Hegamurl muestra el flujo completo en V15 (H02, 03:24 y 05:23) y en V20 (H09).

Qué observar y resultado esperado:

- En PLCSIM, la instancia aparece en RUN.
- En TIA Portal, al conectarte online, el árbol del proyecto muestra símbolos verdes de "sin diferencias" entre proyecto y CPU (el detalle de comparación se ve en L15).
- Si la simulación no arranca o aparece un aviso de licencia, no lo interpretes de memoria: copia el texto exacto y regístralo en la tabla de verificación práctica. Revisa también Help > "Installed software".

Nota del Readme de PLCSIM V21: con una instancia simulada de S7-1200 G2 (1212/1214, V4.1), la función "Upload device as new station" exige poner el modo de comunicación de la instancia en "TCP/IP" (S05). No la necesitas aquí, pero explica un error frecuente.

## Práctica

Entregable: el proyecto base de la estación, respaldado y documentado.

1. Proyecto `EstacionLlenado` con `PLC_Estacion` (CPU 1214C G2, FW V4.1), compilado y corriendo en PLCSIM.
2. Archivo `EstacionLlenado_<fecha>.zap21` creado con las opciones de la sección anterior.
3. Recupera ese `.zap21` en otra carpeta (`D:\TIA\Pruebas\Recuperado`), ábrelo, compílalo y comprueba que es idéntico. Cierra y borra la copia de prueba.
4. Crea `ENTORNO.md` con la plantilla de la herramienta de esta lección. Este archivo va al repositorio de portafolio en L23.

## Errores comunes

| Error | Consecuencia | Cómo evitarlo |
|---|---|---|
| Descargar instaladores o "cracks" de sitios no oficiales | Malware en la PC con la que te conectarás a máquinas de clientes; fin de tu credibilidad | Solo medio oficial de Siemens o SiePortal. Hegamurl lista enlaces a pruebas oficiales en H25 [minuto no verificado]; este curso no usa trials. |
| Abrir el proyecto de un cliente en una versión mayor | Queda actualizado y ya no abre en su versión (S33) | Preguntar versión; trabajar sobre una copia recuperada del `.zap` |
| Prometer una S7-1500 con licencia Basic | No podrás configurarla (S38) | Revisar la tabla de cobertura antes de cotizar |
| Archivar sin guardar | El `.zap21` no trae tus últimos cambios (S33) | Guardar, luego archivar |
| Formatear o restaurar Windows con las claves instaladas | Pierdes la licencia (S32) | Transferir claves con el ALM antes |
| Atrasar la fecha de la PC "para probar algo" | Invalida todas las licencias (S32) | Nunca cambiar fecha; usar PLCSIM para pruebas de tiempo |
| Confundir V21.1 con un parche de V21 | Expectativas falsas sobre licencias y funciones (S02, S04) | V21.1 es otra versión de la línea; tu curso es V21 |

## Checklist de entorno y plantilla ENTORNO.md

Checklist (márcalo antes de L02):

- [ ] Windows en una edición de la lista de S32, con actualizaciones al día.
- [ ] TIA Portal V21 con el último Update; versión anotada desde Help > "Installed software".
- [ ] Clave de STEP 7 Basic visible en el ALM; claves de WinCC anotadas.
- [ ] S7-PLCSIM V21 instalado y probado con Online > Simulation.
- [ ] TIA Portal Openness presente (o ausente) en la lista de software instalado; grupo "Siemens TIA Openness" revisado; resultado anotado.
- [ ] Resultado de simular la 1214C G2 con licencia Basic anotado (arrancó / aviso de licencia con su texto).
- [ ] Proyecto `EstacionLlenado` con CPU 1214C G2 FW V4.1 corriendo en PLCSIM.
- [ ] Primer `.zap21` creado, recuperado y probado.
- [ ] Carpetas de trabajo, respaldos y "copia para IA" definidas.

Plantilla `ENTORNO.md`:

```markdown
# Entorno de desarrollo - EstacionLlenado

| Elemento | Valor |
|---|---|
| Windows (edición y versión) | |
| TIA Portal (versión técnica, p. ej. 21.0.x.x) | |
| STEP 7 (edición y tipo de licencia) | Basic |
| WinCC (licencias encontradas en el ALM) | |
| S7-PLCSIM (versión) | |
| TIA Portal Openness instalado | sí / no (y si existe el grupo "Siemens TIA Openness") |
| Simulación de la 1214C G2 con licencia Basic | arrancó / aviso de licencia (texto exacto) |
| CPU de referencia | CPU 1214C G2, 6ES7214-1AH50-0XB0, FW V4.1 |
| Opciones elegidas en el asistente de seguridad | |
| Carpeta de trabajo / respaldos / copia para IA | |
| Fecha de la última revisión | |
```

## Puntos clave

- STEP 7 Basic programa S7-1200 (incluida la G2) y trae PLCSIM y WinCC Basic; la S7-1500 exige Professional. Simular la G2 con Basic y usar Openness con Basic se comprueban en tu PC, porque ninguna fuente lo confirma.
- V21 recibe Updates acumulativos y hotfixes; instala el último y anota la versión técnica.
- Abrir un proyecto en V21 lo actualiza sin regreso; trabaja siempre sobre copias.
- El `.zap21` es tu respaldo y tu forma de entregar: guardar, archivar con fecha, probar la recuperación.
- Las licencias viven en el ALM: no se copian, se transfieren, y se cuidan antes de tocar el disco o la fecha.

## Quiz

1. Tu jefe te pide revisar una S7-1500 de un cliente con tu laptop. ¿Puedes hacerlo con tu licencia y por qué?
2. ¿Qué pasa si abres en tu TIA Portal V21 un proyecto que el cliente mantiene en V19?
3. ¿Qué diferencia hay entre V21 Update 2 y V21.1?
4. ¿Por qué activar "Discard restorable data" al archivar no te hace perder información?
5. Un compañero quiere copiar tu clave de licencia a su USB "para tener respaldo". ¿Qué le dices?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. No para configurarla ni programarla: STEP 7 Basic configura S7-1200 (incluida la G2) y paneles Basic; S7-1500 requiere STEP 7 Professional (S38, S39). Lo correcto es decirlo antes de ir a planta.
2. TIA Portal te pide actualizarlo a V21 y, una vez actualizado, el proyecto solo abre en V21 o superior (S33). Por eso se trabaja sobre una copia y se pregunta la versión del cliente.
3. Un Update es una mejora acumulativa dentro de V21 (21.0.2.0 en la numeración técnica) (S34). V21.1 es una versión completa de la línea V21 con funciones y esquema de licencias nuevos (S02, S04); en el curso se trata como "disponible en V21.1, no en tu V21".
4. Porque esa opción solo excluye el índice de búsqueda y el resultado de compilación de HMI, que TIA Portal restaura automáticamente en segundo plano al recuperar (S33).
5. Que no se puede: las claves no se copian y un intento de copia las destruye. Se transfieren o se respaldan con el Automation License Manager (S32).

</details>

## Para profundizar

- **Bee (B01)**: cap. 1, págs. 4-35 impresas (PDF 21-52): vistas Portal y Proyecto, árbol del proyecto, librerías y entorno de prueba online. Está escrito para V17; los conceptos aplican, los menús de V21 se toman de esta lección.
- **Hegamurl**: H15 "Archive and Retrieve Projects" (V16), 01:25 (archivar) y 04:10 (recuperar); en V21 la extensión es `.zap21`. H25 "How to get SIEMENS TIA Portal V15..V20" [minuto no verificado], solo como referencia de enlaces oficiales; no usar instaladores no oficiales. H02 (V15), 03:24 y 05:23, y H09 (V20) para ver el flujo de simulación.

## Estado de verificación

| Afirmación o ruta | Estado | Fuente |
|---|---|---|
| Requisitos de hardware y sistemas operativos de V21 | Verificado en V21 | S32 |
| Help > "Installed software" | Verificado en V21 | S32 |
| `Start.exe` > "Modify/Upgrade" > "Modify" | Verificado en V21 | S32 |
| "Online > Simulation" sin licencia adicional de PLCSIM | Verificado en V21 | S32 |
| Comportamiento de claves de licencia y ALM | Verificado en V21 (función); interfaz del ALM no verificada | S32 |
| Project > "Archive ..." y sus opciones; `.zap21`; Options > Settings > General > Archive settings | Verificado en V21 | S33 |
| Project > "Open" > "Browse" > "Select folder" para recuperar | Verificado en V21 | S33 |
| Compatibilidad V14+ y proyectos V21 solo en V21+ | Verificado en V21 | S33, S01 |
| Numeración de Updates y hotfixes | Verificado (documento Siemens V21) | S34 |
| Cobertura de STEP 7 Basic (S7-1200 sí, S7-1500 no) | Verificado en V20/hoja de datos y folleto; texto completo de la hoja V21 pendiente | S38 [fuente única, tabla 2020], S39 (V20), S30 |
| Openness incluido en STEP 7 Basic | No confirmado en V21: S38 [fuente única, tabla 2020] lo marca incluido; requisitos de Openness V21.1 solo citan Professional como ejemplo (revisión del líder). Se verifica en la práctica | S38 |
| Simulación de la CPU 1214C G2 en PLCSIM con licencia STEP 7 Basic | No confirmado: S05 confirma la simulación de la G2 pero no la edición de STEP 7; extracto de foro contradictorio. Se verifica en la práctica | S05, S32 |
| Grupo "Siemens TIA Openness" | [verificado en V20, pendiente confirmar en V21] | S08 |
| Asistente de seguridad al insertar CPU G2 | [verificado en manual G2 de V20, pendiente confirmar en V21] | S31 |
| Menús de creación de proyecto, de carga a PLCSIM y de la interfaz del ALM | [ruta no verificada en V21] | — |
| Nombre exacto del componente Openness en el instalador | [ruta no verificada en V21] | — |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S01 | Siemens AG | What's new in V21 (TIA Portal) | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21/tia-portal |
| S02 | Siemens AG | What's new in TIA Portal V21.1 | https://docs.tia.siemens.cloud/r/en-us/v21.1/what-s-new-in-tia-portal?contentId=XTbdzoW~ePq2u~BZAEtfvg |
| S04 | Siemens AG | Comunicado: fin de las actualizaciones de proyecto dentro de la línea V21 | https://press.siemens.com/global/en/node/7501 |
| S05 | Siemens AG | S7-PLCSIM Readme V21 | https://cache.industry.siemens.com/dl/files/163/109997163/att_1348297/v1/Readme_enUS_en-US.pdf |
| S08 | Siemens AG | Adding users to the "Siemens TIA Openness" user group (V20) | https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-openness-api-for-automation-of-engineering-workflows/basics/installation/adding-users-to-the-siemens-tia-openness-user-group |
| S16 | Siemens AG | SIMATIC S7-1200 G2 Migration Guideline V1.3 | https://cache.industry.siemens.com/dl/files/503/109986503/att_1345406/v4/109986503_S7-1200G2_MigrationGuideline_DOC_en.pdf |
| S30 | Siemens AG | SIMATIC S7-1200 G2 Technical Data and Applications (2026) | https://assets.new.siemens.com/siemens/assets/api/uuid:b443c8fb-1a8c-42cc-8403-788d1565105c/SIMATIC-S7-1200-G2-Technical-data-and-applications_original.pdf |
| S31 | Siemens AG | S7-1200 G2 Programmable Logic Controller, System Manual V1.0 01/2025 (A5E52923928-AA) | https://docs.tia.siemens.cloud/r/simatic_s7_1200_g2_manual_collection_enus_20/plc-concepts-configuration-and-programming/program-structure/execution-of-the-user-program |
| S32 | Siemens AG | TIA Portal V21, Installation: General software and hardware requirements; Displaying the installed software; Modifying or updating installed products; Licensing STEP 7 and WinCC; Handling licenses and license keys; Notes on licenses | https://docs.tia.siemens.cloud/r/en-us/v21/installation |
| S33 | Siemens AG | TIA Portal V21, Editing projects: Creating a project archive; Retrieving compressed project; Working with project archives; Compatibility between TIA Portal versions | https://docs.tia.siemens.cloud/r/en-us/v21/editing-projects/archiving-and-retrieving-projects/creating-a-project-archive |
| S34 | Siemens AG | TIA Portal V21 Updates: Version numbering and faster support through hotfixes | https://cache.industry.siemens.com/dl/files/775/109989775/att_1356675/v1/VersionNumbering_TIA_V21_Updates_enUS.pdf |
| S38 | Siemens K.K. (Japón) | Folleto "TIAポータル SIMATIC STEP 7" (tabla de funciones Basic/Professional, mayo 2020; PDF 10/2025) | https://assets.new.siemens.com/siemens/assets/api/uuid:cfbfc625-bf15-4a2a-8db2-176ec9dfc598/tia-portal-step7.pdf |
| S39 | Siemens AG | Hoja de datos 6ES7822-0AA24-0YA5, SIMATIC STEP 7 Basic V20 (copia en RS) | https://docs.rs-online.com/220c/A700000015530276.pdf |
| H02 | Hegamurl | TIA Portal: PLC Simulation (PLCSIM S7-1500) | https://www.youtube.com/watch?v=c6RNn3z00Fs |
| H09 | Hegamurl | TIA Portal: PLC Simulation (PLCSIM S7-1500 V20) | https://www.youtube.com/watch?v=tG7XShPeHG8 |
| H15 | Hegamurl | TIA Portal: Archive and Retrieve Projects | https://www.youtube.com/watch?v=hNMcCgKdKe0 |
| H25 | Hegamurl | How to get SIEMENS TIA Portal V15..V20 | https://www.youtube.com/watch?v=xE25v2Y2_t4 |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal | libro del alumno |
