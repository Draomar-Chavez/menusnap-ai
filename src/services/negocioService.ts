import { supabase } from '../lib/supabase'
import type { Negocio, NegocioFormData } from '../types'

export const negocioService = {
  async obtenerPorUserId(userId: string): Promise<Negocio | null> {
    const { data, error } = await supabase
      .from('negocios')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (error) {
      if (error.code === 'PGRST116') return null // No encontrado
      throw error
    }
    return data
  },

  async obtenerPorSlug(slug: string): Promise<Negocio | null> {
    const { data, error } = await supabase
      .from('negocios')
      .select('*')
      .eq('slug', slug)
      .single()

    if (error) {
      if (error.code === 'PGRST116') return null
      throw error
    }
    return data
  },

  async crear(userId: string, formData: NegocioFormData): Promise<Negocio> {
    const { data, error } = await supabase
      .from('negocios')
      .insert({ ...formData, user_id: userId })
      .select()
      .single()

    if (error) throw error
    return data
  },

  async actualizar(id: string, formData: Partial<NegocioFormData>): Promise<Negocio> {
    const { data, error } = await supabase
      .from('negocios')
      .update(formData)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  async subirLogo(negocioId: string, file: File): Promise<string> {
    const ext = file.name.split('.').pop()
    const path = `${negocioId}/logo.${ext}`

    const { error: uploadError } = await supabase.storage
      .from('productos')
      .upload(path, file, { upsert: true })

    if (uploadError) throw uploadError

    const { data } = supabase.storage.from('productos').getPublicUrl(path)
    return data.publicUrl
  },

  async verificarSlugDisponible(slug: string, negocioIdActual?: string): Promise<boolean> {
    let query = supabase
      .from('negocios')
      .select('id')
      .eq('slug', slug)

    if (negocioIdActual) {
      query = query.neq('id', negocioIdActual)
    }

    const { data } = await query
    return !data || data.length === 0
  },
}
