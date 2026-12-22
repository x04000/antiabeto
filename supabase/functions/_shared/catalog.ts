/**
 * AntiAbeto gift catalog. Single source of truth shared by the frontend (Vite)
 * and the Edge Functions (Deno). Pure data: no runtime APIs, no imports.
 *
 * To add a gift: append an entry to GIFTS with a unique `id`, a category from
 * CATEGORIES, at least two suggestions and an `art` spec. Suggestions may use
 * {nombre}, which is replaced by the recipient's name.
 *
 * Gifts already sent keep a snapshot (name, description, category) in the
 * database, so editing or removing an entry here never alters history.
 */

export type CategoryId =
  | "objetos"
  | "premios"
  | "kits"
  | "poderes"
  | "predicciones"
  | "experiencias"
  | "titulos";

export type Hue = "berry" | "gold" | "pine" | "cream";

export type GlyphName =
  | "brain" | "sock" | "rock" | "clock" | "book" | "compass" | "battery" | "spoon"
  | "umbrella" | "candle" | "magnet" | "remote" | "ghost" | "moon" | "mask" | "phone"
  | "heart" | "heartbreak" | "glass" | "drumstick" | "sun" | "hourglass" | "tie"
  | "speech" | "key" | "shield" | "hand" | "bulb" | "dumbbell" | "coin" | "repeat"
  | "calendar" | "palette" | "bus" | "gavel" | "star" | "crown";

export type ArtKind = "object" | "trophy" | "medal" | "plaque" | "kit" | "potion" | "ball" | "ticket" | "diploma" | "sash";

export interface GiftArt {
  kind: ArtKind;
  glyph?: GlyphName;
  /** Short engraving or label printed on trophies, tickets, kits and diplomas. */
  label?: string;
  hue?: Hue;
}

export interface Category {
  id: CategoryId;
  name: string;
  /** Singular label used in stats: "1 premio absurdo". */
  singular: string;
  plural: string;
  blurb: string;
}

export interface CatalogGift {
  id: string;
  name: string;
  description: string;
  category: CategoryId;
  suggestions: string[];
  art: GiftArt;
  /** Gold "edición especial" items. A real label shown in the catalog. */
  special?: boolean;
}

export const CATEGORIES: Category[] = [
  { id: "objetos", name: "Objetos inútiles", singular: "objeto inútil", plural: "objetos inútiles", blurb: "Cosas físicas imaginarias que ocupan espacio emocional." },
  { id: "premios", name: "Premios absurdos", singular: "premio absurdo", plural: "premios absurdos", blurb: "Reconocimiento público a méritos que nadie quiere." },
  { id: "kits", name: "Kits de supervivencia", singular: "kit de supervivencia", plural: "kits de supervivencia", blurb: "Para sobrevivir a la vida, que viene sin manual." },
  { id: "poderes", name: "Superpoderes que necesitas", singular: "superpoder", plural: "superpoderes", blurb: "Habilidades que el resto de la humanidad trae de serie." },
  { id: "predicciones", name: "Predicciones para el próximo año", singular: "predicción", plural: "predicciones", blurb: "El futuro, leído con una bola de cristal de bazar." },
  { id: "experiencias", name: "Experiencias ridículas", singular: "experiencia ridícula", plural: "experiencias ridículas", blurb: "Momentos inolvidables que preferirías olvidar." },
  { id: "titulos", name: "Títulos honoríficos", singular: "título honorífico", plural: "títulos honoríficos", blurb: "Cargos oficiales sin sueldo, sin despacho y sin vuelta atrás." },
];

export const GIFTS: CatalogGift[] = [
  // ───────────── Objetos inútiles ─────────────
  {
    id: "neurona-de-repuesto", category: "objetos", special: true,
    name: "Una neurona de repuesto",
    description: "Recién salida de fábrica, sin usar y con garantía de dos años. Instalación no incluida.",
    art: { kind: "object", glyph: "brain", hue: "berry" },
    suggestions: [
      "Querida {nombre}: espero que esta neurona te ayude a tomar mejores decisiones. La anterior claramente no estaba funcionando.",
      "{nombre}, te regalo una neurona nueva. Cuídala, que no me queda otra.",
      "Para {nombre}, que lleva todo el año funcionando en modo ahorro de energía.",
    ],
  },
  {
    id: "calcetin-sin-pareja", category: "objetos",
    name: "Un calcetín sin pareja",
    description: "Superviviente de la lavadora. Su compañero sigue desaparecido. No pierde la esperanza.",
    art: { kind: "object", glyph: "sock", hue: "berry" },
    suggestions: [
      "{nombre}, este calcetín también está solo esta Navidad. Os vais a entender.",
      "Te regalo la mitad de un par. La otra mitad la tendrás que merecer.",
      "Para {nombre}: un calcetín tan desemparejado como tu agenda.",
    ],
  },
  {
    id: "piedra-apoyo-emocional", category: "objetos",
    name: "Una piedra de apoyo emocional",
    description: "No habla, no juzga, no contesta los audios de cinco minutos. La compañía perfecta.",
    art: { kind: "object", glyph: "rock", hue: "cream" },
    suggestions: [
      "{nombre}, esta piedra te escuchará cuando nadie más quiera hacerlo. O sea, siempre.",
      "Tiene más estabilidad emocional que tú. Aprende de ella.",
      "Para {nombre}: una piedra. Literalmente lo que te mereces.",
    ],
  },
  {
    id: "reloj-llegar-a-tiempo", category: "objetos",
    name: "Un reloj para aprender a llegar a tiempo",
    description: "Va diez minutos adelantado. Contigo necesitará ir una hora, pero algo es algo.",
    art: { kind: "object", glyph: "clock", hue: "gold" },
    suggestions: [
      "{nombre}, este reloj marca la hora real. Te lo digo por si nunca la habías visto.",
      "Para {nombre}, que llega tarde hasta a leer esta postal.",
      "Úsalo bien. Te estaremos esperando, como siempre.",
    ],
  },
  {
    id: "manual-de-la-vida", category: "objetos",
    name: "El manual de instrucciones de la vida",
    description: "Edición de bolsillo. Faltan las páginas importantes, pero el índice está precioso.",
    art: { kind: "object", glyph: "book", hue: "pine" },
    suggestions: [
      "{nombre}, aquí tienes el manual. Empieza por el capítulo 1: no hagas lo que hiciste en 2026.",
      "Para {nombre}: léelo antes de volver a improvisar.",
      "Venía en sueco, pero seguro que lo entiendes mejor que tus decisiones.",
    ],
  },
  {
    id: "gps-sentido-comun", category: "objetos",
    name: "Un GPS para encontrar el sentido común",
    description: "Recalculando ruta. Recalculando ruta. Recalculando ruta. Destino no encontrado.",
    art: { kind: "object", glyph: "compass", hue: "gold" },
    suggestions: [
      "{nombre}, a 300 metros gire hacia el sentido común. Lleva meses ignorándolo.",
      "Para {nombre}: este GPS no tiene cobertura en tu cabeza, pero inténtalo.",
      "Destino: madurez. Tiempo estimado: indefinido.",
    ],
  },
  {
    id: "cargador-bateria-social", category: "objetos",
    name: "Un cargador de batería social",
    description: "Carga del 2% al 3% en solo ocho horas encerrada en casa con una manta.",
    art: { kind: "object", glyph: "battery", hue: "pine" },
    suggestions: [
      "{nombre}, enchúfalo antes de la cena familiar. Lo vas a necesitar.",
      "Para {nombre}, que se agota después de saludar a dos personas.",
      "Compatible con planes cancelados a última hora.",
    ],
  },
  {
    id: "cuchara-de-emergencia", category: "objetos",
    name: "Una cuchara de emergencia",
    description: "Para cuando hay yogur y no hay cuchara. Situaciones límite, soluciones extremas.",
    art: { kind: "object", glyph: "spoon", hue: "cream" },
    suggestions: [
      "{nombre}, nunca más volverás a comerte un yogur con la tapa. De nada.",
      "Para {nombre}: guárdala en el bolso. Algún día me lo agradecerás.",
      "Una cuchara. No preguntes. Solo acéptala.",
    ],
  },
  {
    id: "paraguas-de-interior", category: "objetos",
    name: "Un paraguas para días de sol",
    description: "Protege del sol, de la lluvia que no cae y de las conversaciones incómodas.",
    art: { kind: "object", glyph: "umbrella", hue: "berry" },
    suggestions: [
      "{nombre}, para que estés a punto para todo lo que nunca va a pasar.",
      "Para {nombre}: ábrelo cuando lleguen las preguntas de la cena de Nochebuena.",
      "Un paraguas inútil para una persona maravillosamente inútil.",
    ],
  },
  {
    id: "vela-olor-a-nada", category: "objetos",
    name: "Una vela con olor a nada",
    description: "Fragancia: ausencia. Notas de fondo: indiferencia. Ideal para meditar sobre tus errores.",
    art: { kind: "object", glyph: "candle", hue: "gold" },
    suggestions: [
      "{nombre}, esta vela huele exactamente a tus planes para el año que viene.",
      "Para {nombre}: enciéndela y reflexiona. Te va a dar tiempo, dura mucho.",
      "Huele a nada, como mis ganas de comprarte algo de verdad.",
    ],
  },
  {
    id: "iman-sitio-no-visitado", category: "objetos",
    name: "Un imán de un sitio al que no has ido",
    description: "Recuerdo oficial de un viaje que nunca hiciste. Queda genial en la nevera.",
    art: { kind: "object", glyph: "magnet", hue: "berry" },
    suggestions: [
      "{nombre}, ahora ya puedes fingir que viajas. Es lo más cerca que vas a estar.",
      "Para {nombre}: un imán para la nevera, que es donde pasas más tiempo.",
      "Recuerdo de un viaje que planeamos en el grupo y nunca hicimos.",
    ],
  },
  {
    id: "mando-de-nada", category: "objetos",
    name: "Un mando a distancia que no controla nada",
    description: "Tiene muchos botones. Ninguno hace nada. Igual que tus propósitos de Año Nuevo.",
    art: { kind: "object", glyph: "remote", hue: "pine" },
    suggestions: [
      "{nombre}, para que tengas la sensación de controlar tu vida.",
      "Pulsa el botón rojo. No pasa nada. Esto es la edad adulta.",
      "Para {nombre}: por fin algo en casa que obedece igual que tú.",
    ],
  },

  // ───────────── Premios absurdos ─────────────
  {
    id: "premio-npc-del-ano", category: "premios", special: true,
    name: "Premio al mayor NPC del año",
    description: "Por repetir las mismas tres frases en todas las conversaciones del año.",
    art: { kind: "trophy", label: "NPC", hue: "gold" },
    suggestions: [
      "{nombre}, el jurado ha sido unánime. Nadie dice «qué fuerte» como tú.",
      "Para {nombre}: sigue así, personaje secundario de tu propia vida.",
      "Premio al mayor NPC. Pulsa X para hablar con {nombre}.",
    ],
  },
  {
    id: "premio-campeon-excusas", category: "premios",
    name: "Premio al campeón de las excusas",
    description: "Medalla de oro en la disciplina olímpica de «es que se me ha muerto el móvil».",
    art: { kind: "medal", label: "EXCUSAS", hue: "gold" },
    suggestions: [
      "{nombre}, ninguna excusa tuya ha sido verdad este año. Y aun así, te creímos todas.",
      "Para {nombre}: llevas tantas excusas que deberías publicarlas en un libro.",
      "La excusa de este año para no venir a recoger el premio también vale.",
    ],
  },
  {
    id: "premio-llegar-tarde", category: "premios",
    name: "Premio a llegar siempre tarde",
    description: "Lo íbamos a entregar a las ocho, pero sabíamos que llegarías a las nueve y media.",
    art: { kind: "plaque", label: "TARDE", glyph: "clock", hue: "cream" },
    suggestions: [
      "{nombre}, te entregamos el premio. Bueno, cuando llegues.",
      "Para {nombre}: récord personal de retraso, 47 minutos. Estamos orgullosos.",
      "Ya no te esperamos. Te intuimos.",
    ],
  },
  {
    id: "premio-fantasma-del-grupo", category: "premios",
    name: "Premio al fantasma del grupo",
    description: "Lee todo, no contesta nada. Aparece una vez al año para decir «jajaja».",
    art: { kind: "trophy", glyph: "ghost", label: "FANTASMA", hue: "cream" },
    suggestions: [
      "{nombre}, sabemos que nos lees. El doble check azul no miente.",
      "Para {nombre}: si lees esto, contesta en el grupo. Aunque sea un emoji.",
      "Premio al fantasma. Lo dejamos aquí, ya lo verás en tres semanas.",
    ],
  },
  {
    id: "premio-experto-procrastinacion", category: "premios",
    name: "Premio al experto en procrastinación",
    description: "Iba a recoger el premio, pero ha decidido hacerlo mañana. O el lunes.",
    art: { kind: "medal", label: "MAÑANA", hue: "berry" },
    suggestions: [
      "{nombre}, iba a escribirte una postal mejor, pero lo dejo para luego. Lo aprendí de ti.",
      "Para {nombre}: el premio llega tarde porque tú me enseñaste que no hay prisa.",
      "Felicidades. Ya lo celebraremos otro día.",
    ],
  },
  {
    id: "premio-peor-gestion-sueno", category: "premios",
    name: "Premio a la peor gestión del sueño",
    description: "Duerme cuatro horas entre semana y catorce los domingos. Un equilibrio perfecto.",
    art: { kind: "plaque", label: "INSOMNIO", glyph: "moon", hue: "pine" },
    suggestions: [
      "{nombre}, son las tres de la mañana y seguro que estás leyendo esto. Duérmete.",
      "Para {nombre}: tu ritmo circadiano ha pedido el traslado.",
      "Premio entregado a las 4:12 a. m., tu hora de máxima lucidez.",
    ],
  },
  {
    id: "premio-drama-innecesario", category: "premios",
    name: "Premio al drama innecesario",
    description: "Por convertir «no queda leche» en una tragedia griega en tres actos.",
    art: { kind: "trophy", glyph: "mask", label: "DRAMA", hue: "berry" },
    suggestions: [
      "{nombre}, este premio es tuyo. Ahora haz un discurso de veinte minutos llorando.",
      "Para {nombre}: Shakespeare habría tomado apuntes.",
      "Tranquila, no es para tanto. Ah, perdona, que contigo siempre es para tanto.",
    ],
  },
  {
    id: "premio-ahora-voy", category: "premios",
    name: "Premio a decir «ahora voy» y no aparecer",
    description: "El «ahora voy» más largo de la historia. Se calcula que sigue de camino.",
    art: { kind: "medal", label: "AHORA VOY", hue: "pine" },
    suggestions: [
      "{nombre}, sigo esperando ese «ahora voy» de marzo.",
      "Para {nombre}: este premio también te dice «ahora voy».",
      "Te lo dejo en la puerta. Seguro que en algún momento sales.",
    ],
  },

  // ───────────── Kits de supervivencia ─────────────
  {
    id: "kit-otra-resaca", category: "kits",
    name: "Kit para superar otra resaca",
    description: "Contiene: gafas de sol, agua, la promesa de no volver a beber y su caducidad (sábado).",
    art: { kind: "kit", glyph: "glass", label: "RESACA", hue: "berry" },
    suggestions: [
      "{nombre}, este kit tiene más uso que tu agenda. Ábrelo el 1 de enero.",
      "Para {nombre}: «nunca más» dura exactamente hasta el siguiente viernes.",
      "Incluye agua. Mucha. No me preguntes por qué lo sé.",
    ],
  },
  {
    id: "kit-reunion-familiar", category: "kits", special: true,
    name: "Kit para sobrevivir a una reunión familiar",
    description: "Respuestas preparadas para «¿y esa pareja para cuándo?», «¿y el trabajo?» y «¿y la casa, qué?».",
    art: { kind: "kit", glyph: "drumstick", label: "FAMILIA", hue: "gold" },
    suggestions: [
      "{nombre}, ánimo con la cena. Si te preguntan por tu vida, señala el pavo.",
      "Para {nombre}: sonríe, asiente y repite «este año sí».",
      "Incluye tapones. Úsalos cuando empiece el tema política.",
    ],
  },
  {
    id: "kit-dejar-el-movil", category: "kits",
    name: "Kit para dejar de mirar el móvil",
    description: "Una caja vacía donde meter el móvil. Abrirla está terminantemente permitido cada 30 segundos.",
    art: { kind: "kit", glyph: "phone", label: "OFFLINE", hue: "pine" },
    suggestions: [
      "{nombre}, levanta la vista del móvil. Sí, ahora. Hay gente alrededor.",
      "Para {nombre}: tu tiempo de pantalla semanal me da miedo.",
      "Seguro que estás leyendo esto desde el móvil. Irónico.",
    ],
  },
  {
    id: "kit-encontrar-pareja", category: "kits",
    name: "Kit para encontrar pareja",
    description: "Contiene autoestima de segunda mano, una lista de red flags y el número de tu madre.",
    art: { kind: "kit", glyph: "heart", label: "AMOR", hue: "berry" },
    suggestions: [
      "{nombre}, este año encontrarás el amor. O al menos alguien que te conteste.",
      "Para {nombre}: primero, deja de escribir a quien no te escribe.",
      "Instrucciones: sal de casa. Ese es todo el truco.",
    ],
  },
  {
    id: "kit-superar-ruptura", category: "kits",
    name: "Kit para superar una ruptura",
    description: "Helado, mantas y un bloqueador automático de mensajes a las dos de la mañana.",
    art: { kind: "kit", glyph: "heartbreak", label: "RUPTURA", hue: "pine" },
    suggestions: [
      "{nombre}, no le escribas. Escríbeme a mí, que te contesto con memes.",
      "Para {nombre}: te mereces a alguien que no se llame «No contestar».",
      "Incluye helado. Lo demás lo pone el tiempo.",
    ],
  },
  {
    id: "kit-aprender-a-madrugar", category: "kits",
    name: "Kit para aprender a madrugar",
    description: "Un despertador, un café y una foto del amanecer, porque nunca has visto uno.",
    art: { kind: "kit", glyph: "sun", label: "MADRUGAR", hue: "gold" },
    suggestions: [
      "{nombre}, existe una cosa llamada «mañana». Te encantaría si la conocieras.",
      "Para {nombre}: las 7:00 también es una hora real.",
      "Ponlo en la mesilla. Y luego ignóralo, como haces siempre.",
    ],
  },
  {
    id: "kit-dejar-de-procrastinar", category: "kits",
    name: "Kit para dejar de procrastinar",
    description: "Instrucciones en el interior. Se recomienda leerlas en algún momento.",
    art: { kind: "kit", glyph: "hourglass", label: "YA LO HAGO", hue: "berry" },
    suggestions: [
      "{nombre}, ábrelo cuando puedas. Sé que será en 2028.",
      "Para {nombre}: el primer paso es abrir el kit. Tú puedes.",
      "Ya te lo regalaré mejor el año que viene. Ah no, espera.",
    ],
  },
  {
    id: "kit-persona-responsable", category: "kits",
    name: "Kit para parecer una persona responsable",
    description: "Una corbata, una agenda y la frase «lo miro y te digo» lista para usar.",
    art: { kind: "kit", glyph: "tie", label: "ADULTA", hue: "pine" },
    suggestions: [
      "{nombre}, con esto ya puedes fingir que tienes tu vida bajo control.",
      "Para {nombre}: tú di «déjame que lo consulte» y nadie sospechará nada.",
      "La responsabilidad no se tiene, se aparenta. Suerte.",
    ],
  },

  // ───────────── Superpoderes ─────────────
  {
    id: "poder-llegar-puntual", category: "poderes",
    name: "Poder llegar puntual",
    description: "Habilidad legendaria. Se dice que algunas personas la tienen de nacimiento.",
    art: { kind: "potion", glyph: "clock", hue: "gold" },
    suggestions: [
      "{nombre}, bébete esta poción y llegarás a tiempo. Hazlo antes de salir, no después.",
      "Para {nombre}: con este poder, quedaremos a las ocho y serán las ocho.",
      "Efecto secundario: la gente se asustará al verte llegar a tu hora.",
    ],
  },
  {
    id: "poder-contestar-mensajes", category: "poderes",
    name: "Leer mensajes y contestarlos",
    description: "Dos acciones en una. Nivel avanzado: hacerlo el mismo día.",
    art: { kind: "potion", glyph: "speech", hue: "pine" },
    suggestions: [
      "{nombre}, tienes 214 mensajes sin leer. Con este poder bajarán a 213.",
      "Para {nombre}: leer y contestar. Las dos cosas. Tú puedes.",
      "Si contestas a esta postal, el poder funciona.",
    ],
  },
  {
    id: "poder-recordar-donde-dejas", category: "poderes",
    name: "Recordar dónde dejas las cosas",
    description: "Las llaves están en tu mano. Las gafas, en tu cabeza. El móvil, con la linterna encendida.",
    art: { kind: "potion", glyph: "key", hue: "berry" },
    suggestions: [
      "{nombre}, este poder te ahorrará veinte minutos al día buscando las llaves.",
      "Para {nombre}: las llaves están en el otro bolsillo. Siempre.",
      "Guarda este superpoder en un lugar seguro. Y apunta cuál.",
    ],
  },
  {
    id: "poder-no-volver-con-tu-ex", category: "poderes", special: true,
    name: "No volver con tu ex",
    description: "El superpoder más difícil de dominar. Requiere entrenamiento diario y bloquear contactos.",
    art: { kind: "potion", glyph: "shield", hue: "berry" },
    suggestions: [
      "{nombre}, este poder te protegerá de ese mensaje de «hola, ¿cómo estás?».",
      "Para {nombre}: no. La respuesta es no. Siempre es no.",
      "Bébetelo cada vez que te escriba. Lo vas a necesitar a litros.",
    ],
  },
  {
    id: "poder-saber-decir-no", category: "poderes",
    name: "Saber decir que no",
    description: "Una palabra de dos letras que te ahorrará años de planes que no querías hacer.",
    art: { kind: "potion", glyph: "hand", hue: "gold" },
    suggestions: [
      "{nombre}, repite conmigo: no. Muy bien. Ahora dilo en voz alta.",
      "Para {nombre}: este año, menos «vale» y más «ni de broma».",
      "Este poder no se puede rechazar. Qué ironía.",
    ],
  },
  {
    id: "poder-entender-indirectas", category: "poderes",
    name: "Entender indirectas",
    description: "Esta postal contiene una indirecta. Si no la ves, el poder te hace falta.",
    art: { kind: "potion", glyph: "bulb", hue: "pine" },
    suggestions: [
      "{nombre}, este regalo es una indirecta. No te digo más.",
      "Para {nombre}: cuando alguien dice «bueno, ya es tarde», significa que te vayas.",
      "Si no entiendes por qué te regalo esto, ya lo entiendes.",
    ],
  },
  {
    id: "poder-primera-alarma", category: "poderes",
    name: "Levantarte a la primera alarma",
    description: "Elimina de tu vida las alarmas de las 7:00, 7:05, 7:10, 7:12 y 7:13.",
    art: { kind: "potion", glyph: "sun", hue: "gold" },
    suggestions: [
      "{nombre}, este poder borrará las 14 alarmas que tienes puestas.",
      "Para {nombre}: una alarma. Una. Y te levantas. Así de simple.",
      "Pospón esta postal cinco minutos más, venga.",
    ],
  },
  {
    id: "poder-sentido-comun", category: "poderes",
    name: "Tener sentido común",
    description: "El menos común de los sentidos. Viene en edición limitada.",
    art: { kind: "potion", glyph: "brain", hue: "pine" },
    suggestions: [
      "{nombre}, tómatelo con agua y piensa antes de actuar. Las dos cosas son nuevas para ti.",
      "Para {nombre}: se acabaron las ideas a las 3 a. m.",
      "No te lo bebas todo de golpe, que no tienes costumbre.",
    ],
  },

  // ───────────── Predicciones ─────────────
  {
    id: "prediccion-gimnasio-lunes", category: "predicciones",
    name: "Volverás a decir que empiezas el gimnasio el lunes",
    description: "La bola de cristal ve un lunes. Y otro. Y otro. Ninguno con mallas.",
    art: { kind: "ball", glyph: "dumbbell", hue: "pine" },
    suggestions: [
      "{nombre}, el lunes empiezas. El lunes de 2031, pero empiezas.",
      "Para {nombre}: la cuota del gimnasio también te echa de menos.",
      "Predicción garantizada al 100%. La bola no se equivoca contigo.",
    ],
  },
  {
    id: "prediccion-seguiras-llegando-tarde", category: "predicciones",
    name: "Seguirás llegando tarde",
    description: "Predicción con un margen de error de cero minutos. Contigo no falla nunca.",
    art: { kind: "ball", glyph: "clock", hue: "berry" },
    suggestions: [
      "{nombre}, en 2027 llegarás tarde a todo, incluido el 2027.",
      "Para {nombre}: la bola dice que tarde. Yo digo que tardísimo.",
      "Te veo en la cena de Nochevieja. A las doce y cuarto, claro.",
    ],
  },
  {
    id: "prediccion-encontraras-el-amor", category: "predicciones", special: true,
    name: "Encontrarás el amor (probablemente no)",
    description: "La bola de cristal ve algo. Ah, no, es una mancha.",
    art: { kind: "ball", glyph: "heart", hue: "berry" },
    suggestions: [
      "{nombre}, este año encontrarás el amor. Revisa también debajo del sofá.",
      "Para {nombre}: el amor de tu vida existe. Está un poco despistado, eso sí.",
      "La bola dice que sí. La bola miente mucho, pero dice que sí.",
    ],
  },
  {
    id: "prediccion-tampoco-tu-ano", category: "predicciones",
    name: "Este año tampoco será tu año",
    description: "Pero el siguiente tampoco, así que no hay presión.",
    art: { kind: "ball", glyph: "calendar", hue: "gold" },
    suggestions: [
      "{nombre}, este año tampoco. Pero lo vas a disfrutar igual, que es lo tuyo.",
      "Para {nombre}: hay años buenos, años malos y luego están los tuyos.",
      "No te preocupes, tu año llegará. Tarde, como tú.",
    ],
  },
  {
    id: "prediccion-gastaras-dinero", category: "predicciones",
    name: "Gastarás dinero en cosas innecesarias",
    description: "Como en este regalo, por ejemplo. Ah, no, que este es gratis.",
    art: { kind: "ball", glyph: "coin", hue: "gold" },
    suggestions: [
      "{nombre}, la bola ve una compra a las 2 a. m. de algo que no necesitas.",
      "Para {nombre}: este regalo es el único gasto inútil que no te ha costado nada.",
      "Tu cuenta bancaria te pide que no abras más webs de ofertas.",
    ],
  },
  {
    id: "prediccion-misma-decision", category: "predicciones",
    name: "Volverás a tomar la misma decisión",
    description: "Esa que juraste no volver a tomar. Sí, esa. La bola ya la está viendo.",
    art: { kind: "ball", glyph: "repeat", hue: "pine" },
    suggestions: [
      "{nombre}, sabes perfectamente de qué decisión hablo.",
      "Para {nombre}: la historia se repite, y tú le das al botón de repetir.",
      "Esta vez será diferente. (No lo será.)",
    ],
  },
  {
    id: "prediccion-cambiar-habitos", category: "predicciones",
    name: "Prometerás cambiar tus hábitos",
    description: "Lo apuntarás en una lista. Perderás la lista. Fin del cambio.",
    art: { kind: "ball", glyph: "book", hue: "berry" },
    suggestions: [
      "{nombre}, este año dirás «año nuevo, vida nueva». Y en febrero, vida de siempre.",
      "Para {nombre}: los hábitos se cambian. Los tuyos, al parecer, no.",
      "La bola ve un propósito. La bola ve cómo lo abandonas.",
    ],
  },
  {
    id: "prediccion-nueva-aficion", category: "predicciones",
    name: "Tendrás una nueva afición que abandonarás en dos semanas",
    description: "Cerámica, crochet, pádel o pan de masa madre. El material acabará en un armario.",
    art: { kind: "ball", glyph: "palette", hue: "gold" },
    suggestions: [
      "{nombre}, ¿qué toca este año? ¿Ukelele? Ya tengo preparada la caja para guardarlo.",
      "Para {nombre}: dos semanas de pasión, cuarenta años de material acumulando polvo.",
      "Te apoyo en tu nueva afición. Hasta el día 15, como mucho.",
    ],
  },

  // ───────────── Experiencias ridículas ─────────────
  {
    id: "exp-dia-sin-literalmente", category: "experiencias",
    name: "Un día entero sin decir «literalmente»",
    description: "24 horas de reto extremo. Literalmente imposible.",
    art: { kind: "ticket", label: "0 LITERALMENTE", hue: "berry" },
    suggestions: [
      "{nombre}, un día. Solo uno. Literalmente uno.",
      "Para {nombre}: si lo consigues, te invito a un café. Literalmente.",
      "Experiencia válida hasta que digas la palabra. Unos tres minutos.",
    ],
  },
  {
    id: "exp-clase-responsabilidad", category: "experiencias",
    name: "Una clase magistral de responsabilidad",
    description: "Temario: pagar facturas, ir al médico y contestar correos. Hay examen.",
    art: { kind: "ticket", label: "CLASE 101", glyph: "book", hue: "pine" },
    suggestions: [
      "{nombre}, la clase empieza a las 9. Sé que no vas a venir.",
      "Para {nombre}: lección 1, el correo no se contesta solo.",
      "Aprobado garantizado si al menos sabes dónde está tu tarjeta sanitaria.",
    ],
  },
  {
    id: "exp-cinco-minutos-silencio", category: "experiencias", special: true,
    name: "Cinco minutos de silencio obligatorio",
    description: "Para ti y, sobre todo, para los que te rodean.",
    art: { kind: "ticket", label: "SHHH 5 MIN", hue: "gold" },
    suggestions: [
      "{nombre}, este regalo es más para nosotros que para ti.",
      "Para {nombre}: cinco minutos. Puedes empezar ya.",
      "Canjeable en cualquier conversación sobre tu ex.",
    ],
  },
  {
    id: "exp-curso-contestar-whatsapps", category: "experiencias",
    name: "Un curso intensivo para contestar WhatsApps",
    description: "Módulo 1: los audios también se escuchan. Módulo 2: y se responden.",
    art: { kind: "ticket", label: "WHATSAPP PRO", glyph: "speech", hue: "pine" },
    suggestions: [
      "{nombre}, te he escrito tantas veces que ya considero esto una carta.",
      "Para {nombre}: el curso se imparte por WhatsApp. Así que no lo verás.",
      "Certificado incluido al contestar tu primer mensaje en menos de un día.",
    ],
  },
  {
    id: "exp-orientacion-vital", category: "experiencias",
    name: "Una sesión de orientación vital",
    description: "Una profesional te escuchará y luego dirá «ufff» durante una hora.",
    art: { kind: "ticket", label: "ORIENTACIÓN", glyph: "compass", hue: "berry" },
    suggestions: [
      "{nombre}, te va a venir bien. Más bien te va a venir fatal, pero lo necesitas.",
      "Para {nombre}: lleva una libreta. Y pañuelos.",
      "Sesión de una hora. Con tu historial, pide tres.",
    ],
  },
  {
    id: "exp-viaje-imaginario-cuenca", category: "experiencias",
    name: "Un viaje imaginario a Cuenca",
    description: "Incluye casas colgadas imaginarias, desayuno imaginario y fotos que no existen.",
    art: { kind: "ticket", label: "CUENCA", glyph: "bus", hue: "gold" },
    suggestions: [
      "{nombre}, cierra los ojos. Ya estás en Cuenca. Qué bonito, ¿eh?",
      "Para {nombre}: viaje imaginario porque el real lo seguimos aplazando desde 2019.",
      "Sin maletas, sin colas, sin Cuenca. La experiencia perfecta.",
    ],
  },
  {
    id: "exp-comite-malas-decisiones", category: "experiencias",
    name: "Una consulta con el comité de tus malas decisiones",
    description: "El comité se reúne de urgencia cada vez que dices «tengo una idea».",
    art: { kind: "ticket", label: "COMITÉ", glyph: "gavel", hue: "pine" },
    suggestions: [
      "{nombre}, el comité ha revisado tu 2026. Están preocupados.",
      "Para {nombre}: el comité vota en contra de tu próxima idea. Por unanimidad.",
      "Cita confirmada. Trae tu historial, que es largo.",
    ],
  },
  {
    id: "exp-hora-gimnasio-sin-excusas", category: "experiencias",
    name: "Una hora de gimnasio sin excusas",
    description: "60 minutos. Ni «hoy no me pilla bien» ni «me duele un poco la rodilla».",
    art: { kind: "ticket", label: "1 HORA GYM", glyph: "dumbbell", hue: "berry" },
    suggestions: [
      "{nombre}, una hora. Ni una excusa. Bueno, puedes llevar agua.",
      "Para {nombre}: tus zapatillas de deporte aún tienen la etiqueta.",
      "Canjeable un lunes. Cualquiera. Tú ya sabes cuál.",
    ],
  },

  // ───────────── Títulos honoríficos ─────────────
  {
    id: "titulo-excelentisima-excusas", category: "titulos",
    name: "Excelentísima persona de las excusas",
    description: "Tratamiento oficial: Su Excusencia. Uso obligatorio en cenas y bodas.",
    art: { kind: "diploma", label: "SU EXCUSENCIA", hue: "gold" },
    suggestions: [
      "Excelentísima {nombre}: tu excusa de este año ha sido declarada patrimonio del grupo.",
      "Para {nombre}: a partir de hoy, se te dirigirán como Su Excusencia.",
      "Título vitalicio. Igual que tus excusas.",
    ],
  },
  {
    id: "titulo-ceo-luego-lo-hago", category: "titulos",
    name: "CEO de «luego lo hago»",
    description: "Dirige una empresa con cero empleados, cero entregas y un millón de pendientes.",
    art: { kind: "sash", label: "CEO", glyph: "hourglass", hue: "berry" },
    suggestions: [
      "{nombre}, felicidades por tu ascenso. Luego, si eso, lo celebramos.",
      "Para {nombre}: la junta directiva aplaza tu reunión de evaluación. Como siempre.",
      "CEO del «luego». Valorada en cero euros, pero con mucho carisma.",
    ],
  },
  {
    id: "titulo-ministro-asuntos-innecesarios", category: "titulos",
    name: "Ministro de asuntos innecesarios",
    description: "Cartera: debates sobre si la tortilla lleva cebolla y otros temas de Estado.",
    art: { kind: "diploma", label: "MINISTERIO", glyph: "star", hue: "pine" },
    suggestions: [
      "{nombre}, tu primera ley: obligatorio hablar del tiempo en los ascensores.",
      "Para {nombre}: ministerio de lo innecesario. Nadie tenía tanta experiencia en el cargo.",
      "Presupuesto anual: cero. Impacto: también cero. Perfecto.",
    ],
  },
  {
    id: "titulo-embajador-del-caos", category: "titulos",
    name: "Embajador oficial del caos",
    description: "Representa al caos en todos los eventos sociales. Lo hace de maravilla.",
    art: { kind: "sash", label: "CAOS", glyph: "star", hue: "gold" },
    suggestions: [
      "{nombre}, el caos te ha elegido. No podía haber mejor representante.",
      "Para {nombre}: donde tú estás, algo se rompe. Es un don.",
      "Embajada abierta las 24 horas. Sobre todo a las 4 de la mañana.",
    ],
  },
  {
    id: "titulo-presidente-impuntuales", category: "titulos",
    name: "Presidente del club de los impuntuales",
    description: "La reunión anual del club se celebra a las 20:00. Empieza a las 21:30.",
    art: { kind: "diploma", label: "CLUB TARDE", glyph: "clock", hue: "berry" },
    suggestions: [
      "{nombre}, enhorabuena por la presidencia. Llegó con retraso, como debía ser.",
      "Para {nombre}: el resto del club te espera. Bueno, también llega tarde.",
      "Presidencia ganada por votación. Votaste en último lugar, claro.",
    ],
  },
  {
    id: "titulo-doctor-procrastinacion", category: "titulos", special: true,
    name: "Doctor honoris causa en procrastinación",
    description: "Tesis doctoral pendiente de empezar desde 2019. Nota: sobresaliente.",
    art: { kind: "diploma", label: "DOCTORADO H.C.", glyph: "hourglass", hue: "gold" },
    suggestions: [
      "{nombre}, el doctorado es tuyo. La ceremonia ya la haremos otro día.",
      "Para {nombre}: tu tesis se titula «Mañana». Brillante.",
      "Doctorado honoris causa. La causa es que nunca terminas nada.",
    ],
  },
  {
    id: "titulo-director-desorden", category: "titulos",
    name: "Director general del desorden",
    description: "Responsable de la silla de la ropa, del cajón de los cables y del bolso infinito.",
    art: { kind: "sash", label: "DESORDEN", glyph: "crown", hue: "pine" },
    suggestions: [
      "{nombre}, tu habitación ha sido declarada zona de interés arqueológico.",
      "Para {nombre}: dirige el desorden con mano firme. Si la encuentras.",
      "Director general. El despacho está debajo de la ropa sin doblar.",
    ],
  },
  {
    id: "titulo-leyenda-del-drama", category: "titulos",
    name: "Leyenda viva del drama",
    description: "Ha convertido cada martes del año en una telenovela de 120 capítulos.",
    art: { kind: "sash", label: "LEYENDA", glyph: "mask", hue: "berry" },
    suggestions: [
      "{nombre}, ninguna serie de Netflix está a tu altura.",
      "Para {nombre}: leyenda viva. Que no se te suba, que ya se te sube todo.",
      "Tu vida es una película. De las que no se entienden, pero se ven enteras.",
    ],
  },
];

export const GIFTS_BY_ID: Record<string, CatalogGift> = Object.fromEntries(GIFTS.map((g) => [g.id, g]));

export const CATEGORY_BY_ID: Record<CategoryId, Category> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c]),
) as Record<CategoryId, Category>;

export function fillSuggestion(text: string, name: string): string {
  return text.replaceAll("{nombre}", name);
}

export const POSTAL_STYLES = ["clasica", "vintage", "lujo", "certificado", "cutre"] as const;
export type PostalStyle = (typeof POSTAL_STYLES)[number];

export const THEMES = ["clasico", "dorado", "caotico", "michi", "gotico"] as const;
export type TreeTheme = (typeof THEMES)[number];
