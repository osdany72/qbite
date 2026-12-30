import type { ReactNode } from 'react';
import {
  ArticleCallout,
  ArticleH2,
  ArticleH3,
  ArticleLink,
  ArticleList,
  ArticleSteps,
  ArticleTable,
} from '@/components/article-layout';

export type GuideFaq = { q: string; a: string };

export const GUIDE_FAQS: Record<string, GuideFaq[]> = {
  'como-hacer-un-menu-digital': [
    {
      q: '¿Cuánto cuesta hacer un menú digital?',
      a: 'Puede ser gratis si usas una hoja de cálculo o un PDF compartido. Un menú digital con fotos, precios, pedidos por WhatsApp y panel de pedidos cuesta entre $0 y $25 al mes según el plan. Qbite tiene un plan Free para siempre con 1 menú y hasta 10 productos.',
    },
    {
      q: '¿Necesito saber programar para tener un menú digital?',
      a: 'No. Herramientas como Qbite están hechas para que cualquier persona arme su carta en minutos: sube fotos, escribe precios y comparte el link. No hace falta instalar nada ni configurar servidores.',
    },
    {
      q: '¿Un menú digital reemplaza a las cartas impresas?',
      a: 'No las elimina: las complementa. Muchos negocios dejan un QR en las mesas y mantienen una carta impresa de respaldo. El menú digital se actualiza al instante cuando cambian precios o platos, y no se ensucia ni se rompe.',
    },
    {
      q: '¿Cómo comparto mi menú con los clientes?',
      a: 'Por un enlace corto (tu-negocio.qbite.app o tu dominio), por un código QR impreso en la mesa o el envase, por WhatsApp, Instagram o la bio de tus redes. El QR siempre apunta al mismo link, aunque cambies la carta.',
    },
  ],
  'como-recibir-pedidos-por-whatsapp': [
    {
      q: '¿Es legal recibir pedidos por WhatsApp?',
      a: 'Sí. WhatsApp es un canal de comunicación más. Lo importante es tratar los datos del cliente con cuidado, no compartirlos y cumplir las normas de tu país sobre facturación y protección de datos.',
    },
    {
      q: '¿Qué hago si llegan varios pedidos a la vez?',
      a: 'Usa un panel de pedidos o una hoja compartida donde cada pedido tenga número, hora, cliente y estado (pendiente, en cocina, listo, entregado). Así no se mezclan. Qbite genera pedidos numerados automáticamente con todo ese detalle.',
    },
    {
      q: '¿Cómo confirmo que el cliente recibió su pedido?',
      a: 'Envía un mensaje de WhatsApp con el resumen y el total, y pide una confirmación. Si aceptas transferencias, pide la captura del comprobante antes de preparar el pedido.',
    },
    {
      q: '¿Puedo cobrar por WhatsApp?',
      a: 'Puedes pedir el pago por transferencia, efectivo al recibir o un link de pago (PayPal, Stripe, Mercado Pago). Lo importante es dejar claro el método y el total antes de preparar el pedido.',
    },
  ],
  'menu-qr-vs-apps-de-delivery': [
    {
      q: '¿Las apps de delivery son malas para mi negocio?',
      a: 'No necesariamente: traen clientes nuevos y gestionan reparto. El problema es que cobran entre 15 % y 35 % por pedido y se quedan con los datos del cliente. Lo ideal es usar ambas: la app para captar, tu menú propio para fidelizar.',
    },
    {
      q: '¿Con cuántos pedidos vale la pena un menú propio?',
      a: 'Con 30 a 50 pedidos al mes por WhatsApp, una tarifa fija de $10 o $25 suele ser más barata que pagar un porcentaje por pedido. Usa la calculadora de comisiones para ver tu caso exacto.',
    },
    {
      q: '¿Puedo usar QR y apps de delivery a la vez?',
      a: 'Sí, sin conflicto. El QR en las mesas o el envase lleva a tu menú; la app de delivery sigue captando clientes nuevos. Muchos negocios combinan ambas y comparan costes cada mes.',
    },
    {
      q: '¿Qué pasa si la app de delivery cambia sus comisiones?',
      a: 'Tú dependes de su política. Con tu propio menú, el coste es fijo y tú decides precios y promociones. Por eso conviene tener siempre un canal directo con tus clientes.',
    },
  ],
  'como-cobrar-por-transfermovil-y-enzona': [
    {
      q: '¿Transfermóvil y EnZona funcionan fuera de Cuba?',
      a: 'Están pensadas para Cuba. Si vendes a clientes en otros países, combínalas con PayPal, Stripe o Mercado Pago para cobrar en dólares. Qbite te deja activar varios métodos a la vez.',
    },
    {
      q: '¿Es seguro mostrar mi número de cuenta en el menú?',
      a: 'Sí, porque es información pública de cobro (como una cuenta bancaria). Nunca muestres contraseñas ni claves privadas. Qbite solo guarda enlaces y números de cobro, nunca claves de API.',
    },
    {
      q: '¿Cómo sé si un pago llegó?',
      a: 'Pide al cliente la captura del comprobante con número de transacción y verifica en tu app bancaria. Guarda el comprobante junto al pedido para evitar confusiones.',
    },
    {
      q: '¿Puedo ofrecer descuento por pagar en efectivo?',
      a: 'Sí. Muchos negocios dan un pequeño descuento (3 % a 5 %) por pagar en efectivo o transferencia, porque evitan la comisión de la pasarela. En Qbite puedes poner un descuento distinto por cada método de pago.',
    },
  ],
  'fotos-de-comida-con-el-movil': [
    {
      q: '¿Qué móvil necesito para buenas fotos de comida?',
      a: 'Cualquiera con cámara decente y limpieza de lente. Lo que más importa es la luz y el ángulo, no el móvil. Un teléfono de gama media con buena luz natural da mejores fotos que uno caro con luz pobre.',
    },
    {
      q: '¿Conviene usar filtros en las fotos del menú?',
      a: 'Pocos y suaves. Evita filtros que cambien mucho el color del plato: el cliente se decepciona si el plato real no coincide. Ajusta brillo y contraste, no satures.',
    },
    {
      q: '¿Cuántas fotos necesita un menú?',
      a: 'Al menos una por plato principal y una por sección. Si no tienes foto de un plato, usa una imagen genérica de la sección en lugar de dejar el hueco vacío.',
    },
    {
      q: '¿Debo contratar un fotógrafo?',
      a: 'No es necesario al inicio. Con luz natural, un fondo neutro y un trípode barato (o una pared) puedes hacer fotos muy buenas. Contrata un fotógrafo cuando tengas presupuesto y quieras renovar la marca.',
    },
  ],
  'ideas-para-vender-mas-por-whatsapp': [
    {
      q: '¿Cada cuánto debo publicar en estados de WhatsApp?',
      a: 'Entre 2 y 4 veces por semana es un buen ritmo. Más puede cansar; menos se olvida. Mezcla platos del día, promociones y testimonios reales (con permiso del cliente).',
    },
    {
      q: '¿Las respuestas automáticas de WhatsApp Business ayudan?',
      a: 'Sí para el saludo inicial y el horario, pero no sustituyen la atención humana. Configura un mensaje de bienvenida que envíe el link de tu menú y responde rápido a los pedidos.',
    },
    {
      q: '¿Cómo consigo más reseñas sin parecer insistente?',
      a: 'Pide la reseña justo después de una experiencia positiva, con un mensaje breve y un enlace directo. Ofrece un pequeño incentivo (cupón para el próximo pedido) y nunca compres reseñas falsas.',
    },
    {
      q: '¿Vale la pena tener lista de difusión?',
      a: 'Sí si la segmentas (clientes habituales, nuevos, empresa). Envía ofertas con límite de tiempo, no spam diario. Una lista bien cuidada puede generar el 20 % de tus ventas.',
    },
  ],
};

export const GUIDE_RELATED: Record<string, Array<{ href: string; label: string }>> = {
  'como-hacer-un-menu-digital': [
    { href: '/herramientas/generador-qr-menu', label: 'Generador de QR para menú (gratis)' },
    { href: '/menu-qr-restaurante', label: 'Menú QR para restaurantes' },
    { href: '/guias/como-recibir-pedidos-por-whatsapp', label: 'Cómo recibir pedidos por WhatsApp' },
  ],
  'como-recibir-pedidos-por-whatsapp': [
    { href: '/herramientas/calculadora-comisiones-delivery', label: 'Calculadora de comisiones de delivery' },
    { href: '/guias/como-cobrar-por-transfermovil-y-enzona', label: 'Cómo cobrar por Transfermóvil y EnZona' },
    { href: '/guias/ideas-para-vender-mas-por-whatsapp', label: '10 ideas para vender más por WhatsApp' },
  ],
  'menu-qr-vs-apps-de-delivery': [
    { href: '/herramientas/calculadora-comisiones-delivery', label: 'Calculadora de comisiones de delivery' },
    { href: '/guias/como-hacer-un-menu-digital', label: 'Cómo hacer un menú digital' },
    { href: '/pedidos-whatsapp-restaurante', label: 'Pedidos por WhatsApp' },
  ],
  'como-cobrar-por-transfermovil-y-enzona': [
    { href: '/guias/como-recibir-pedidos-por-whatsapp', label: 'Cómo recibir pedidos por WhatsApp' },
    { href: '/menu-digital-restaurantes', label: 'Menú digital para restaurantes' },
    { href: '/guias/ideas-para-vender-mas-por-whatsapp', label: 'Ideas para vender más' },
  ],
  'fotos-de-comida-con-el-movil': [
    { href: '/guias/como-hacer-un-menu-digital', label: 'Cómo hacer un menú digital' },
    { href: '/demos', label: 'Menús de ejemplo' },
    { href: '/guias/ideas-para-vender-mas-por-whatsapp', label: 'Ideas para vender más' },
  ],
  'ideas-para-vender-mas-por-whatsapp': [
    { href: '/guias/como-recibir-pedidos-por-whatsapp', label: 'Recibir pedidos por WhatsApp' },
    { href: '/guias/fotos-de-comida-con-el-movil', label: 'Fotos de comida con el móvil' },
    { href: '/herramientas/generador-qr-menu', label: 'Generador de QR' },
  ],
};

export const GUIDE_HERO: Record<string, string> = {
  'como-hacer-un-menu-digital': '/demo/hero.jpg',
  'como-recibir-pedidos-por-whatsapp': '/demo/coffee.jpg',
  'menu-qr-vs-apps-de-delivery': '/demo/burgers.jpg',
  'como-cobrar-por-transfermovil-y-enzona': '/demo/cocktails.jpg',
  'fotos-de-comida-con-el-movil': '/demo/pasta.jpg',
  'ideas-para-vender-mas-por-whatsapp': '/demo/desserts.jpg',
};

export function GuideBody({ slug }: { slug: string }): ReactNode {
  switch (slug) {
    case 'como-hacer-un-menu-digital':
      return (
        <>
          <p>
            Un menú digital no es solo una carta en PDF: es tu carta viva en internet, con fotos, precios,
            opciones y un botón para pedir por WhatsApp. En este artículo te explico cómo hacer uno desde cero,
            qué debe tener y cuánto te puede costar, con ejemplos reales.
          </p>

          <ArticleH2>Qué es un menú digital (y qué no es)</ArticleH2>
          <p>
            Un menú digital es una página web con tu carta. El cliente la abre desde su móvil, toca los platos,
            arma su pedido y te lo envía por WhatsApp con el total ya calculado. Tú recibes un mensaje ordenado
            con productos, cantidades, opciones, extras y dirección de entrega.
          </p>
          <p>
            No es un PDF compartido por WhatsApp ni una foto de la carta. Esas opciones se ven mal en el móvil,
            no se pueden actualizar fácilmente y obligan al cliente a escribir todo a mano.
          </p>
          <ArticleCallout title="Regla práctica">
            Si el cliente tiene que escribir su pedido a mano, estás perdiendo ventas. Un menú digital deja
            pedir con dos toques.
          </ArticleCallout>

          <ArticleH2>Los 5 elementos que no pueden faltar</ArticleH2>
          <ArticleList
            items={[
              <>
                <strong className="font-extrabold text-ink">Nombre y logo del negocio.</strong> El cliente debe
                saber dónde está pidiendo desde el primer segundo.
              </>,
              <>
                <strong className="font-extrabold text-ink">Fotos de los platos.</strong> Una buena foto vende
                más que una descripción larga. Usa luz natural y fondo neutro (ver{' '}
                <ArticleLink href="/guias/fotos-de-comida-con-el-movil">fotos de comida con el móvil</ArticleLink>).
              </>,
              <>
                <strong className="font-extrabold text-ink">Precios claros.</strong> Con moneda, sin sorpresas y
                actualizados. Si cambias un precio, actualiza al instante.
              </>,
              <>
                <strong className="font-extrabold text-ink">Opciones y extras.</strong> Tamaño, proteína,
                acompañamiento, salsas. Que el cliente elija sin tener que escribirte.
              </>,
              <>
                <strong className="font-extrabold text-ink">Botón de pedido por WhatsApp.</strong> Con el resumen
                y el total ya calculado, para que el cliente solo toque &quot;Enviar&quot;.
              </>,
            ]}
          />

          <ArticleH2>Cómo hacerlo paso a paso</ArticleH2>
          <ArticleSteps
            steps={[
              {
                title: 'Elige tu herramienta',
                text: 'Puedes empezar con una hoja de cálculo o un PDF, pero se te quedará corto. Una herramienta pensada para menús (como Qbite) te da fotos, opciones, QR y panel de pedidos desde el día uno.',
              },
              {
                title: 'Crea tu cuenta y tu menú',
                text: 'Regístrate, pon nombre, logo y colores de tu negocio. Crea secciones (entrantes, principales, bebidas, postres) y añade tus platos.',
              },
              {
                title: 'Sube fotos y precios',
                text: 'Añade una foto y el precio a cada plato. Si un plato tiene opciones (tamaño, proteína), configúralas como variantes o extras.',
              },
              {
                title: 'Configura cómo cobras',
                text: 'Activa los métodos de pago que uses: efectivo, Transfermóvil, EnZona, PayPal, links de Stripe o Mercado Pago, o métodos personalizados (Bizum, Zelle, CashApp).',
              },
              {
                title: 'Comparte tu link y tu QR',
                text: 'Copia el enlace de tu menú y genera un código QR con el generador gratuito. Pon el QR en mesas, envases, redes y tu bio.',
              },
              {
                title: 'Prueba como cliente',
                text: 'Abre el menú desde tu móvil, arma un pedido y envíalo por WhatsApp. Revisa que todo llegue ordenado y con el total correcto.',
              },
            ]}
          />

          <ArticleH2>Cuánto cuesta un menú digital</ArticleH2>
          <ArticleTable
            headers={['Opción', 'Coste', 'Ventajas', 'Limitaciones']}
            rows={[
              [
                'Hoja de cálculo / PDF',
                'Gratis',
                'Rápido de armar',
                'Sin fotos bonitas, sin pedidos, difícil de actualizar',
              ],
              [
                'Plan Free de Qbite',
                '$0 / mes',
                '1 menú, 10 productos, link y QR, pedidos por WhatsApp',
                'Marca de agua, límite de productos',
              ],
              [
                'Plan Normal',
                'Desde $10 / mes',
                '60 productos, panel de pedidos, cupones, QR en PNG',
                '1 menú, sin analíticas avanzadas',
              ],
              [
                'Plan Premium',
                'Desde $25 / mes',
                '3 menús, 200 productos, analíticas, equipo, marca propia',
                '—',
              ],
            ]}
          />
          <p>
            La mayoría de los negocios pequeños empiezan con el plan Free y pasan a Normal cuando superan los 10
            productos o quieren quitar la marca de agua. Premium tiene sentido cuando tienes varios negocios o
            quieres analíticas y equipo.
          </p>

          <ArticleH2>Errores comunes al crear tu menú</ArticleH2>
          <ArticleList
            items={[
              'Subir fotos oscuras o con filtros exagerados: el plato real no coincide y el cliente se decepciona.',
              'Poner todos los platos en una sola sección: cuesta encontrar lo que se busca.',
              'No actualizar precios: un precio desactualizado genera desconfianza.',
              'Olvidar el horario y la dirección: el cliente no sabe cuándo ni dónde pedir.',
              'No probar el pedido desde el móvil antes de compartirlo.',
            ]}
          />

          <ArticleH2>Siguiente paso</ArticleH2>
          <p>
            Si ya tienes tu carta en papel, la mitad del trabajo está hecho. Pasa tus platos a un menú digital,
            genera tu QR y ponlo donde tus clientes lo vean. En una tarde puedes tener tu menú funcionando. Si
            quieres ver cómo queda antes de registrarte, abre los{' '}
            <ArticleLink href="/demos">menús de ejemplo</ArticleLink>.
          </p>
        </>
      );

    case 'como-recibir-pedidos-por-whatsapp':
      return (
        <>
          <p>
            WhatsApp es el canal de ventas más usado en muchos países, pero recibir pedidos por chat puede
            desordenarse rápido. En esta guía te explico cómo organizar tus pedidos, qué datos pedir y cómo
            usar un menú digital para que el cliente te envíe un pedido completo en un solo mensaje.
          </p>

          <ArticleH2>El problema del &quot;pedido por chat&quot;</ArticleH2>
          <p>
            El escenario típico: el cliente escribe &quot;quiero dos pizzas y una coca&quot;. Tú le preguntas qué
            tamaño, qué sabor, a qué dirección, a qué hora, cómo paga... y entre mensajes se pierde tiempo y
            se cometen errores. El pedido puede tardar 10 minutos en armarse.
          </p>
          <p>
            Un menú digital resuelve esto: el cliente elige todo en la carta, el sistema calcula el total y te
            envía un mensaje con todo listo. Tú solo confirmas y preparas.
          </p>

          <ArticleH2>Qué debe tener un buen pedido</ArticleH2>
          <ArticleList
            items={[
              'Nombre del cliente y teléfono (si es la primera vez).',
              'Lista de productos con cantidades y opciones elegidas.',
              'Extras o notas (sin cebolla, picante aparte, etc.).',
              'Tipo de entrega: recoger en local o envío con dirección.',
              'Hora deseada de entrega o recogida.',
              'Método de pago y total a pagar.',
              'Código de confirmación si es transferencia.',
            ]}
          />

          <ArticleH2>Cómo organizar los pedidos en tu negocio</ArticleH2>
          <ArticleSteps
            steps={[
              {
                title: 'Asigna un número a cada pedido',
                text: 'Lleva un contador simple (001, 002, 003). Ponlo en el mensaje de confirmación y en la cocina. Así el cliente y tú hablan del mismo pedido.',
              },
              {
                title: 'Define estados claros',
                text: 'Pendiente → En cocina → Listo → Entregado. Anota la hora en que pasó a cada estado para medir tus tiempos.',
              },
              {
                title: 'Usa un panel o una hoja compartida',
                text: 'Un panel de pedidos (como el de Qbite) evita que los pedidos se pierdan entre chats. Si no tienes uno, usa una hoja de cálculo compartida con tu equipo.',
              },
              {
                title: 'Confirma siempre',
                text: 'Responde al cliente con el resumen y el total, y pide confirmación antes de preparar. Esto evita malentendidos y pedidos fantasma.',
              },
            ]}
          />

          <ArticleH2>Plantilla de mensaje de confirmación</ArticleH2>
          <ArticleCallout title="Ejemplo que puedes copiar">
            Hola María 👋 Tu pedido #042 está confirmado: 2 pizzas medianas (pepperoni, 4 quesos), 1 Coca-Cola.
            Total: $18.50. Entrega a domicilio: Calle 5 #123. Pago: transferencia. Tiempo estimado: 35 min.
            ¿Todo correcto?
          </ArticleCallout>

          <ArticleH2>Errores que cuestan ventas</ArticleH2>
          <ArticleList
            items={[
              'Tardar más de 5 minutos en responder: el cliente se va con otro negocio.',
              'No pedir la dirección completa: el repartidor se pierde.',
              'No confirmar el total antes de preparar: discusiones al entregar.',
              'Mezclar pedidos de varios clientes en un mismo chat.',
              'No guardar el comprobante de transferencia junto al pedido.',
            ]}
          />

          <ArticleH2>Automatiza lo repetitivo</ArticleH2>
          <p>
            Las respuestas automáticas de WhatsApp Business ayudan con el saludo y el horario, pero el pedido en
            sí debe ser claro. Un menú digital con pedidos por WhatsApp te ahorra las preguntas repetitivas y te
            deja centrarte en cocinar y entregar bien.
          </p>
          <p>
            Si quieres ver un menú funcionando, abre los{' '}
            <ArticleLink href="/demos">menús de ejemplo</ArticleLink> y arma un pedido de prueba.
          </p>
        </>
      );

    case 'menu-qr-vs-apps-de-delivery':
      return (
        <>
          <p>
            Las apps de delivery (Uber Eats, Rappi, Glovo, PedidosYa) traen clientes nuevos pero cobran entre
            15 % y 35 % por pedido. Un menú digital propio con QR no cobra comisión por venta. En esta guía
            comparamos ambas opciones y te ayudamos a decidir cuándo usar cada una.
          </p>

          <ArticleH2>Comparativa rápida</ArticleH2>
          <ArticleTable
            headers={['Aspecto', 'App de delivery', 'Menú digital propio (QR)']}
            rows={[
              ['Comisión por pedido', '15 % a 35 %', '0 % (tarifa fija mensual)'],
              ['Datos del cliente', 'Se quedan en la app', 'Son tuyos'],
              ['Precio fijo mensual', 'No', 'Sí ($0 a $25)'],
              ['Reparto', 'Incluido', 'Tú lo gestionas o tercerizas'],
              ['Clientes nuevos', 'Sí, la app los trae', 'Depende de tu promoción'],
              ['Control de marca', 'Limitado', 'Total'],
              ['Actualización de carta', 'Lenta, requiere aprobación', 'Al instante'],
              ['Fidelización', 'Difícil (el cliente es de la app)', 'Directa (WhatsApp)'],
            ]}
          />

          <ArticleH2>Cuándo conviene cada una</ArticleH2>
          <ArticleH3>App de delivery</ArticleH3>
          <ArticleList
            items={[
              'Estás empezando y necesitas visibilidad rápida.',
              'No tienes equipo de reparto y quieres delegarlo.',
              'Tu zona tiene mucha competencia y la app te posiciona.',
            ]}
          />
          <ArticleH3>Menú digital propio</ArticleH3>
          <ArticleList
            items={[
              'Ya tienes clientes habituales que te piden directo.',
              'Quieres evitar comisiones por venta.',
              'Quieres construir una base de clientes propia (WhatsApp).',
              'Vendes en zonas o países donde las apps no operan bien.',
            ]}
          />

          <ArticleH2>La estrategia que mejor funciona</ArticleH2>
          <p>
            La mayoría de los negocios maduros usan ambas: la app para captar clientes nuevos y el menú propio
            para fidelizar y cobrar sin comisiones. El secreto está en convertir a los clientes de la app en
            clientes directos: incluye un QR con descuento en el envase o la bolsa para que el próximo pedido
            lo hagan por WhatsApp.
          </p>
          <ArticleCallout title="Truco de conversión">
            Pon un QR en cada bolsa de delivery con el texto &quot;Pide directo y ahorra 10 %&quot;. Muchos clientes
            repiten por el canal directo.
          </ArticleCallout>

          <ArticleH2>Calcula tu caso</ArticleH2>
          <p>
            Usa la{' '}
            <ArticleLink href="/herramientas/calculadora-comisiones-delivery">
              calculadora de comisiones de delivery
            </ArticleLink>{' '}
            para ver cuánto te cuestan las comisiones al mes y cuánto ahorrarías con una tarifa fija.
          </p>
        </>
      );

    case 'como-cobrar-por-transfermovil-y-enzona':
      return (
        <>
          <p>
            En Cuba, Transfermóvil y EnZona son los métodos de pago más usados para ventas por WhatsApp. En esta
            guía te explico cómo mostrarlos en tu menú digital, cómo confirmar los pagos y cómo combinarlos con
            otros métodos para vender también fuera del país.
          </p>

          <ArticleH2>Qué es cada método</ArticleH2>
          <ArticleList
            items={[
              <>
                <strong className="font-extrabold text-ink">Transfermóvil:</strong> app del banco para transferir
                entre cuentas. El cliente envía el dinero y te comparte la captura.
              </>,
              <>
                <strong className="font-extrabold text-ink">EnZona:</strong> billetera digital del gobierno cubano.
                Permite pagar con QR y transferir entre usuarios.
              </>,
              <>
                <strong className="font-extrabold text-ink">Efectivo:</strong> pago al recibir o al recoger. Sigue
                siendo el método más usado en muchos negocios.
              </>,
              <>
                <strong className="font-extrabold text-ink">PayPal / Stripe / Mercado Pago:</strong> para clientes
                en el extranjero o con tarjeta. Se cobran con un enlace de pago.
              </>,
            ]}
          />

          <ArticleH2>Cómo mostrarlos en tu menú</ArticleH2>
          <ArticleSteps
            steps={[
              {
                title: 'Activa los métodos que uses',
                text: 'En tu panel de Qbite, activa Transfermóvil, EnZona, efectivo y los que necesites. Para los manuales, escribe las instrucciones que verá el cliente (tu número, tu usuario, tu cuenta).',
              },
              {
                title: 'Añade un descuento por método',
                text: 'Muchos negocios dan 3 % a 5 % de descuento por pagar en efectivo o transferencia, porque evitan la comisión de la pasarela. En Qbite puedes poner un descuento distinto por cada método.',
              },
              {
                title: 'Deja claro el total',
                text: 'El menú calcula el total con el descuento del método aplicado. El cliente ve cuánto paga antes de enviar el pedido.',
              },
              {
                title: 'Pide el comprobante',
                text: 'En las instrucciones, pide al cliente que envíe la captura del pago por WhatsApp junto al pedido.',
              },
            ]}
          />

          <ArticleH2>Cómo confirmar un pago</ArticleH2>
          <ArticleList
            items={[
              'Pide siempre la captura con número de transacción y fecha.',
              'Verifica en tu app bancaria o billetera antes de preparar el pedido.',
              'Guarda la captura junto al número de pedido.',
              'Si el monto no coincide, pide la diferencia antes de enviar.',
              'Para pagos grandes o a clientes nuevos, espera la confirmación antes de preparar.',
            ]}
          />

          <ArticleH2>Combina métodos para vender fuera de Cuba</ArticleH2>
          <p>
            Si tienes clientes en el extranjero (familia que pide para alguien en la isla, turistas, etc.),
            activa PayPal o un link de pago de Stripe/Mercado Pago. Así el cliente paga en dólares y tú recibes
            en tu cuenta. Qbite te deja tener varios métodos activos a la vez: el cliente elige el que le
            conviene.
          </p>
          <ArticleCallout title="Seguridad">
            Nunca compartas contraseñas ni claves privadas. Un menú digital solo necesita tu número de cuenta,
            tu usuario de EnZona o tu enlace de PayPal/Stripe. Qbite no guarda claves de API de las pasarelas.
          </ArticleCallout>
        </>
      );

    case 'fotos-de-comida-con-el-movil':
      return (
        <>
          <p>
            Las fotos de tu carta son tu mejor vendedor. No necesitas una cámara profesional ni un fotógrafo:
            con el móvil que ya tienes y un poco de técnica puedes hacer fotos que vendan. Aquí tienes los
            consejos que más impacto tienen.
          </p>

          <ArticleH2>Luz: el factor número uno</ArticleH2>
          <ArticleList
            items={[
              'Usa luz natural siempre que puedas: cerca de una ventana, sin sol directo.',
              'Evita la luz del techo (amarillenta y crea sombras duras).',
              'Si no hay luz natural, usa una lámpara con bombilla blanca y un difusor (un papel blanco).',
              'Nunca uses el flash del móvil: aplasta los colores y crea brillos feos.',
            ]}
          />

          <ArticleH2>Ángulo y composición</ArticleH2>
          <ArticleList
            items={[
              'Platos planos (pizzas, ensaladas): ángulo cenital (desde arriba).',
              'Platos con altura (hamburguesas, postres en vaso): 45 grados, como si estuvieras sentado.',
              'Bebidas y copas: lateral o 3/4, para ver el color y la espuma.',
              'Deja espacio alrededor del plato: no llenes todo el cuadro.',
              'Usa el mismo estilo para toda la carta: consistencia vende más que variedad.',
            ]}
          />

          <ArticleH2>Fondo y vajilla</ArticleH2>
          <p>
            Un fondo neutro (madera clara, mármol, tela lisa) hace que el plato destaque. Evita fondos
            recargados o con texto. Usa la misma vajilla o mantel para toda la carta para que se vea como un
            conjunto profesional.
          </p>

          <ArticleH2>Edición: menos es más</ArticleH2>
          <ArticleList
            items={[
              'Ajusta brillo y contraste ligeramente.',
              'Corrige la temperatura si la foto quedó amarilla o azulada.',
              'Recorta para centrar el plato y eliminar distracciones.',
              'No satures: el plato real debe coincidir con la foto.',
              'Mantén el mismo tamaño y formato para todas las fotos (cuadrado o 4:3).',
            ]}
          />

          <ArticleH2>Errores comunes</ArticleH2>
          <ArticleList
            items={[
              'Fotos oscuras o movidas: usa trípode o apoya el móvil.',
              'Platos sucios o mal emplatados: limpia bordes antes de fotografiar.',
              'Fondo desordenado: quita servilletas, cubiertos y botellas.',
              'Mezclar estilos: una foto cenital junto a una lateral rompe la coherencia.',
              'No actualizar las fotos cuando cambia el plato: decepciona al cliente.',
            ]}
          />

          <ArticleH2>Un flujo rápido para cada plato</ArticleH2>
          <ArticleSteps
            steps={[
              { title: 'Prepara el plato', text: 'Emplata con cuidado, limpia los bordes y añade un toque de frescura (hierba, limón, salsa).' },
              { title: 'Coloca y encuadra', text: 'Pon el plato sobre el fondo, encuadra y deja aire alrededor.' },
              { title: 'Fotografía', text: 'Toma 3 o 4 fotos con pequeñas variaciones de ángulo.' },
              { title: 'Edita y sube', text: 'Elige la mejor, ajusta brillo y contraste, y súbela a tu menú.' },
            ]}
          />

          <p>
            Si quieres ver cómo queda una carta con buenas fotos, abre los{' '}
            <ArticleLink href="/demos">menús de ejemplo</ArticleLink>.
          </p>
        </>
      );

    case 'ideas-para-vender-mas-por-whatsapp':
      return (
        <>
          <p>
            WhatsApp no es solo un canal de soporte: es tu mejor canal de ventas si lo usas bien. Aquí tienes 10
            ideas concretas para aumentar el ticket promedio, conseguir pedidos repetidos y fidelizar clientes.
          </p>

          <ArticleH2>Las 10 ideas</ArticleH2>
          <ArticleSteps
            steps={[
              {
                title: '1. Combo del día',
                text: 'Ofrece un combo con precio especial cada día (entrada + principal + bebida). Anúncialo en estados de WhatsApp con foto y link al menú.',
              },
              {
                title: '2. Cupones de primera compra',
                text: 'Da un cupón del 10 % al cliente nuevo que pide por primera vez. En Qbite puedes crear cupones con límite de usos y fecha de vencimiento.',
              },
              {
                title: '3. Programa de fidelidad simple',
                text: 'Cada 5 pedidos, un postre gratis. Llévalo en una hoja o en el panel de clientes. Lo importante es que el cliente lo sepa.',
              },
              {
                title: '4. Propinas sugeridas',
                text: 'Añade un botón de propina en el checkout con opciones de 5 %, 10 %, 15 % y 20 %. Muchos clientes dejan propina si se lo pones fácil.',
              },
              {
                title: '5. Horario de pedidos anticipados',
                text: 'Permite pedir para mañana o para dentro de 2 horas. Aumenta el ticket porque el cliente no tiene prisa y pide más.',
              },
              {
                title: '6. Respuestas rápidas',
                text: 'Configura respuestas rápidas en WhatsApp Business para las preguntas frecuentes: horario, dirección, menú, métodos de pago.',
              },
              {
                title: '7. Estados con platos del día',
                text: 'Publica 2 a 4 veces por semana en estados: plato del día, combo, promoción. Usa fotos buenas y el link de tu menú.',
              },
              {
                title: '8. Pedidos para grupos o empresas',
                text: 'Ofrece menús para oficinas o eventos con descuento por volumen. Un solo pedido grande puede equivaler a 10 pedidos normales.',
              },
              {
                title: '9. Seguimiento post-venta',
                text: 'Después de entregar, pregunta si todo estuvo bien y pide una reseña. Un cliente satisfecho que te recomienda vale más que cualquier anuncio.',
              },
              {
                title: '10. Recordatorios de vencimiento de plan',
                text: 'Si vendes suscripciones o planes, recuerda al cliente antes de que venza. Un mensaje a tiempo evita que se vaya.',
              },
            ]}
          />

          <ArticleH2>Cómo medir si funciona</ArticleH2>
          <ArticleList
            items={[
              'Ticket promedio por pedido (total / número de pedidos).',
              'Pedidos repetidos por cliente al mes.',
              'Tasa de respuesta a tus estados (vistas y clics).',
              'Ingresos por canal (WhatsApp vs. delivery vs. local).',
            ]}
          />

          <ArticleCallout title="Empieza pequeño">
            No intentes las 10 ideas a la vez. Elige 2 o 3, mide durante un mes y luego añade más. La consistencia gana a la intensidad.
          </ArticleCallout>
        </>
      );

    default:
      return null;
  }
}
