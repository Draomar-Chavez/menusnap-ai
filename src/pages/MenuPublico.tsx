import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { negocioService } from '../services/negocioService'
import { productoService } from '../services/productoService'
import { useCarritoStore } from '../store/carritoStore'
import { haversine } from '../utils/haversine'
import { generarLinkWhatsApp } from '../utils/whatsapp'
import type {
  Negocio, Producto, ValorOpcion, ValorOpcionSeleccionada,
  ItemCarrito, EstadoGeocerca, UbicacionUsuario
} from '../types'
import {
  ShoppingCart, X, Plus, Minus, Trash2, MapPin, AlertTriangle,
  MessageCircle, Package, ChevronLeft, Star, Clock
} from 'lucide-react'

// ─── Skeleton ─────────────────────────────────────────────────────────────────
function ProductoSkeleton() {
  return (
    <div className="card p-4 flex gap-4">
      <div className="flex-1 space-y-2">
        <div className="skeleton h-4 w-3/4" />
        <div className="skeleton h-3 w-full" />
        <div className="skeleton h-3 w-1/2" />
        <div className="skeleton h-5 w-20 mt-3" />
      </div>
      <div className="skeleton w-24 h-24 flex-shrink-0 rounded-xl" />
    </div>
  )
}

// ─── Modal configurador de producto ───────────────────────────────────────────
interface ConfiguradorProps {
  producto: Producto
  colorPrimario: string
  onCerrar: () => void
  onAgregar: (item: ItemCarrito) => void
}

function ConfiguradorProducto({ producto, colorPrimario, onCerrar, onAgregar }: ConfiguradorProps) {
  const [seleccionados, setSeleccionados] = useState<ValorOpcionSeleccionada[]>([])
  const [notas, setNotas] = useState('')
  const [cantidad, setCantidad] = useState(1)

  const calcularTotal = () => {
    const adicionales = seleccionados.reduce((acc, v) => acc + v.precioAdicional, 0)
    return (producto.precio_base + adicionales) * cantidad
  }

  const toggleValor = (opcion: { id: string; nombre: string; tipo: 'single' | 'multiple' }, valor: ValorOpcion) => {
    const yaSeleccionado = seleccionados.find((s) => s.valorId === valor.id)

    if (opcion.tipo === 'single') {
      // Reemplazar cualquier valor de la misma opción
      const sinEstaOpcion = seleccionados.filter((s) => s.opcionId !== opcion.id)
      if (yaSeleccionado) {
        setSeleccionados(sinEstaOpcion)
      } else {
        setSeleccionados([
          ...sinEstaOpcion,
          {
            opcionId: opcion.id,
            opcionNombre: opcion.nombre,
            valorId: valor.id,
            valorNombre: valor.nombre,
            precioAdicional: valor.precio_adicional,
          },
        ])
      }
    } else {
      if (yaSeleccionado) {
        setSeleccionados(seleccionados.filter((s) => s.valorId !== valor.id))
      } else {
        setSeleccionados([
          ...seleccionados,
          {
            opcionId: opcion.id,
            opcionNombre: opcion.nombre,
            valorId: valor.id,
            valorNombre: valor.nombre,
            precioAdicional: valor.precio_adicional,
          },
        ])
      }
    }
  }

  const opcionesRequeриdasCompletas = () => {
    const requeridas = (producto.opciones || []).filter((o) => o.required)
    return requeridas.every((op) => seleccionados.some((s) => s.opcionId === op.id))
  }

  const handleAgregar = () => {
    const item: ItemCarrito = {
      producto,
      cantidad,
      opcionesSeleccionadas: seleccionados,
      notasEspeciales: notas || undefined,
      subtotal: calcularTotal(),
    }
    onAgregar(item)
    onCerrar()
  }

  const fmt = (n: number) => new Intl.NumberFormat('es-CO').format(n)

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onCerrar()}
    >
      <div className="modal-content">
        {/* Imagen del producto */}
        {producto.imagen_url && (
          <div className="relative h-52 bg-zinc-100">
            <img src={producto.imagen_url} alt={producto.nombre} className="w-full h-full object-cover" />
            <button
              onClick={onCerrar}
              className="absolute top-3 right-3 w-8 h-8 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-md"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className="p-6 space-y-5">
          {!producto.imagen_url && (
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">{producto.nombre}</h2>
              <button onClick={onCerrar} className="btn-ghost p-2"><X size={18} /></button>
            </div>
          )}
          {producto.imagen_url && (
            <div>
              <h2 className="font-display text-xl font-bold">{producto.nombre}</h2>
            </div>
          )}

          {producto.descripcion && (
            <p className="text-zinc-500 text-sm leading-relaxed">{producto.descripcion}</p>
          )}

          <p className="font-bold text-lg" style={{ color: colorPrimario }}>
            ${fmt(producto.precio_base)} base
          </p>

          {/* Opciones */}
          {(producto.opciones || []).map((opcion) => (
            <div key={opcion.id} className="space-y-2">
              <div className="flex items-center gap-2">
                <h4 className="font-semibold text-sm text-zinc-800">{opcion.nombre}</h4>
                {opcion.required && (
                  <span className="badge bg-red-100 text-red-600 text-xs">Requerido</span>
                )}
                <span className="badge bg-zinc-100 text-zinc-500 text-xs">
                  {opcion.tipo === 'single' ? 'Elige una' : 'Elige varias'}
                </span>
              </div>
              <div className="space-y-1.5">
                {(opcion.valores || []).map((valor) => {
                  const seleccionado = seleccionados.some((s) => s.valorId === valor.id)
                  return (
                    <label
                      key={valor.id}
                      className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                        seleccionado
                          ? 'border-current bg-opacity-5'
                          : 'border-zinc-200 hover:border-zinc-300'
                      }`}
                      style={seleccionado ? { borderColor: colorPrimario, backgroundColor: colorPrimario + '10' } : {}}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type={opcion.tipo === 'single' ? 'radio' : 'checkbox'}
                          checked={seleccionado}
                          onChange={() => toggleValor(opcion, valor)}
                          className="accent-brand-500"
                          style={{ accentColor: colorPrimario }}
                        />
                        <span className="text-sm font-medium">{valor.nombre}</span>
                      </div>
                      {valor.precio_adicional > 0 && (
                        <span className="text-sm font-semibold text-green-600">
                          +${fmt(valor.precio_adicional)}
                        </span>
                      )}
                    </label>
                  )
                })}
              </div>
            </div>
          ))}

          {/* Notas */}
          <div>
            <label className="label">Notas especiales (opcional)</label>
            <textarea
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Sin picante, con extra salsa, alergias..."
              rows={2}
              className="input-field resize-none text-sm"
            />
          </div>

          {/* Cantidad */}
          <div className="flex items-center justify-between p-3 bg-zinc-50 rounded-xl">
            <span className="text-sm font-medium text-zinc-700">Cantidad</span>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                className="w-8 h-8 rounded-full bg-white border border-zinc-200 flex items-center justify-center hover:border-zinc-300 transition-colors"
              >
                <Minus size={14} />
              </button>
              <span className="font-bold w-5 text-center">{cantidad}</span>
              <button
                onClick={() => setCantidad((c) => c + 1)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-white transition-colors"
                style={{ backgroundColor: colorPrimario }}
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Botón agregar */}
        <div className="p-6 border-t border-zinc-100">
          <button
            onClick={handleAgregar}
            disabled={!opcionesRequeриdasCompletas()}
            className="btn-primary w-full text-base py-4"
            style={{ backgroundColor: colorPrimario }}
          >
            <ShoppingCart size={18} />
            Agregar — ${fmt(calcularTotal())}
          </button>
          {!opcionesRequeриdasCompletas() && (
            <p className="text-xs text-center text-zinc-400 mt-2">
              Selecciona las opciones requeridas para continuar
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Drawer del carrito ───────────────────────────────────────────────────────
interface CarritoDrawerProps {
  colorPrimario: string
  whatsapp: string
  ubicacion?: UbicacionUsuario
  dentroDelRadio: boolean
  permisoDenegado: boolean
  onCerrar: () => void
}

function CarritoDrawer({
  colorPrimario, whatsapp, ubicacion, dentroDelRadio, permisoDenegado, onCerrar
}: CarritoDrawerProps) {
  const { items, eliminarItem, actualizarCantidad, limpiarCarrito, totalGeneral } = useCarritoStore()
  const fmt = (n: number) => new Intl.NumberFormat('es-CO').format(n)

  const handlePedir = () => {
    const link = generarLinkWhatsApp(whatsapp, items, ubicacion)
    window.open(link, '_blank')
    limpiarCarrito()
    onCerrar()
  }

  const checkoutBloqueado = !dentroDelRadio || permisoDenegado

  return (
    <div
      className="modal-overlay items-end sm:items-center"
      onClick={(e) => e.target === e.currentTarget && onCerrar()}
    >
      <div className="modal-content flex flex-col" style={{ maxHeight: '85vh' }}>
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-zinc-100 flex-shrink-0">
          <h3 className="font-display text-lg font-bold flex items-center gap-2">
            <ShoppingCart size={20} style={{ color: colorPrimario }} />
            Mi pedido
          </h3>
          <button onClick={onCerrar} className="btn-ghost p-2"><X size={18} /></button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="text-center py-10">
              <ShoppingCart size={40} className="mx-auto text-zinc-300 mb-3" />
              <p className="text-zinc-400 text-sm">Tu carrito está vacío</p>
            </div>
          ) : (
            items.map((item, index) => (
              <div key={index} className="border border-zinc-100 rounded-xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <p className="font-semibold text-sm leading-snug">{item.producto.nombre}</p>
                    {item.opcionesSeleccionadas.length > 0 && (
                      <p className="text-xs text-zinc-400 mt-0.5">
                        {item.opcionesSeleccionadas.map((o) => o.valorNombre).join(', ')}
                      </p>
                    )}
                    {item.notasEspeciales && (
                      <p className="text-xs text-zinc-400 italic mt-0.5">"{item.notasEspeciales}"</p>
                    )}
                  </div>
                  <button
                    onClick={() => eliminarItem(index)}
                    className="text-zinc-300 hover:text-red-400 transition-colors flex-shrink-0"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => actualizarCantidad(index, item.cantidad - 1)}
                      disabled={item.cantidad <= 1}
                      className="w-7 h-7 rounded-full border border-zinc-200 flex items-center justify-center hover:border-zinc-300 disabled:opacity-40 transition-colors"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="font-bold text-sm w-4 text-center">{item.cantidad}</span>
                    <button
                      onClick={() => actualizarCantidad(index, item.cantidad + 1)}
                      className="w-7 h-7 rounded-full flex items-center justify-center text-white transition-colors"
                      style={{ backgroundColor: colorPrimario }}
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                  <span className="font-bold text-sm" style={{ color: colorPrimario }}>
                    ${fmt(item.subtotal)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-zinc-100 p-5 space-y-4 flex-shrink-0">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-zinc-700">Total</span>
              <span className="font-display text-2xl font-bold" style={{ color: colorPrimario }}>
                ${fmt(totalGeneral())}
              </span>
            </div>

            {checkoutBloqueado && (
              <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-700 text-xs">
                <AlertTriangle size={14} className="flex-shrink-0 mt-0.5" />
                {permisoDenegado
                  ? 'No pudimos verificar tu ubicación. Es posible que no podamos entregarte.'
                  : 'Estás fuera del radio de entrega de este negocio.'}
              </div>
            )}

            <button
              onClick={handlePedir}
              disabled={checkoutBloqueado}
              className="btn-primary w-full py-4 text-base"
              style={!checkoutBloqueado ? { backgroundColor: '#25D366' } : {}}
            >
              <MessageCircle size={20} />
              Pedir por WhatsApp
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Página principal ──────────────────────────────────────────────────────────
export default function MenuPublico() {
  const { slug } = useParams<{ slug: string }>()
  const [negocio, setNegocio] = useState<Negocio | null>(null)
  const [productos, setProductos] = useState<Producto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [geocerca, setGeocerca] = useState<EstadoGeocerca>({
    dentro: true,
    distanciaKm: null,
    permisoDenegado: false,
    cargando: true,
  })
  const [ubicacionUsuario, setUbicacionUsuario] = useState<UbicacionUsuario | undefined>()
  const [productoSeleccionado, setProductoSeleccionado] = useState<Producto | null>(null)
  const [carritoAbierto, setCarritoAbierto] = useState(false)

  const { cantidadTotal } = useCarritoStore()

  const fmt = (n: number) => new Intl.NumberFormat('es-CO').format(n)

  useEffect(() => {
    if (!slug) return
    cargar()
  }, [slug])

  const cargar = async () => {
    setLoading(true)
    setError(null)
    try {
      const neg = await negocioService.obtenerPorSlug(slug!)
      if (!neg) { setError('Negocio no encontrado'); setLoading(false); return }
      setNegocio(neg)
      const prods = await productoService.listarActivos(neg.id)
      setProductos(prods)
      verificarGeocerca(neg)
    } catch (e: any) {
      setError('Error al cargar el menú. Intenta nuevamente.')
    } finally {
      setLoading(false)
    }
  }

  const verificarGeocerca = useCallback((neg: Negocio) => {
    if (!neg.lat || !neg.lng) {
      setGeocerca({ dentro: true, distanciaKm: null, permisoDenegado: false, cargando: false })
      return
    }

    if (!navigator.geolocation) {
      setGeocerca({ dentro: true, distanciaKm: null, permisoDenegado: false, cargando: false })
      return
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const userLat = pos.coords.latitude
        const userLng = pos.coords.longitude
        setUbicacionUsuario({ lat: userLat, lng: userLng })
        const distancia = haversine(userLat, userLng, neg.lat!, neg.lng!)
        setGeocerca({
          dentro: distancia <= neg.radio_entrega_km,
          distanciaKm: Math.round(distancia * 10) / 10,
          permisoDenegado: false,
          cargando: false,
        })
      },
      () => {
        setGeocerca({ dentro: false, distanciaKm: null, permisoDenegado: true, cargando: false })
      },
      { timeout: 8000 }
    )
  }, [])

  const colorPrimario = negocio?.color_hex || '#FF6B35'

  // ── Loading ──
  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50" style={{ '--color-primary': colorPrimario } as React.CSSProperties}>
        <div className="h-48 bg-zinc-200 animate-pulse" />
        <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
          {[1, 2, 3].map((i) => <ProductoSkeleton key={i} />)}
        </div>
      </div>
    )
  }

  // ── Error / Not found ──
  if (error || !negocio) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 p-6">
        <div className="text-center max-w-sm">
          <div className="w-16 h-16 bg-zinc-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Package size={32} className="text-zinc-400" />
          </div>
          <h2 className="font-display text-xl font-bold text-zinc-700 mb-2">
            {error || 'Menú no encontrado'}
          </h2>
          <p className="text-zinc-500 text-sm">Verifica el link o contacta al negocio.</p>
          <button onClick={cargar} className="btn-primary mt-5 mx-auto">
            Reintentar
          </button>
        </div>
      </div>
    )
  }

  const cantidad = cantidadTotal()

  return (
    <div
      className="min-h-screen bg-zinc-50 pb-24"
      style={{ '--color-primary': colorPrimario } as React.CSSProperties}
    >
      {/* Header del negocio */}
      <header
        className="relative text-white"
        style={{ backgroundColor: colorPrimario }}
      >
        <div className="px-4 pt-10 pb-8">
          {negocio.logo_url ? (
            <img
              src={negocio.logo_url}
              alt={negocio.nombre}
              className="w-16 h-16 rounded-2xl object-cover mb-3 border-2 border-white/20 shadow-lg"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center mb-3 text-2xl font-bold shadow-lg">
              {negocio.nombre.charAt(0)}
            </div>
          )}
          <h1 className="font-display text-2xl font-bold">{negocio.nombre}</h1>
          <div className="flex items-center gap-3 mt-2 text-white/70 text-xs">
            <span className="flex items-center gap-1">
              <MapPin size={11} />
              {negocio.radio_entrega_km} km de cobertura
            </span>
            <span className="flex items-center gap-1">
              <Clock size={11} />
              Pedidos por WhatsApp
            </span>
          </div>
        </div>
        {/* Wave */}
        <svg viewBox="0 0 375 20" fill="white" xmlns="http://www.w3.org/2000/svg" className="w-full -mb-px">
          <path d="M0 20 Q187.5 0 375 20 L375 20 L0 20 Z" />
        </svg>
      </header>

      <div className="max-w-lg mx-auto px-4 -mt-2 space-y-3">
        {/* Banner geocerca */}
        {!geocerca.cargando && geocerca.permisoDenegado && (
          <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-2xl text-amber-800 text-sm animate-fade-in">
            <AlertTriangle size={18} className="flex-shrink-0 mt-0.5 text-amber-500" />
            <p>No pudimos verificar tu ubicación. Es posible que no podamos entregarte.</p>
          </div>
        )}

        {!geocerca.cargando && !geocerca.permisoDenegado && !geocerca.dentro && geocerca.distanciaKm !== null && (
          <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-800 text-sm animate-fade-in">
            <AlertTriangle size={18} className="flex-shrink-0 mt-0.5 text-red-500" />
            <div>
              <p className="font-semibold">Estás fuera del radio de entrega</p>
              <p className="text-red-600 mt-0.5">
                Estás a <strong>{geocerca.distanciaKm} km</strong> — zona de cobertura: {negocio.radio_entrega_km} km.
                Puedes ver el menú, pero no podrás hacer pedidos.
              </p>
            </div>
          </div>
        )}

        {/* Lista de productos */}
        <div className="pt-2">
          <h2 className="font-display text-lg font-bold text-zinc-900 mb-4">
            Nuestro menú
          </h2>

          {productos.length === 0 ? (
            <div className="card p-12 text-center">
              <Package size={40} className="mx-auto text-zinc-300 mb-3" />
              <p className="text-zinc-400 font-medium">Aún no hay productos disponibles</p>
              <p className="text-zinc-300 text-sm mt-1">Vuelve pronto 😊</p>
            </div>
          ) : (
            <div className="space-y-3">
              {productos.map((prod) => (
                <button
                  key={prod.id}
                  onClick={() => setProductoSeleccionado(prod)}
                  className="card w-full text-left flex gap-4 p-4 hover:shadow-md transition-all active:scale-[0.98] group"
                >
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-zinc-900 leading-snug group-hover:text-zinc-700">
                      {prod.nombre}
                    </h3>
                    {prod.descripcion && (
                      <p className="text-xs text-zinc-500 mt-1 line-clamp-2 leading-relaxed">
                        {prod.descripcion}
                      </p>
                    )}
                    <div className="flex items-center gap-2 mt-3">
                      <span className="font-bold text-sm" style={{ color: colorPrimario }}>
                        ${fmt(prod.precio_base)}
                      </span>
                      {prod.opciones && prod.opciones.length > 0 && (
                        <span className="text-xs text-zinc-400">· Personalizables</span>
                      )}
                    </div>
                  </div>
                  {prod.imagen_url ? (
                    <div className="w-24 h-24 flex-shrink-0 rounded-xl overflow-hidden bg-zinc-100">
                      <img
                        src={prod.imagen_url}
                        alt={prod.nombre}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  ) : (
                    <div
                      className="w-24 h-24 flex-shrink-0 rounded-xl flex items-center justify-center text-white/80 text-2xl font-bold"
                      style={{ backgroundColor: colorPrimario + '20' }}
                    >
                      <Package size={28} style={{ color: colorPrimario }} className="opacity-40" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Botón carrito flotante */}
      {cantidad > 0 && (
        <div className="fixed bottom-6 left-0 right-0 flex justify-center px-4 z-20">
          <button
            onClick={() => setCarritoAbierto(true)}
            className="flex items-center gap-3 px-6 py-4 rounded-2xl text-white shadow-2xl transition-all active:scale-95 animate-bounce-in"
            style={{ backgroundColor: colorPrimario }}
          >
            <div className="relative">
              <ShoppingCart size={22} />
              <span className="absolute -top-2 -right-2 w-5 h-5 bg-white text-xs font-bold rounded-full flex items-center justify-center" style={{ color: colorPrimario }}>
                {cantidad}
              </span>
            </div>
            <span className="font-semibold">Ver mi pedido</span>
          </button>
        </div>
      )}

      {/* Configurador de producto */}
      {productoSeleccionado && (
        <ConfiguradorProducto
          producto={productoSeleccionado}
          colorPrimario={colorPrimario}
          onCerrar={() => setProductoSeleccionado(null)}
          onAgregar={(item) => {
            useCarritoStore.getState().agregarItem(item)
            setProductoSeleccionado(null)
          }}
        />
      )}

      {/* Carrito drawer */}
      {carritoAbierto && (
        <CarritoDrawer
          colorPrimario={colorPrimario}
          whatsapp={negocio.whatsapp}
          ubicacion={ubicacionUsuario}
          dentroDelRadio={geocerca.dentro}
          permisoDenegado={geocerca.permisoDenegado}
          onCerrar={() => setCarritoAbierto(false)}
        />
      )}
    </div>
  )
}
