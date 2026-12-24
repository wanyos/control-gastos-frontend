# Pasada de seguridad — dependency-upgrade-2026-12-24

2026-12-24. **El leader leyó el cambio sin commit; no se lanzó `/security-review`**,
porque esa herramienta solo revisa lo que ya tiene commit.

Sin hallazgos. Comprobado:
- Los nombres de paquete del lockfile son los mismos: 234 antes y 234 después. No entra ni sale
  ninguno; solo cambian versiones.
- Las 252 resoluciones llevan `integrity: sha512`. Ninguna usa `tarball`, `git+` ni `requiresBuild`.
- `pnpm install --frozen-lockfile --offline`: `Already up to date`.
- `pnpm audit --prod`: sin avisos conocidos. `pnpm audit`: 3 moderados, los mismos que antes.
- `src/`, `e2e/`, la configuración y los scripts de `package.json`, sin cambios.

No comprobado: el código interno de las versiones nuevas.
