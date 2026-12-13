# Reglas de Sincronización Automática (`landingpagepersonal`)

## Contexto del proyecto

- **Sitio / Dominio:** `https://cesargutierrez.app` (`CNAME` en raíz, desplegado vía GitHub Pages desde la rama `main`).
- **Repositorio GitHub:** `https://github.com/cesaraugustogutierrez/landingpagepersonal.git`
- **Google Apps Script:** Script ID `1pXveeuXI7H_iLUiAQuGns8nwJieGOIV3gkU8r8CM_pL4MqbbMo0_hPoU` (`rootDir: gas` en `.clasp.json`).
- **Deployment Web App fijo en producción:** `AKfycbwtIdWZrmOds6wPn6SeS3ZSE7qF2Ac8m5CWeBGWlJbd99jEAzEwOnZimdycH8bw6LP6Sg` (usado en `js/config.js`).
- **CLI de Apps Script en Windows PowerShell:** Usar siempre `clasp.cmd` (no `clasp`), porque la política de ejecución de PowerShell bloquea `clasp.ps1`.

## Auto-Pull al iniciar una tarea de cambios

Antes de empezar a editar archivos en una nueva solicitud del usuario:

1. Revisar `git status`.
2. Si el árbol de trabajo está limpio, ejecutar automáticamente `git pull origin main` para traer los últimos cambios.
3. Si hay cambios locales sin commit o conflictos al hacer pull, detenerse y avisar al usuario antes de sobrescribir nada.
4. Si el usuario indica que hizo cambios directamente en el editor web de Apps Script, verificar primero revisando `git diff` tras `clasp.cmd pull`, asegurándose de conservar `gas/Code.gs` (evitar archivos duplicados `gas/Code.js` o `gas/Código.js`).

## Auto-Push y despliegue automático al terminar cambios

Al finalizar cualquier cambio solicitado en el proyecto (y tras verificar que no haya errores), sincronizar automáticamente sin esperar a que el usuario lo pida:

1. Revisar `git status` y `git diff --stat`; asegurarse de no incluir archivos sensibles (`.clasprc.json`, `.env`, credenciales).
2. Ejecutar `git add` de los archivos correspondientes, `git commit -m "<mensaje claro en estilo conventional commits>"` y `git push origin main`.
3. Si se modificó algún archivo dentro de `gas/` (`Code.gs`, `appsscript.json`, etc.):
   - Ejecutar `clasp.cmd push` (si el manifest `appsscript.json` cambió y solicita confirmación, usar `clasp.cmd push -f`).
   - Actualizar el deployment Web App existente para mantener intacta la URL en `js/config.js`:
     `clasp.cmd deploy -i AKfycbwtIdWZrmOds6wPn6SeS3ZSE7qF2Ac8m5CWeBGWlJbd99jEAzEwOnZimdycH8bw6LP6Sg -d "<resumen corto del cambio>"`
   - **Nunca** crear un deployment nuevo sin `-i AKfycbwtIdWZrmOds6wPn6SeS3ZSE7qF2Ac8m5CWeBGWlJbd99jEAzEwOnZimdycH8bw6LP6Sg` salvo instrucción explícita del usuario.
4. Informar brevemente al usuario el hash del commit subido a GitHub y, si hubo cambios en `gas/`, la nueva versión desplegada en Apps Script.

**Excepción:** Si el usuario pide explícitamente probar solo en local o no subir aún, omitir el push/deploy.
