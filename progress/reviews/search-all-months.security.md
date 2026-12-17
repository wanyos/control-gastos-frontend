# Pasada de seguridad — search-all-months (F47)

Fecha: 2026-12-17. Hecha por el leader leyendo el diff sin commit (`git diff -- src`) con los
criterios de `/security-review`. No se ha vuelto a lanzar esa herramienta: solo adjunta lo
commiteado, y este código no lo está.

**Sin hallazgos.** Mismo endpoint de lectura, sin `from` ni `to`; el texto buscado viaja por el
mismo cliente que antes y se pinta con la interpolación de Vue. El parámetro nuevo de la
dirección (`all`) solo acepta `true`. Ningún `v-html`, `innerHTML`, `eval`, `window.open` ni
almacenamiento del navegador en las líneas añadidas.
