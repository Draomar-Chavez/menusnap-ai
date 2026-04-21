import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { negocioService } from '../services/negocioService'
import { generarSlug } from '../utils/slug'
import {
  Zap, ArrowRight, ArrowLeft, Store, Phone, MapPin,
  Navigation, CheckCircle2, Palette
} from 'lucide-react'

interface FormData {
  nombre: string
  slug: string
  whatsapp: string
  color_hex: string
  radio_entrega_km: number
  lat?: number
  lng?: number
}

const COLORES_PRESET = [
  '#FF6B35', '#E63946', '#2A9D8F', '#264653',
  '#F4A261', '#8338EC', '#3A86FF', '#06D6A0',
]

export default function Onboarding() {
  const navigate = useNavigate()
  const [paso, setPaso] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [geoLoading, setGeoLoading] = useState(false)

  const [form, setForm] = useState<FormData>({
    nombre: '',
    slug: '',
    whatsapp: '',
    color_hex: '#FF6B35',
    radio_entrega_km: 5,
  })

  const actualizar = (campo: keyof FormData, valor: any) => {
    setForm((prev) => ({ ...prev, [campo]: valor }))
  }

  const handleNombreChange = (nombre: string) => {
    actualizar('nombre', nombre)
    actualizar('slug', generarSlug(nombre))
  }

  const usarUbicacion = () => {
    if (!navigator.geolocation) {
      setError('Tu navegador no soporta geolocalización.')
      return
    }
    setGeoLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        actualizar('lat', pos.coords.latitude)
        actualizar('lng', pos.coords.longitude)
        setGeoLoading(false)
      },
      () => {
        setError('No pudimos obtener tu ubicación. Verifica los permisos.')
        setGeoLoading(false)
      }
    )
  }

  const handleFinalizar = async () => {
    setError(null)
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('No autenticado')

      const disponible = await negocioService.verificarSlugDisponible(form.slug)
      if (!disponible) {
        setError('Ese slug ya está en uso. Elige otro nombre o modifica el slug.')
        setLoading(false)
        return
      }

      await negocioService.crear(user.id, {
        nombre: form.nombre,
        slug: form.slug,
        whatsapp: form.whatsapp,
        color_hex: form.color_hex,
        radio_entrega_km: form.radio_entrega_km,
        lat: form.lat,
        lng: form.lng,
      })

      navigate('/dashboard', { replace: true })
    } catch (err: any) {
      setError(err.message || 'Error al crear el negocio')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-50 to-zinc-100 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-brand-500 rounded-xl mb-4">
            <Zap className="text-white" size={22} strokeWidth={2.5} />
          </div>
          <h1 className="font-display text-2xl font-bold text-zinc-900">Configura tu negocio</h1>
          <p className="text-zinc-500 text-sm mt-1.5">Solo te tomará 2 minutos</p>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-3 mb-8 px-4">
          {[1, 2].map((p) => (
            <div key={p} className="flex-1 flex items-center gap-3">
              <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold transition-all ${
                p < paso ? 'bg-green-500 text-white' :
                p === paso ? 'bg-brand-500 text-white' :
                'bg-zinc-200 text-zinc-500'
              }`}>
                {p < paso ? <CheckCircle2 size={16} /> : p}
              </div>
              <span className={`text-sm font-medium ${p === paso ? 'text-zinc-900' : 'text-zinc-400'}`}>
                {p === 1 ? 'Información básica' : 'Logística'}
              </span>
              {p < 2 && <div className={`flex-1 h-0.5 rounded ${paso > p ? 'bg-brand-500' : 'bg-zinc-200'}`} />}
            </div>
          ))}
        </div>

        {/* Card */}
        <div className="card p-8">
          {paso === 1 && (
            <div className="space-y-5 animate-fade-in">
              <h2 className="font-display text-lg font-semibold text-zinc-900 flex items-center gap-2">
                <Store size={20} className="text-brand-500" />
                Información básica
              </h2>

              {/* Nombre */}
              <div>
                <label className="label">Nombre del negocio *</label>
                <input
                  type="text"
                  value={form.nombre}
                  onChange={(e) => handleNombreChange(e.target.value)}
                  placeholder="Ej: Burger Bros, Pizza La Nona..."
                  className="input-field"
                />
              </div>

              {/* Slug */}
              <div>
                <label className="label">URL de tu menú</label>
                <div className="flex items-center gap-0">
                  <span className="px-3 py-3 bg-zinc-100 border border-r-0 border-zinc-200 rounded-l-xl text-sm text-zinc-500">
                    /menu/
                  </span>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => actualizar('slug', generarSlug(e.target.value))}
                    placeholder="mi-negocio"
                    className="input-field rounded-l-none"
                  />
                </div>
                {form.slug && (
                  <p className="text-xs text-zinc-400 mt-1">
                    Tu menú estará en: <span className="text-brand-500 font-medium">/menu/{form.slug}</span>
                  </p>
                )}
              </div>

              {/* WhatsApp */}
              <div>
                <label className="label flex items-center gap-1.5">
                  <Phone size={14} /> WhatsApp de pedidos *
                </label>
                <input
                  type="tel"
                  value={form.whatsapp}
                  onChange={(e) => actualizar('whatsapp', e.target.value)}
                  placeholder="+57 300 123 4567"
                  className="input-field"
                />
                <p className="text-xs text-zinc-400 mt-1">Incluye código de país. Ej: +573001234567</p>
              </div>

              {/* Color */}
              <div>
                <label className="label flex items-center gap-1.5">
                  <Palette size={14} /> Color principal de tu marca
                </label>
                <div className="flex items-center gap-3 flex-wrap">
                  {COLORES_PRESET.map((color) => (
                    <button
                      key={color}
                      onClick={() => actualizar('color_hex', color)}
                      className={`w-8 h-8 rounded-full transition-all ${
                        form.color_hex === color
                          ? 'ring-2 ring-offset-2 ring-zinc-400 scale-110'
                          : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                  <input
                    type="color"
                    value={form.color_hex}
                    onChange={(e) => actualizar('color_hex', e.target.value)}
                    className="w-8 h-8 rounded-full border-2 border-zinc-200 cursor-pointer overflow-hidden"
                    title="Color personalizado"
                  />
                </div>
                <div
                  className="mt-3 h-8 rounded-lg transition-colors"
                  style={{ backgroundColor: form.color_hex }}
                />
              </div>

              <button
                onClick={() => setPaso(2)}
                disabled={!form.nombre || !form.slug || !form.whatsapp}
                className="btn-primary w-full"
                style={{ backgroundColor: form.color_hex }}
              >
                Siguiente <ArrowRight size={16} />
              </button>
            </div>
          )}

          {paso === 2 && (
            <div className="space-y-5 animate-fade-in">
              <h2 className="font-display text-lg font-semibold text-zinc-900 flex items-center gap-2">
                <MapPin size={20} className="text-brand-500" />
                Logística de entrega
              </h2>

              {/* Radio de entrega */}
              <div>
                <label className="label">
                  Radio de entrega: <span className="font-bold text-brand-500">{form.radio_entrega_km} km</span>
                </label>
                <input
                  type="range"
                  min={1}
                  max={30}
                  value={form.radio_entrega_km}
                  onChange={(e) => actualizar('radio_entrega_km', Number(e.target.value))}
                  className="w-full accent-brand-500"
                />
                <div className="flex justify-between text-xs text-zinc-400 mt-1">
                  <span>1 km</span>
                  <span>30 km</span>
                </div>
              </div>

              {/* Ubicación */}
              <div>
                <label className="label flex items-center gap-1.5">
                  <Navigation size={14} /> Ubicación de tu negocio
                </label>
                <button
                  onClick={usarUbicacion}
                  disabled={geoLoading}
                  className="btn-secondary w-full"
                >
                  {geoLoading ? (
                    <>
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Obteniendo ubicación...
                    </>
                  ) : (
                    <>
                      <Navigation size={16} />
                      Usar mi ubicación actual
                    </>
                  )}
                </button>

                {form.lat && form.lng && (
                  <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-xl text-sm text-green-700">
                    <CheckCircle2 size={14} className="inline mr-1.5" />
                    Ubicación capturada: <span className="font-mono text-xs">{form.lat.toFixed(5)}, {form.lng.toFixed(5)}</span>
                  </div>
                )}

                {!form.lat && (
                  <p className="text-xs text-zinc-400 mt-2">
                    Opcional, pero necesaria para la geocerca de delivery.
                  </p>
                )}
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
                  {error}
                </div>
              )}

              <div className="flex gap-3">
                <button onClick={() => setPaso(1)} className="btn-ghost flex-1">
                  <ArrowLeft size={16} /> Atrás
                </button>
                <button
                  onClick={handleFinalizar}
                  disabled={loading}
                  className="btn-primary flex-1"
                  style={{ backgroundColor: form.color_hex }}
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Creando...
                    </>
                  ) : (
                    <>¡Crear negocio! 🚀</>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
