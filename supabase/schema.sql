-- ============================================================
-- MenuSnap AI — Schema SQL Completo
-- ============================================================

-- TABLAS

CREATE TABLE negocios (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  nombre TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  color_hex TEXT DEFAULT '#FF6B35',
  logo_url TEXT,
  whatsapp TEXT NOT NULL,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  radio_entrega_km DOUBLE PRECISION DEFAULT 5,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE productos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  negocio_id UUID REFERENCES negocios(id) ON DELETE CASCADE NOT NULL,
  nombre TEXT NOT NULL,
  descripcion TEXT,
  precio_base NUMERIC(10,2) NOT NULL,
  imagen_url TEXT,
  activo BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE opciones_producto (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  producto_id UUID REFERENCES productos(id) ON DELETE CASCADE NOT NULL,
  nombre TEXT NOT NULL,
  tipo TEXT CHECK (tipo IN ('single', 'multiple')) NOT NULL,
  required BOOLEAN DEFAULT false
);

CREATE TABLE valores_opcion (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  opcion_id UUID REFERENCES opciones_producto(id) ON DELETE CASCADE NOT NULL,
  nombre TEXT NOT NULL,
  precio_adicional NUMERIC(10,2) DEFAULT 0
);

-- ÍNDICES

CREATE INDEX idx_productos_negocio_id ON productos(negocio_id);
CREATE INDEX idx_opciones_producto_id ON opciones_producto(producto_id);
CREATE INDEX idx_valores_opcion_id ON valores_opcion(opcion_id);
CREATE INDEX idx_negocios_slug ON negocios(slug);
CREATE INDEX idx_negocios_user_id ON negocios(user_id);

-- ROW LEVEL SECURITY

ALTER TABLE negocios ENABLE ROW LEVEL SECURITY;
ALTER TABLE productos ENABLE ROW LEVEL SECURITY;
ALTER TABLE opciones_producto ENABLE ROW LEVEL SECURITY;
ALTER TABLE valores_opcion ENABLE ROW LEVEL SECURITY;

-- negocios: el dueño solo ve y edita sus propios negocios
CREATE POLICY "negocios_owner" ON negocios
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- negocios: lectura pública por slug (para el menú del cliente)
CREATE POLICY "negocios_public_read" ON negocios
  FOR SELECT USING (true);

-- productos: lectura pública (para el menú)
CREATE POLICY "productos_public_read" ON productos
  FOR SELECT USING (true);

-- productos: escritura solo del dueño del negocio
CREATE POLICY "productos_owner_write" ON productos
  USING (
    EXISTS (
      SELECT 1 FROM negocios
      WHERE negocios.id = productos.negocio_id
      AND negocios.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM negocios
      WHERE negocios.id = productos.negocio_id
      AND negocios.user_id = auth.uid()
    )
  );

-- opciones_producto: lectura pública
CREATE POLICY "opciones_public_read" ON opciones_producto
  FOR SELECT USING (true);

-- opciones_producto: escritura solo del dueño
CREATE POLICY "opciones_owner_write" ON opciones_producto
  USING (
    EXISTS (
      SELECT 1 FROM productos
      JOIN negocios ON negocios.id = productos.negocio_id
      WHERE productos.id = opciones_producto.producto_id
      AND negocios.user_id = auth.uid()
    )
  );

-- valores_opcion: lectura pública
CREATE POLICY "valores_public_read" ON valores_opcion
  FOR SELECT USING (true);

-- valores_opcion: escritura solo del dueño
CREATE POLICY "valores_owner_write" ON valores_opcion
  USING (
    EXISTS (
      SELECT 1 FROM opciones_producto
      JOIN productos ON productos.id = opciones_producto.producto_id
      JOIN negocios ON negocios.id = productos.negocio_id
      WHERE opciones_producto.id = valores_opcion.opcion_id
      AND negocios.user_id = auth.uid()
    )
  );

-- Storage bucket para imágenes de productos
INSERT INTO storage.buckets (id, name, public) VALUES ('productos', 'productos', true);

CREATE POLICY "productos_storage_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'productos');

CREATE POLICY "productos_storage_owner_write" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'productos' AND auth.role() = 'authenticated');

CREATE POLICY "productos_storage_owner_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'productos' AND auth.role() = 'authenticated');
