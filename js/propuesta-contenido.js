export const WA = '50237645139';
export const FECHA = '11 de diciembre de 2026';
export const VALIDA = '31 de diciembre de 2026';

export const CUADERNO = [
  ['Lo que se vendió', 'Cada venta queda en la caja y suma sola, por sucursal.', 'Vender'],
  ['Las mesas apuntadas a mano', 'Mesas, mostrador y para llevar en una sola pantalla, con lo que va a la cocina.', 'Vender'],
  ['Cuánta carne se compró', 'Compras del día con «Lo de siempre»: la lista diaria en un toque.', 'Compras y gastos'],
  ['Cuánta carne salió', 'Libras crudas, libras cocidas y lo que cuesta de verdad cada libra.', 'Carne e inventario'],
  ['Las propinas en un sobre', 'Propina por cobro y reparto al cierre, por partes iguales o por puesto.', 'Personal y propinas'],
  ['Las cuentas del final del día', 'Vendido menos gastado, efectivo contado contra esperado y si cuadra la carne.', 'Cierre del día'],
];

export const HOJA = {
  cuaderno: [['Ventas', '4,860'], ['Gastos', '1,960'], ['Propinas', '¿?'], ['Quedó', '2,830']],
  sistema: [['Ventas', 'Q 4,860.00'], ['Compras y gastos', 'Q 1,960.00'], ['Propinas', 'Q 186.00'], ['Quedó', 'Q 2,900.00']],
};

export const DIA = [
  ['06:00', 'Compra de carne', 'compra', 85, 'Con «Lo de siempre» la lista del día se carga en un toque. Solo se corrige lo que cambió.'],
  ['07:00', 'La carne al fuego', 'carne', 55, 'Entra cruda y sale cocida. El sistema saca el rendimiento y cuánto cuesta de verdad cada libra.'],
  ['12:00', 'Las mesas se llenan', 'mesas', 27, 'Mesa, mostrador o para llevar en la misma pantalla. El pedido llega solo a la cocina.'],
  ['15:30', 'Pedido por WhatsApp', 'llevar', 150, 'El cliente arma su pedido en la página y lo manda. Cuando está listo, le llega el aviso.'],
  ['21:00', 'El cierre', 'cierre', 300, 'Lo vendido menos lo gastado. Se cuenta el efectivo y se ve si cuadra la carne, no solo el dinero.'],
  ['21:10', 'El dueño lo ve', 'dueno', 250, 'Sin estar en ninguna sucursal: las tres juntas o una por una, y lo que pide su atención.'],
];

export const INCLUYE = [
  ['Vender', 'La caja de cada sucursal.', ['Mesas, mostrador y para llevar en una pantalla', 'Venta por libra, por orden o «deme Q 50»', 'Ticket y comanda en impresora térmica', 'Menú QR en las mesas: llamar al mesero y pedir la cuenta', 'Llevar y domicilio con aviso por WhatsApp', 'Anular o descontar solo con PIN y motivo']],
  ['La carne y la cocina', 'Lo que más cuesta, a la vista.', ['Compras del día con «Lo de siempre»', 'Carne cruda y cocida, rendimiento y costo por libra', 'Pedidos de cocina con «Listo»', 'Inventario con aviso de lo que se acaba', 'Costo y ganancia por plato']],
  ['El personal', 'Cada quien con su PIN.', ['Cada puesto ve solo lo suyo', 'Asistencia de entrada y salida', 'Nómina diaria, semanal, quincenal o mensual', 'Adelantos, préstamos, IGSS, bono 14 y aguinaldo', 'Propinas repartidas al cierre']],
  ['El dueño', 'Las tres sucursales en su celular.', ['Resumen de hoy, 7 y 14 días', 'Control: faltantes, anulados, descuentos y quién no cerró', 'Envíos entre sucursales que confirma la que recibe', 'Menú y precios iguales en todas', 'Eventos con anticipo y calendario', 'Página pública con menú, sucursales y pedidos']],
];

export const RECUPERA = {
  ventasDia: 3000,
  lineas: [
    ['faltantes', 'Faltantes de caja', (v) => v * 0.005, 'Suponemos que 1 % del efectivo no cuadra. Con el cuadre del cierre y el Control del dueño, se corta a la mitad.'],
    ['carne', 'Carne que no cuadra', (v) => v * 0.35 * 0.05 * 0.5, 'La carne es cerca de 35 % de lo que se vende y 5 % se va en porciones grandes o sin anotar. Medir libras cocidas contra vendidas lo baja a la mitad.'],
    ['whatsapp', 'Pedidos por WhatsApp', (v, n) => 32 * 30 * n, 'Un pedido más al día por sucursal desde la página, de Q 80.00, con una ganancia de 40 %.'],
  ],
};

export const PRECIO = { ini: 7500, mes: 1050, iniMas: 2500, mesMas: 500 };
export const precioDe = (n) => ({ ini: PRECIO.ini + (n - 1) * PRECIO.iniMas, mes: PRECIO.mes + (n - 1) * PRECIO.mesMas });

export const INCLUIDO = ['Todo lo que vio en la demo, con su menú y sus precios', 'Una sucursal más cuando quieran, sin empezar de nuevo', 'Su página con menú, sucursales y pedidos por WhatsApp', 'Nube, respaldos diarios y actualizaciones', 'Capacitación por puesto en cada sucursal', 'Soporte por WhatsApp con Antonio'];

export const EQUIPO = [
  ['Tablet de 10 pulgadas', 'Para la caja o la cocina. También sirve el celular que ya tienen.', 1600],
  ['Impresora térmica de 80 mm', 'Ticket del cliente y comanda de la cocina.', 950],
  ['Cajón de dinero', 'Se abre solo al cobrar en efectivo.', 650],
];

export const PASOS = [
  ['Conocer las sucursales', 'Una visita a cada una: cómo se vende, cómo se compra la carne y cómo se cierra hoy.'],
  ['Su menú y sus precios', 'Productos, recetas, personal y la lista de «Lo de siempre» de cada sucursal.'],
  ['Armado y pruebas', 'Con sus datos, en modo práctica, sin tocar todavía el cuaderno.'],
  ['Instalación y capacitación', 'En cada sucursal y por puesto: caja, mesero, cocina y dueño.'],
  ['Un mes de ajustes sin costo', 'Después, soporte en la mensualidad.'],
];

export const FAQ = [
  ['¿Podemos empezar con una sola sucursal?', 'Sí. Se arranca con una y las demás se suman cuando quieran, con el precio de sucursal adicional.'],
  ['¿Tenemos que comprar aparatos?', 'No. Funciona en el celular, la tablet o la computadora que ya tienen. La impresora y el cajón son opcionales.'],
  ['¿Y la factura electrónica?', 'Se puede sumar más adelante. Mientras tanto, el sistema imprime el ticket.'],
  ['¿Los empleados ven las ganancias?', 'No. Cada quien entra con su PIN y ve solo lo de su puesto. Lo demás lo da el dueño, persona por persona.'],
  ['¿Los datos son de nosotros?', 'Sí. Ventas, compras, personal y clientes son suyos. Si un día se van, se los entregamos completos.'],
  ['¿Hay contrato de años?', 'No. Es mes a mes.'],
];

export const CONFIANZA = ['Un mes de ajustes sin costo', 'Mes a mes, sin contrato de años', 'Sus datos son suyos', 'Soporte por WhatsApp, de aquí'];
