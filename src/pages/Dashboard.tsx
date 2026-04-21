import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { negocioService } from '../services/negocioService'
import { productoService } from '../services/productoService'
import { snapCreate } from '../utils/snapCreate'
import { generarSlug } from '../utils/slug'
import type { Negocio, Producto, OpcionProducto, ValorOpcion, ProductoFormData } from '../types'
import {
  Zap, Package, Settings, ExternalLink, Plus, Edit2, Trash2,
  Copy, Check, LogOut, ChevronDown, ChevronUp, X, Upload,
  Camera, Navigation, Sliders, ToggleRight, Save, AlertCircle,
  Eye, EyeOff, Tag, MoreVertical
} from 'lucide-react'

type Vista = 'productos' | 'configuracion'

const COLORES_PRESET = ['#FF6B35', '#E63946', '#2A9D8F', '#264653', '#F4A261', '#8338EC', '#3A86FF', '#06D6A0']

function Spinner({ size = 'sm' }: { size?: 'sm' | 'md' }) {
  const s = size === 'sm' ? 'h-4 w-4' : 'h-6 w-6'
  return (
    <svg className={`animate-spin ${s}`} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )
}

// ── Modal de producto ──────────────────────────────────────────────────────────
interface ProductoModalProps {
  negocioId: string
  producto?: Producto | null
  onClose: () => void
  onGuardado: () => void
}

function ProductoModal({ negocioId, producto, onClose, onGuardado }: ProductoModalProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [form, setForm] = useState<ProductoFormData>({
    nombre: producto?.nombre || '',
    descripcion: producto?.descripcion || '',
    precio_base: producto?.precio_base || 0,
    imagen_url: producto?.imagen_url || '',
    activo: producto?.activo ?? true,
  })
  const [loading, setLoading] = useState(false)
  const [snapLoading, setSnapLoading] = useState(false)
  const [uploadLoading, setUploadLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Opciones del producto
  const [opciones, setOpciones] = useState<OpcionProducto[]>(producto?.opciones || [])
  const [nuevaOpcion, setNuevaOpcion] = useState({ nombre: '', tipo: 'single' as 'single' | 'multiple', required: false })
  const [nuevoValor, setNuevoValor] = useState<Record<string, { nombre: string; precio_adicional: number }>>({})
  const [opcionExpandida, setOpcionExpandida] = useState<string | null>(null)

  const actualizar = (campo: keyof ProductoFormData, val: any) =>
    setForm((p) => ({ ...p, [campo]: val }))

  const handleSnapCreate = () => {
    setSnapLoading(true)
    setTimeout(() => {
      fileRef.current?.click()
      setSnapLoading(false)
    }, 300)
  }

  const handleFileSnap = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const resultado = snapCreate(file.name)
    setForm({
      nombre: resultado.nombre,
      descripcion: resultado.descripcion,
      precio_base: resultado.precio_base,
      imagen_url: form.imagen_url,
      activo: true,
    })
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !negocioId) return
    setUploadLoading(true)
    try {
      const tempId = producto?.id || `temp-${Date.now()}`
      const url = await productoService.subirImagen(negocioId, tempId, file)
      actualizar('imagen_url', url)
    } catch (err: any) {
      setError('Error al subir imagen: ' + err.message)
    } finally {
      setUploadLoading(false)
    }
  }

  const handleGuardar = async () => {
    if (!form.nombre || form.precio_base <= 0) {
      setError('El nombre y precio son obligatorios.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      if (producto) {
        await productoService.actualizar(producto.id, form)
      } else {
        await productoService.crear(negocioId, form)
      }
      onGuardado()
      onClose()
    } catch (err: any) {
      setError(err.message || 'Error al guardar')
    } finally {
      setLoading(false)
    }
  }

  const agregarOpcion = async () => {
    if (!nuevaOpcion.nombre || !producto) return
    try {
      const op = await productoService.crearOpcion(producto.id, nuevaOpcion)
      setOpciones((p) => [...p, { ...op, valores: [] }])
      setNuevaOpcion({ nombre: '', tipo: 'single', required: false })
    } catch (err: any) {
      setError(err.message)
    }
  }

  const eliminarOpcion = async (opcionId: string) => {
    try {
      await productoService.eliminarOpcion(opcionId)
      setOpciones((p) => p.filter((o) => o.id !== opcionId))
    } catch (err: any) {
      setError(err.message)
    }
  }

  const agregarValor = async (opcionId: string) => {
    const val = nuevoValor[opcionId]
    if (!val?.nombre) return
    try {
      const v = await productoService.crearValor(opcionId, val)
      setOpciones((p) =>
        p.map((o) =>
          o.id === opcionId ? { ...o, valores: [...(o.valores || []), v] } : o
        )
      )
      setNuevoValor((p) => ({ ...p, [opcionId]: { nombre: '', precio_adicional: 0 } }))
    } catch (err: any) {
      setError(err.message)
    }
  }

  const eliminarValor = async (opcionId: string, valorId: string) => {
    try {
      await productoService.eliminarValor(valorId)
      setOpciones((p) =>
        p.map((o) =>
          o.id === opcionId
            ? { ...o, valores: (o.valores || []).filter((v: ValorOpcion) => v.id !== valorId) }
            : o
        )
      )
    } catch (err: any) {
      setError(err.message)
    }
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-content">
        {/* Header modal */}
        <div className="flex items-center justify-between p-6 border-b border-zinc-100">
          <h3 className="font-display text-lg font-semibold">
            {producto ? 'Editar producto' : 'Nuevo producto'}
          </h3>
          <button onClick={onClose} className="btn-ghost p-2">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Snap & Create */}
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileSnap} />
          <button
            onClick={handleSnapCreate}
            disabled={snapLoading}
            className="w-full py-3 px-4 bg-gradient-to-r from-brand-500 to-brand-600 text-white rounded-xl font-semibold flex items-center justify-center gap-2 hover:from-brand-600 hover:to-brand-700 transition-all active:scale-95"
          >
            <Camera size={18} />
            {snapLoading ? 'Abriendo...' : '⚡ Snap & Create — Sube foto del plato'}
          </button>

          {/* Imagen actual */}
          {form.imagen_url && (
            <img
              src={form.imagen_url}
              alt="Producto"
              className="w-full h-40 object-cover rounded-xl border border-zinc-100"
            />
          )}

          {/* Upload imagen */}
          <label className="flex items-center justify-center gap-2 py-2.5 border-2 border-dashed border-zinc-200 rounded-xl text-sm text-zinc-500 cursor-pointer hover:border-brand-300 hover:text-brand-500 transition-colors">
            {uploadLoading ? <Spinner /> : <Upload size={16} />}
            {uploadLoading ? 'Subiendo...' : 'Subir imagen del producto'}
            <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploadLoading} />
          </label>

          {/* Nombre */}
          <div>
            <label className="label">Nombre *</label>
            <input type="text" value={form.nombre} onChange={(e) => actualizar('nombre', e.target.value)}
              placeholder="Ej: Smash Burger Clásica" className="input-field" />
          </div>

          {/* Descripción */}
          <div>
            <label className="label">Descripción</label>
            <textarea value={form.descripcion} onChange={(e) => actualizar('descripcion', e.target.value)}
              placeholder="Ingredientes, preparación especial..." rows={3}
              className="input-field resize-none" />
          </div>

          {/* Precio */}
          <div>
            <label className="label">Precio base (COP) *</label>
            <input type="number" value={form.precio_base} min={0} step={500}
              onChange={(e) => actualizar('precio_base', Number(e.target.value))}
              className="input-field" />
          </div>

          {/* Activo */}
          <div className="flex items-center justify-between p-3.5 bg-zinc-50 rounded-xl">
            <span className="text-sm font-medium text-zinc-700">Producto activo</span>
            <button
              onClick={() => actualizar('activo', !form.activo)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.activo ? 'bg-brand-500' : 'bg-zinc-300'
                }`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${form.activo ? 'translate-x-6' : 'translate-x-1'
                }`} />
            </button>
          </div>

          {/* Opciones — solo si el producto ya existe */}
          {producto && (
            <div className="border border-zinc-100 rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-zinc-50 border-b border-zinc-100">
                <h4 className="font-semibold text-sm text-zinc-700 flex items-center gap-1.5">
                  <Sliders size={14} /> Grupos de opciones
                </h4>
              </div>
              <div className="p-4 space-y-3">
                {opciones.map((op) => (
                  <div key={op.id} className="border border-zinc-200 rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2.5 bg-white">
                      <div>
                        <span className="font-medium text-sm">{op.nombre}</span>
                        <span className={`ml-2 badge text-xs ${op.tipo === 'single' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                          }`}>
                          {op.tipo === 'single' ? 'Una opción' : 'Varias opciones'}
                        </span>
                        {op.required && <span className="ml-1 badge bg-red-100 text-red-600">Requerido</span>}
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => setOpcionExpandida(opcionExpandida === op.id ? null : op.id)} className="btn-ghost p-1.5">
                          {opcionExpandida === op.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>
                        <button onClick={() => eliminarOpcion(op.id)} className="btn-ghost p-1.5 text-red-400 hover:text-red-600">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    {opcionExpandida === op.id && (
                      <div className="px-3 py-3 border-t border-zinc-100 bg-zinc-50 space-y-2">
                        {(op.valores || []).map((v: ValorOpcion) => (
                          <div key={v.id} className="flex items-center justify-between text-sm">
                            <span>{v.nombre}</span>
                            <div className="flex items-center gap-2">
                              {v.precio_adicional > 0 && (
                                <span className="text-green-600 font-medium">+${new Intl.NumberFormat('es-CO').format(v.precio_adicional)}</span>
                              )}
                              <button onClick={() => eliminarValor(op.id, v.id)} className="text-red-400 hover:text-red-600">
                                <X size={12} />
                              </button>
                            </div>
                          </div>
                        ))}
                        <div className="flex gap-2 mt-2">
                          <input
                            type="text"
                            placeholder="Nombre del valor"
                            value={nuevoValor[op.id]?.nombre || ''}
                            onChange={(e) => setNuevoValor((p) => ({ ...p, [op.id]: { ...(p[op.id] || { precio_adicional: 0 }), nombre: e.target.value } }))}
                            className="input-field flex-1 text-xs py-2"
                          />
                          <input
                            type="number"
                            placeholder="+precio"
                            value={nuevoValor[op.id]?.precio_adicional || 0}
                            onChange={(e) => setNuevoValor((p) => ({ ...p, [op.id]: { ...(p[op.id] || { nombre: '' }), precio_adicional: Number(e.target.value) } }))}
                            className="input-field w-24 text-xs py-2"
                          />
                          <button onClick={() => agregarValor(op.id)} className="btn-primary px-3 py-2 text-xs">
                            <Plus size={14} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}

                {/* Nueva opción */}
                <div className="flex gap-2 flex-wrap">
                  <input type="text" placeholder="Nombre del grupo" value={nuevaOpcion.nombre}
                    onChange={(e) => setNuevaOpcion((p) => ({ ...p, nombre: e.target.value }))}
                    className="input-field flex-1 min-w-0 text-sm py-2" />
                  <select value={nuevaOpcion.tipo}
                    onChange={(e) => setNuevaOpcion((p) => ({ ...p, tipo: e.target.value as 'single' | 'multiple' }))}
                    className="input-field w-36 text-sm py-2">
                    <option value="single">Una opción</option>
                    <option value="multiple">Varias</option>
                  </select>
                  <label className="flex items-center gap-1.5 text-sm text-zinc-600 cursor-pointer">
                    <input type="checkbox" checked={nuevaOpcion.required}
                      onChange={(e) => setNuevaOpcion((p) => ({ ...p, required: e.target.checked }))}
                      className="accent-brand-500" />
                    Requerido
                  </label>
                  <button onClick={agregarOpcion} disabled={!nuevaOpcion.nombre} className="btn-primary px-4 py-2 text-sm">
                    <Plus size={14} /> Agregar grupo
                  </button>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
              <AlertCircle size={14} />
              {error}
            </div>
          )}
        </div>

        {/* Footer modal */}
        <div className="flex gap-3 p-6 border-t border-zinc-100">
          <button onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
          <button onClick={handleGuardar} disabled={loading} className="btn-primary flex-1">
            {loading ? <Spinner /> : <Save size={16} />}
            {loading ? 'Guardando...' : 'Guardar producto'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Dashboard principal ────────────────────────────────────────────────────────
export default function Dashboard() {
  const [negocio, setNegocio] = useState<Negocio | null>(null)
  const [productos, setProductos] = useState<Producto[]>([])
  const [vista, setVista] = useState<Vista>('productos')
  const [loadingNeg, setLoadingNeg] = useState(true)
  const [loadingProd, setLoadingProd] = useState(false)
  const [modalProducto, setModalProducto] = useState<{ open: boolean; producto?: Producto }>({ open: false })
  const [copiado, setCopiado] = useState(false)
  const [configForm, setConfigForm] = useState<Partial<Negocio>>({})
  const [savingConfig, setSavingConfig] = useState(false)
  const [geoLoading, setGeoLoading] = useState(false)
  const [configError, setConfigError] = useState<string | null>(null)
  const [configOk, setConfigOk] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const menuUrl = negocio ? `${window.location.origin}/menu/${negocio.slug}` : ''

  useEffect(() => {
    cargarNegocio()
  }, [])

  useEffect(() => {
    if (negocio) cargarProductos()
  }, [negocio])

  const cargarNegocio = async () => {
    setLoadingNeg(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const neg = await negocioService.obtenerPorUserId(user.id)
      setNegocio(neg)
      if (neg) setConfigForm(neg)
    } finally {
      setLoadingNeg(false)
    }
  }

  const cargarProductos = async () => {
    if (!negocio) return
    setLoadingProd(true)
    try {
      const prods = await productoService.listarPorNegocio(negocio.id)
      setProductos(prods)
    } finally {
      setLoadingProd(false)
    }
  }

  const eliminarProducto = async (id: string) => {
    if (!confirm('¿Eliminar este producto?')) return
    try {
      await productoService.eliminar(id)
      setProductos((p) => p.filter((prod) => prod.id !== id))
    } catch (e: any) {
      alert('Error al eliminar: ' + e.message)
    }
  }

  const copiarUrl = async () => {
    await navigator.clipboard.writeText(menuUrl)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2000)
  }

  const usarUbicacion = () => {
    setGeoLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setConfigForm((p) => ({ ...p, lat: pos.coords.latitude, lng: pos.coords.longitude }))
        setGeoLoading(false)
      },
      () => { setConfigError('No se pudo obtener la ubicación.'); setGeoLoading(false) }
    )
  }

  const guardarConfig = async () => {
    if (!negocio) return
    setSavingConfig(true)
    setConfigError(null)
    setConfigOk(false)
    try {
      const updated = await negocioService.actualizar(negocio.id, {
        nombre: configForm.nombre,
        whatsapp: configForm.whatsapp,
        color_hex: configForm.color_hex,
        radio_entrega_km: configForm.radio_entrega_km,
        lat: configForm.lat,
        lng: configForm.lng,
      })
      setNegocio(updated)
      setConfigOk(true)
      setTimeout(() => setConfigOk(false), 3000)
    } catch (err: any) {
      setConfigError(err.message || 'Error al guardar')
    } finally {
      setSavingConfig(false)
    }
  }

  const cerrarSesion = async () => {
    await supabase.auth.signOut()
    window.location.href = '/auth'
  }

  if (loadingNeg) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size="md" />
      </div>
    )
  }

  const colorPrimario = negocio?.color_hex || '#FF6B35'

  return (
    <div className="min-h-screen bg-zinc-50 flex">
      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-30 w-64 bg-zinc-900 text-white flex flex-col transition-transform duration-300
        lg:relative lg:translate-x-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Logo */}
        <div className="p-6 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: colorPrimario }}>
              <Zap size={18} className="text-white" strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="font-display font-bold text-sm">MenuSnap AI</h1>
              {negocio && <p className="text-xs text-zinc-400 truncate">{negocio.nombre}</p>}
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1">
          <button
            onClick={() => { setVista('productos'); setSidebarOpen(false) }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${vista === 'productos' ? 'text-white' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
              }`}
            style={vista === 'productos' ? { backgroundColor: colorPrimario } : {}}
          >
            <Package size={16} /> Productos
          </button>
          <button
            onClick={() => { setVista('configuracion'); setSidebarOpen(false) }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${vista === 'configuracion' ? 'text-white' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
              }`}
            style={vista === 'configuracion' ? { backgroundColor: colorPrimario } : {}}
          >
            <Settings size={16} /> Configuración
          </button>
          {negocio && (
            <Link
              to={`/menu/${negocio.slug}`}
              target="_blank"
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              <ExternalLink size={16} /> Ver menú público
            </Link>
          )}
        </nav>

        {/* Footer sidebar */}
        <div className="p-4 border-t border-zinc-800">
          <button onClick={cerrarSesion} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors">
            <LogOut size={16} /> Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Overlay sidebar móvil */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-20 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main */}
      <main className="flex-1 min-w-0">
        {/* Topbar */}
        <header className="bg-white border-b border-zinc-100 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden btn-ghost p-2">
              <MoreVertical size={20} />
            </button>
            <h2 className="font-display font-semibold text-zinc-900">
              {vista === 'productos' ? 'Mis Productos' : 'Configuración'}
            </h2>
          </div>
          {negocio && (
            <div className="hidden sm:flex items-center gap-2 text-sm text-zinc-500">
              <span className="truncate max-w-xs">{menuUrl}</span>
              <button onClick={copiarUrl} className="btn-ghost p-1.5" title="Copiar URL">
                {copiado ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
              </button>
            </div>
          )}
        </header>

        <div className="p-6">
          {/* ── VISTA PRODUCTOS ── */}
          {vista === 'productos' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-zinc-500">{productos.length} producto(s)</p>
                <button
                  onClick={() => setModalProducto({ open: true })}
                  className="btn-primary"
                  style={{ backgroundColor: colorPrimario }}
                >
                  <Plus size={16} /> Nuevo producto
                </button>
              </div>

              {loadingProd ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="card p-4 space-y-3">
                      <div className="skeleton h-32 w-full" />
                      <div className="skeleton h-4 w-3/4" />
                      <div className="skeleton h-4 w-1/2" />
                    </div>
                  ))}
                </div>
              ) : productos.length === 0 ? (
                <div className="card p-12 text-center">
                  <Package size={48} className="mx-auto text-zinc-300 mb-4" />
                  <h3 className="font-display font-semibold text-zinc-500 mb-2">Aún no tienes productos</h3>
                  <p className="text-zinc-400 text-sm mb-5">Agrega tu primer plato para empezar a vender</p>
                  <button
                    onClick={() => setModalProducto({ open: true })}
                    className="btn-primary mx-auto"
                    style={{ backgroundColor: colorPrimario }}
                  >
                    <Plus size={16} /> Agregar primer producto
                  </button>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {productos.map((prod) => (
                    <div key={prod.id} className="card overflow-hidden group">
                      <div className="relative h-36 bg-zinc-100">
                        {prod.imagen_url ? (
                          <img src={prod.imagen_url} alt={prod.nombre} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Package size={32} className="text-zinc-300" />
                          </div>
                        )}
                        <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => setModalProducto({ open: true, producto: prod })}
                            className="w-7 h-7 bg-white rounded-lg flex items-center justify-center shadow-sm hover:bg-zinc-50">
                            <Edit2 size={13} />
                          </button>
                          <button onClick={() => eliminarProducto(prod.id)}
                            className="w-7 h-7 bg-white rounded-lg flex items-center justify-center shadow-sm hover:bg-red-50 hover:text-red-500">
                            <Trash2 size={13} />
                          </button>
                        </div>
                        {!prod.activo && (
                          <div className="absolute top-2 left-2">
                            <span className="badge bg-zinc-700 text-zinc-200 text-xs">Inactivo</span>
                          </div>
                        )}
                      </div>
                      <div className="p-4">
                        <h3 className="font-semibold text-sm text-zinc-900 leading-snug">{prod.nombre}</h3>
                        {prod.descripcion && (
                          <p className="text-xs text-zinc-500 mt-1 line-clamp-2">{prod.descripcion}</p>
                        )}
                        <div className="flex items-center justify-between mt-3">
                          <span className="font-bold text-sm" style={{ color: colorPrimario }}>
                            ${new Intl.NumberFormat('es-CO').format(prod.precio_base)}
                          </span>
                          {prod.opciones && prod.opciones.length > 0 && (
                            <span className="badge bg-zinc-100 text-zinc-600 text-xs">
                              <Tag size={10} className="mr-1" />
                              {prod.opciones.length} opciones
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── VISTA CONFIGURACIÓN ── */}
          {vista === 'configuracion' && (
            <div className="max-w-xl space-y-6">
              <div className="card p-6 space-y-5">
                <h3 className="font-display font-semibold text-zinc-900">Información del negocio</h3>

                <div>
                  <label className="label">Nombre del negocio</label>
                  <input type="text" value={configForm.nombre || ''}
                    onChange={(e) => setConfigForm((p) => ({ ...p, nombre: e.target.value }))}
                    className="input-field" />
                </div>

                <div>
                  <label className="label">WhatsApp de pedidos</label>
                  <input type="tel" value={configForm.whatsapp || ''}
                    onChange={(e) => setConfigForm((p) => ({ ...p, whatsapp: e.target.value }))}
                    placeholder="+57 300 123 4567" className="input-field" />
                </div>

                <div>
                  <label className="label">Color de marca</label>
                  <div className="flex items-center gap-3 flex-wrap">
                    {COLORES_PRESET.map((color) => (
                      <button key={color} onClick={() => setConfigForm((p) => ({ ...p, color_hex: color }))}
                        className={`w-8 h-8 rounded-full transition-all ${configForm.color_hex === color ? 'ring-2 ring-offset-2 ring-zinc-400 scale-110' : 'hover:scale-105'}`}
                        style={{ backgroundColor: color }} />
                    ))}
                    <input type="color" value={configForm.color_hex || '#FF6B35'}
                      onChange={(e) => setConfigForm((p) => ({ ...p, color_hex: e.target.value }))}
                      className="w-8 h-8 rounded-full border-2 border-zinc-200 cursor-pointer overflow-hidden" />
                  </div>
                </div>

                <div>
                  <label className="label">
                    Radio de entrega: <span className="font-bold" style={{ color: colorPrimario }}>{configForm.radio_entrega_km} km</span>
                  </label>
                  <input type="range" min={1} max={30} value={configForm.radio_entrega_km || 5}
                    onChange={(e) => setConfigForm((p) => ({ ...p, radio_entrega_km: Number(e.target.value) }))}
                    className="w-full accent-brand-500" />
                  <div className="flex justify-between text-xs text-zinc-400 mt-1">
                    <span>1 km</span><span>30 km</span>
                  </div>
                </div>

                <div>
                  <label className="label">Ubicación del negocio</label>
                  <button onClick={usarUbicacion} disabled={geoLoading} className="btn-secondary w-full">
                    {geoLoading ? <Spinner /> : <Navigation size={16} />}
                    {geoLoading ? 'Obteniendo...' : 'Actualizar ubicación'}
                  </button>
                  {configForm.lat && configForm.lng && (
                    <p className="text-xs text-green-600 mt-2">
                      📍 {configForm.lat.toFixed(5)}, {configForm.lng.toFixed(5)}
                    </p>
                  )}
                </div>

                {configError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
                    {configError}
                  </div>
                )}
                {configOk && (
                  <div className="p-3 bg-green-50 border border-green-200 rounded-xl text-green-600 text-sm">
                    ✅ Cambios guardados correctamente
                  </div>
                )}

                <button onClick={guardarConfig} disabled={savingConfig} className="btn-primary w-full" style={{ backgroundColor: colorPrimario }}>
                  {savingConfig ? <Spinner /> : <Save size={16} />}
                  {savingConfig ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>

              {/* Link al menú */}
              <div className="card p-6">
                <h3 className="font-display font-semibold text-zinc-900 mb-3">Tu menú público</h3>
                <div className="flex items-center gap-2 p-3 bg-zinc-50 rounded-xl border border-zinc-200">
                  <span className="text-sm text-zinc-600 flex-1 truncate">{menuUrl}</span>
                  <button onClick={copiarUrl} className="btn-ghost p-2 flex-shrink-0">
                    {copiado ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                  </button>
                  {negocio && (
                    <Link to={`/menu/${negocio.slug}`} target="_blank" className="btn-ghost p-2 flex-shrink-0">
                      <ExternalLink size={14} />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Modal producto */}
      {modalProducto.open && negocio && (
        <ProductoModal
          negocioId={negocio.id}
          producto={modalProducto.producto}
          onClose={() => setModalProducto({ open: false })}
          onGuardado={cargarProductos}
        />
      )}
    </div>
  )
}
