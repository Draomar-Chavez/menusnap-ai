import { supabase } from '../lib/supabase'
import type {
  Producto,
  ProductoFormData,
  OpcionProducto,
  OpcionFormData,
  ValorOpcion,
  ValorFormData,
} from '../types'

export const productoService = {
  async listarPorNegocio(negocioId: string): Promise<Producto[]> {
    const { data, error } = await supabase
      .from('productos')
      .select(`
        *,
        opciones:opciones_producto(
          *,
          valores:valores_opcion(*)
        )
      `)
      .eq('negocio_id', negocioId)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data || []
  },

  async listarActivos(negocioId: string): Promise<Producto[]> {
    const { data, error } = await supabase
      .from('productos')
      .select(`
        *,
        opciones:opciones_producto(
          *,
          valores:valores_opcion(*)
        )
      `)
      .eq('negocio_id', negocioId)
      .eq('activo', true)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data || []
  },

  async crear(negocioId: string, formData: ProductoFormData): Promise<Producto> {
    const { data, error } = await supabase
      .from('productos')
      .insert({ ...formData, negocio_id: negocioId })
      .select()
      .single()

    if (error) throw error
    return data
  },

  async actualizar(id: string, formData: Partial<ProductoFormData>): Promise<Producto> {
    const { data, error } = await supabase
      .from('productos')
      .update(formData)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  async eliminar(id: string): Promise<void> {
    const { error } = await supabase.from('productos').delete().eq('id', id)
    if (error) throw error
  },

  async subirImagen(negocioId: string, productoId: string, file: File): Promise<string> {
    const ext = file.name.split('.').pop()
    const path = `${negocioId}/${productoId}/${Date.now()}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from('productos')
      .upload(path, file, { upsert: true })

    if (uploadError) throw uploadError

    const { data } = supabase.storage.from('productos').getPublicUrl(path)
    return data.publicUrl
  },

  // ── Opciones ──────────────────────────────────────────────

  async crearOpcion(productoId: string, formData: OpcionFormData): Promise<OpcionProducto> {
    const { data, error } = await supabase
      .from('opciones_producto')
      .insert({ ...formData, producto_id: productoId })
      .select()
      .single()

    if (error) throw error
    return data
  },

  async actualizarOpcion(id: string, formData: Partial<OpcionFormData>): Promise<OpcionProducto> {
    const { data, error } = await supabase
      .from('opciones_producto')
      .update(formData)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  async eliminarOpcion(id: string): Promise<void> {
    const { error } = await supabase.from('opciones_producto').delete().eq('id', id)
    if (error) throw error
  },

  // ── Valores de opción ─────────────────────────────────────

  async crearValor(opcionId: string, formData: ValorFormData): Promise<ValorOpcion> {
    const { data, error } = await supabase
      .from('valores_opcion')
      .insert({ ...formData, opcion_id: opcionId })
      .select()
      .single()

    if (error) throw error
    return data
  },

  async actualizarValor(id: string, formData: Partial<ValorFormData>): Promise<ValorOpcion> {
    const { data, error } = await supabase
      .from('valores_opcion')
      .update(formData)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  async eliminarValor(id: string): Promise<void> {
    const { error } = await supabase.from('valores_opcion').delete().eq('id', id)
    if (error) throw error
  },
}
