# 🍔 MenuSnap AI

SaaS MVP para digitalización instantánea de negocios de comida rápida.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React 18 + Vite + TypeScript |
| Estilos | Tailwind CSS v3 + Syne / DM Sans |
| Backend | Supabase (PostgreSQL + Auth + Storage) |
| Estado global | Zustand |
| Iconos | Lucide React |
| Routing | React Router v6 |

---

## 🚀 Instalación

```bash
# 1. Crear el proyecto base
npm create vite@latest menusnap-ai -- --template react-ts
cd menusnap-ai

# 2. Instalar dependencias
npm install @supabase/supabase-js zustand react-router-dom lucide-react
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p

# 3. Copiar todos los archivos de este proyecto

# 4. Configurar variables de entorno
cp .env.example .env
# Edita .env con tus credenciales de Supabase

# 5. Levantar el servidor de desarrollo
npm run dev
```

---

## 🗄️ Configuración de Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com)
2. En el SQL Editor, ejecuta **todo** el contenido de `supabase/schema.sql`
3. Copia tu `Project URL` y `anon key` en el archivo `.env`

---

## 📁 Estructura del proyecto

```
src/
├── components/      ← (componentes reutilizables embebidos en páginas)
├── pages/
│   ├── Auth.tsx         ← Login / Registro
│   ├── Onboarding.tsx   ← Wizard de configuración inicial
│   ├── Dashboard.tsx    ← Panel del dueño del negocio
│   └── MenuPublico.tsx  ← Menú público para clientes
├── services/
│   ├── negocioService.ts
│   └── productoService.ts
├── store/
│   └── carritoStore.ts  ← Zustand
├── types/
│   └── index.ts
├── utils/
│   ├── haversine.ts     ← Distancia GPS
│   ├── whatsapp.ts      ← Generador de link de pedido
│   ├── snapCreate.ts    ← Mock IA por nombre de imagen
│   └── slug.ts
├── lib/
│   └── supabase.ts
├── App.tsx              ← Router principal
└── main.tsx
```

---

## ✨ Funcionalidades MVP

### Para el dueño del negocio
- ✅ Registro y login con email/password
- ✅ Onboarding wizard (2 pasos): nombre, slug, WhatsApp, color, radio de entrega, ubicación GPS
- ✅ Dashboard con CRUD completo de productos
- ✅ **Snap & Create**: sube foto de un plato → la IA pre-rellena nombre, descripción y precio
- ✅ Editor de opciones por producto (tamaños, extras, etc.) con precios adicionales
- ✅ Toggle activo/inactivo por producto
- ✅ Configuración del negocio (color dinámico, WhatsApp, radio de entrega)
- ✅ Link copiable al menú público

### Para el cliente
- ✅ Menú público mobile-first en `/menu/:slug`
- ✅ Header con color de marca dinámico
- ✅ Cards de productos con imagen, descripción y precio
- ✅ Modal de configuración del producto (opciones radio/checkbox, notas especiales)
- ✅ Precio total en tiempo real
- ✅ **Geocerca Haversine**: verifica si el cliente está dentro del radio de entrega
- ✅ Carrito flotante con badge de cantidad
- ✅ Pedido formateado vía WhatsApp (con emojis, opciones, total y ubicación GPS)

---

## 🌐 Rutas

| Ruta | Descripción | Acceso |
|---|---|---|
| `/` | Redirect automático | — |
| `/auth` | Login y registro | Público |
| `/onboarding` | Configuración inicial | Autenticado |
| `/dashboard` | Panel del dueño | Autenticado |
| `/menu/:slug` | Menú del negocio | Público |

---

## 🔐 Seguridad (RLS)

- Cada dueño solo puede ver y modificar su propio negocio y productos
- El menú público es de solo lectura para cualquier visitante
- Las imágenes se almacenan en Supabase Storage con bucket público
