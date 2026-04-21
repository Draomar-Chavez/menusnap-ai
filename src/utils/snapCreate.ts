import type { SnapResult } from '../types'

const CATEGORIAS: Record<string, SnapResult> = {
  pizza: {
    nombre: 'Pizza Artesanal Mediterránea',
    descripcion: 'Pizza de masa artesanal con salsa de tomate san marzano, mozzarella fresca, aceitunas, pimientos asados y albahaca fresca.',
    precio_base: 22000,
    categoria: 'pizza',
  },
  burger: {
    nombre: 'Smash Burger Clásica',
    descripcion: 'Doble carne de res 100% angus aplastada a la plancha, cheddar fundido, lechuga crespa, tomate, pepinillos y salsa especial de la casa.',
    precio_base: 18500,
    categoria: 'burger',
  },
  hamburguesa: {
    nombre: 'Hamburguesa Premium',
    descripcion: 'Carne de res jugosa con lechuga, tomate, cebolla caramelizada, queso suizo y salsa BBQ artesanal en pan brioche tostado.',
    precio_base: 17000,
    categoria: 'burger',
  },
  sushi: {
    nombre: 'Roll Especial de la Casa',
    descripcion: 'Roll de salmón y aguacate cubierto con mango, salsa spicy mayo y aceite de trufa. 8 piezas por orden.',
    precio_base: 28000,
    categoria: 'sushi',
  },
  taco: {
    nombre: 'Tacos de Pastor Auténticos',
    descripcion: 'Tres tacos con carne de cerdo al pastor marinada, piña, cebolla, cilantro fresco y salsa verde casera en tortilla de maíz.',
    precio_base: 16000,
    categoria: 'tacos',
  },
  pollo: {
    nombre: 'Pollo Crunchy Especial',
    descripcion: 'Filete de pechuga marinado en buttermilk, empanizado crujiente, con salsa honey mustard y ensalada coleslaw casera.',
    precio_base: 19000,
    categoria: 'pollo',
  },
  chicken: {
    nombre: 'Chicken Wings BBQ',
    descripcion: '10 alitas de pollo bañadas en salsa BBQ ahumada casera, acompañadas de aderezo ranch y apio fresco.',
    precio_base: 21000,
    categoria: 'pollo',
  },
  pasta: {
    nombre: 'Pasta Carbonara Clásica',
    descripcion: 'Fettuccine al dente con salsa carbonara cremosa, panceta italiana, yema de huevo, parmesano y pimienta negra recién molida.',
    precio_base: 20000,
    categoria: 'pasta',
  },
  ensalada: {
    nombre: 'Ensalada Power Bowl',
    descripcion: 'Mix de lechugas frescas, quinoa, aguacate, cherry, semillas de girasol, queso feta y aderezo de limón con miel.',
    precio_base: 17500,
    categoria: 'ensalada',
  },
  salad: {
    nombre: 'Caesar Salad Premium',
    descripcion: 'Lechuga romana, crutones artesanales, parmesano en láminas, anchoas y aderezo caesar clásico. Con opción de pollo a la plancha.',
    precio_base: 16000,
    categoria: 'ensalada',
  },
  arepa: {
    nombre: 'Arepa Rellena Especial',
    descripcion: 'Arepa de chócolo rellena de pollo desmechado, hogao casero, queso costeño derretido y aguacate. Acompañada de suero costero.',
    precio_base: 14000,
    categoria: 'colombiana',
  },
  bandeja: {
    nombre: 'Bandeja Paisa Completa',
    descripcion: 'Fríjoles rojos, arroz blanco, chicharrón, carne molida, chorizo, huevo frito, tajadas de plátano maduro, aguacate y arepa.',
    precio_base: 32000,
    categoria: 'colombiana',
  },
  hotdog: {
    nombre: 'Hot Dog Estilo NYC',
    descripcion: 'Salchicha de res en pan brioche suave, mostaza Dijon, ketchup artesanal, pepinillos encurtidos y cebolla caramelizada.',
    precio_base: 13500,
    categoria: 'hotdog',
  },
  wrap: {
    nombre: 'Wrap Mediterráneo',
    descripcion: 'Tortilla de harina con pollo grillado, hummus, vegetales asados, feta, aceitunas kalamata y salsa tzatziki casera.',
    precio_base: 16500,
    categoria: 'wrap',
  },
  sandwich: {
    nombre: 'Sándwich Club Premium',
    descripcion: 'Pan artesanal tostado, pechuga grillada, bacon crocante, huevo, lechuga, tomate, aguacate y mayonesa de ajo.',
    precio_base: 18000,
    categoria: 'sandwich',
  },
  bebida: {
    nombre: 'Limonada de Coco Tropical',
    descripcion: 'Limonada natural con leche de coco, menta fresca y hielo granizado. Refrescante y cremosa.',
    precio_base: 8000,
    categoria: 'bebida',
  },
  postre: {
    nombre: 'Brownie de Chocolate Belga',
    descripcion: 'Brownie húmedo de chocolate belga 70%, servido tibio con helado de vainilla artesanal y coulis de frutos rojos.',
    precio_base: 12000,
    categoria: 'postre',
  },
}

/**
 * Mock determinístico de IA que genera datos de producto
 * basado en el nombre del archivo de imagen.
 */
export function snapCreate(filename: string): SnapResult {
  const nombreLower = filename.toLowerCase().replace(/\.[^/.]+$/, '') // quitar extensión

  // Buscar coincidencia por palabra clave en el nombre del archivo
  for (const [clave, resultado] of Object.entries(CATEGORIAS)) {
    if (nombreLower.includes(clave)) {
      return resultado
    }
  }

  // Fallback genérico
  return {
    nombre: 'Producto Especial de la Casa',
    descripcion: 'Delicioso plato preparado con ingredientes frescos y seleccionados. Pregunta a nuestro equipo por los ingredientes del día.',
    precio_base: 18000,
    categoria: 'general',
  }
}
