export interface Negocio {
  id: string
  user_id: string
  nombre: string
  slug: string
  color_hex: string
  logo_url?: string
  whatsapp: string
  lat?: number
  lng?: number
  radio_entrega_km: number
  created_at: string
}

export interface Producto {
  id: string
  negocio_id: string
  nombre: string
  descripcion?: string
  precio_base: number
  imagen_url?: string
  activo: boolean
  created_at: string
  opciones?: OpcionProducto[]
}

export interface OpcionProducto {
  id: string
  producto_id: string
  nombre: string
  tipo: 'single' | 'multiple'
  required: boolean
  valores?: ValorOpcion[]
}

export interface ValorOpcion {
  id: string
  opcion_id: string
  nombre: string
  precio_adicional: number
}

export interface ItemCarrito {
  producto: Producto
  cantidad: number
  opcionesSeleccionadas: ValorOpcionSeleccionada[]
  notasEspeciales?: string
  subtotal: number
}

export interface ValorOpcionSeleccionada {
  opcionId: string
  opcionNombre: string
  valorId: string
  valorNombre: string
  precioAdicional: number
}

export interface SnapResult {
  nombre: string
  descripcion: string
  precio_base: number
  categoria: string
}

export interface NegocioFormData {
  nombre: string
  slug: string
  whatsapp: string
  color_hex: string
  lat?: number
  lng?: number
  radio_entrega_km: number
}

export interface ProductoFormData {
  nombre: string
  descripcion: string
  precio_base: number
  imagen_url: string
  activo: boolean
}

export interface OpcionFormData {
  nombre: string
  tipo: 'single' | 'multiple'
  required: boolean
}

export interface ValorFormData {
  nombre: string
  precio_adicional: number
}

export interface UbicacionUsuario {
  lat: number
  lng: number
}

export interface EstadoGeocerca {
  dentro: boolean
  distanciaKm: number | null
  permisoDenegado: boolean
  cargando: boolean
}
