# Pasada de seguridad — minor-fixes-2026-12-17

2026-12-17. **Lectura del diff sin commit hecha por el leader; no se lanzó `/security-review`**,
porque esa herramienta adjunta lo commiteado y estos cambios no lo están.

Leído: todo el diff de `src/` sin los tests. Sin hallazgos: los textos nuevos se pintan con
interpolación de Vue, sin `v-html`; no hay escrituras nuevas; las lecturas nuevas de `Overview`
son `GET /api/movements` con parámetros propios; la dirección (`month`, `year`) se valida antes
de usarse; no cambian dependencias, configuración ni secretos.
