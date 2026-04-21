/**
 * Genera un slug limpio y URL-friendly desde un texto.
 * Ej: "Mi Burger Shop 🍔" → "mi-burger-shop"
 */
export function generarSlug(texto: string): string {
  return texto
    .normalize('NFD')                         // Descomponer caracteres unicode
    .replace(/[\u0300-\u036f]/g, '')          // Quitar diacríticos (tildes)
    .replace(/[^\w\s-]/g, '')                 // Quitar emojis y caracteres especiales
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')                     // Espacios → guiones
    .replace(/-+/g, '-')                      // Múltiples guiones → uno
    .replace(/^-|-$/g, '')                    // Quitar guiones al inicio/fin
}
