# Pasada de seguridad — dependency-upgrade-2026-12-17

2026-12-17. **Lectura del cambio sin commit hecha por el leader; no se lanzó `/security-review`**:
esa herramienta adjunta lo commiteado y estos cambios no lo están.

Sin hallazgos. Comprobado:
- De 233 nombres de paquete en el lockfile se pasa a 234: entra `character-entities`, no sale ninguno.
- Las 253 resoluciones llevan `integrity: sha512`; ninguna usa `tarball`, `git+` ni una dirección
  propia. Ninguna pide ejecutar código al instalar (`requiresBuild`: 0).
- `pnpm install --frozen-lockfile --offline`: `Already up to date`.
- `pnpm audit`: 4 moderados (antes 12, uno crítico). `pnpm audit --prod`: sin avisos conocidos.
- `src/`, configuración, scripts de `package.json` y secretos, sin cambios. La prueba e2e deja fuera
  solo la clave exacta `vue-router:scroll`.

No comprobado: el código interno de las versiones nuevas.
