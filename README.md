# CanchaPro

Alquiler de canchas deportivas con vista de cliente y vista de administración (React, TypeScript, Vite y Tailwind).

```bash
npm install
npm run dev
```

| Rol | Email | Contraseña |
| --- | --- | --- |
| Administrador | admin@canchas.com | admin123 |
| Cliente | martin.gomez@email.com | cliente123 |

Es un prototipo: los datos se guardan en el navegador (localStorage) y los pagos son simulados. En Configuración se pueden restablecer los datos de ejemplo.

- `src/logica.ts`: reglas de negocio (disponibilidad, liquidación, reembolsos).
- `src/store.tsx`: datos y acciones.
- `base_de_datos/`: diagrama EER y script SQL de MySQL.
