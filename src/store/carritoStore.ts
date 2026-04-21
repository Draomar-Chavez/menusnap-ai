import { create } from 'zustand'
import type { ItemCarrito } from '../types'

interface CarritoStore {
  items: ItemCarrito[]
  agregarItem: (item: ItemCarrito) => void
  eliminarItem: (index: number) => void
  actualizarCantidad: (index: number, cantidad: number) => void
  limpiarCarrito: () => void
  totalGeneral: () => number
  cantidadTotal: () => number
}

export const useCarritoStore = create<CarritoStore>((set, get) => ({
  items: [],

  agregarItem: (item) => {
    set((state) => ({
      items: [...state.items, item],
    }))
  },

  eliminarItem: (index) => {
    set((state) => ({
      items: state.items.filter((_, i) => i !== index),
    }))
  },

  actualizarCantidad: (index, cantidad) => {
    if (cantidad < 1) return
    set((state) => ({
      items: state.items.map((item, i) => {
        if (i !== index) return item
        const precioUnitario = item.subtotal / item.cantidad
        return {
          ...item,
          cantidad,
          subtotal: precioUnitario * cantidad,
        }
      }),
    }))
  },

  limpiarCarrito: () => set({ items: [] }),

  totalGeneral: () => {
    return get().items.reduce((acc, item) => acc + item.subtotal, 0)
  },

  cantidadTotal: () => {
    return get().items.reduce((acc, item) => acc + item.cantidad, 0)
  },
}))
