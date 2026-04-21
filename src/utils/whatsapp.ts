import type { ItemCarrito } from '../types'

/**
 * Genera un link de WhatsApp con el pedido formateado.
 */
export function generarLinkWhatsApp(
  numero: string,
  items: ItemCarrito[],
  ubicacion?: { lat: number; lng: number }
): string {
  const lineas: string[] = []

  lineas.push('Hola, quiero pedir 😊')
  lineas.push('')
  lineas.push('🛒 *Mi pedido:*')
  lineas.push('')

  for (const item of items) {
    lineas.push(`• *${item.producto.nombre}* x${item.cantidad}`)

    if (item.opcionesSeleccionadas.length > 0) {
      const opcionesTexto = item.opcionesSeleccionadas
        .map((o) => o.valorNombre)
        .join(', ')
      lineas.push(`  Opciones: ${opcionesTexto}`)
    }

    if (item.notasEspeciales) {
      lineas.push(`  Nota: ${item.notasEspeciales}`)
    }

    lineas.push(`  Subtotal: $${formatearPrecio(item.subtotal)}`)
    lineas.push('')
  }

  const total = items.reduce((acc, item) => acc + item.subtotal, 0)
  lineas.push(`💰 *Total: $${formatearPrecio(total)}*`)

  if (ubicacion) {
    lineas.push('')
    lineas.push(`📍 Mi ubicación: ${ubicacion.lat.toFixed(6)},${ubicacion.lng.toFixed(6)}`)
  }

  const mensaje = lineas.join('\n')
  const numerolimpio = numero.replace(/\D/g, '')
  return `https://wa.me/${numerolimpio}?text=${encodeURIComponent(mensaje)}`
}

function formatearPrecio(precio: number): string {
  return new Intl.NumberFormat('es-CO').format(precio)
}
