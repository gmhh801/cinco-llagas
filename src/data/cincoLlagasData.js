// ==========================================================================
// Datos litúrgicos y contemplativos — Corona de las Cinco Llagas
// Textos fieles del Devocionario Pasionista (Nuevo Devoto de la Pasión &
// «Nuestra» Pasión) + profundización bíblica, simbólica y de San Pablo de la Cruz.
// ==========================================================================

export const COMMON_PRAYERS = {
  gloria:
    'Gloria al Padre, y al Hijo, y al Espíritu Santo. Como era en el principio, ahora y siempre, por los siglos de los siglos. Amén.',
  avemaria:
    'Dios te salve, María, llena eres de gracia; el Señor es contigo. Bendita tú eres entre todas las mujeres, y bendito es el fruto de tu vientre, Jesús. Santa María, Madre de Dios, ruega por nosotros, pecadores, ahora y en la hora de nuestra muerte. Amén.',
  jaculatoriaPasionista:
    'Que la Pasión de Jesucristo esté siempre grabada en nuestros corazones. Amén.',
};

export const ESTROFA_LLAGAS = {
  rol: 'Estrofa',
  versos: [
    'Madre llena de aflicción,',
    'las llagas de Jesucristo',
    'graba en mi corazón.',
  ],
  texto: 'Madre llena de aflicción, las llagas de Jesucristo graba en mi corazón.',
};

export const LLAGAS_PROFUNDIZACION = [
  {
    index: 0,
    id: 'llaga-1',
    romano: 'I',
    numero: 'Primera Llaga',
    titulo: 'La del pie izquierdo',
    tituloCorto: 'Pie izquierdo',
    lema: 'Apartarse del mal · Caminar en la luz',
    oracionTradicional:
      'Jesús mío crucificado, adoro devotamente la llaga sagrada de tu pie izquierdo. Señor, por el dolor que con ella sentiste, y por la sangre preciosa que por ella derramaste, concédeme la gracia de huir de las ocasiones de pecado y de no caminar nunca por sendas de perdición eterna.',
    baseTresDias:
      'Jesús mío crucificado, adoro devotamente la llaga dolorosa de tu pie izquierdo. Por el dolor que en ella sentiste y por la sangre que derramaste,',
    dias: {
      dia1: 'concédeme la gracia de huir de las ocasiones de pecar y de no caminar por las vías del mal que me conducirían a mi perdición.',
      dia2: 'ayuda y bendice a los pueblos en vías de desarrollo, menos favorecidos en bienes materiales y en beneficios sociales, y que ordinariamente tienen que sufrir más.',
      dia3: 'compadécete de los que, alejados de ti, viven en pecado y en peligro de perdición. Haz que se conviertan y se salven.',
    },
    escritura: {
      cita: 'Salmo 22, 17',
      texto: '«Me han taladrado las manos y los pies, puedo contar todos mis huesos.»',
    },
    simbolismo:
      'Los pies de Jesús recorrieron los caminos de Galilea y Judea buscando a la oveja perdida, cansándose junto al pozo y subiendo resueltamente a Jerusalén. Clavar sus pies en el madero es la entrega total de su libertad de movimiento por nosotros. Contemplar la llaga del pie izquierdo invita a examinar hacia dónde nos llevan nuestros pasos y a apartarnos con humildad de los caminos que nos alejan de Dios.',
    sanPablo: {
      texto: '«Tenga el corazón tranquilo, tranquilícelo a menudo… porque el diablo pesca en el agua turbia.»',
      fuente: 'San Pablo de la Cruz · Cartas a los Laicos (I y II)',
    },
    jaculatoriaSilencio: 'Señor, aparta mis pasos de todo lo que me separa de ti.',
    audioSrc: './audio/cinco-llagas/llaga-1.ogg',
  },
  {
    index: 1,
    id: 'llaga-2',
    romano: 'II',
    numero: 'Segunda Llaga',
    titulo: 'La del pie derecho',
    tituloCorto: 'Pie derecho',
    lema: 'Perseverancia · Senda de las virtudes',
    oracionTradicional:
      'Jesús mío crucificado, adoro devotamente la llaga de tu pie derecho. Señor, por el dolor que en ella sentiste, y por la sangre preciosa que por ella derramaste, concédeme la gracia de seguir constantemente la senda de las virtudes cristianas hasta mi entrada en el paraíso.',
    baseTresDias:
      'Jesús mío crucificado, adoro devotamente la llaga dolorosa de tu pie derecho. Por el dolor que en ella sentiste y por la sangre que derramaste,',
    dias: {
      dia1: 'concédeme la gracia de seguir constantemente la senda de las virtudes cristianas hasta la entrada en el paraíso.',
      dia2: 'bendice a las naciones industrializadas y avanzadas en el progreso y bienes materiales, para que no caigan en el peligro de olvidarse de ti y de los bienes espirituales.',
      dia3: 'bendice a los buenos, a los que viven en tu amistad y siguen tus enseñanzas, para que no se cansen, sino que perseveren.',
    },
    escritura: {
      cita: 'Isaías 52, 7 · Salmo 119, 105',
      texto: '«¡Qué hermosos son sobre los montes los pies del mensajero que anuncia la paz!» · «Lámpara es tu palabra para mis pasos, luz en mi sendero.»',
    },
    simbolismo:
      'Si el primer pie nos recuerda de qué debemos apartarnos, el pie derecho nos señala hacia dónde avanzar: la fidelidad cotidiana, la constancia en el bien cuando llega la aridez y el seguimiento sereno de Cristo hasta el final. En sus pies heridos aprendemos que el discipulado no es una carrera veloz, sino un caminar firme sostenido por su gracia.',
    sanPablo: {
      texto: '«Quien sube por la escalera del desnudo padecer sube al mismo tiempo por la escalera del puro amor.»',
      fuente: 'San Pablo de la Cruz · Cartas a los Laicos (I y II)',
    },
    jaculatoriaSilencio: 'Jesús, afirma mis pasos en tu camino y dame perseverancia.',
    audioSrc: './audio/cinco-llagas/llaga-2.ogg',
  },
  {
    index: 2,
    id: 'llaga-3',
    romano: 'III',
    numero: 'Tercera Llaga',
    titulo: 'La de la mano izquierda',
    tituloCorto: 'Mano izquierda',
    lema: 'Misericordia · Confianza en el juicio',
    oracionTradicional:
      'Jesús mío crucificado, adoro devotamente la llaga de tu mano izquierda. Señor, por el dolor que en ella sentiste, y por la sangre preciosa que por ella derramaste, concédeme la gracia de que no me encuentre a tu izquierda en medio de los réprobos en el día del juicio final.',
    baseTresDias:
      'Jesús mío crucificado, adoro devotamente la llaga dolorosa de tu mano izquierda. Por el dolor que en ella sentiste y por la sangre que derramaste,',
    dias: {
      dia1: 'no permitas que me encuentre a tu izquierda con los réprobos en el día del juicio final.',
      dia2: 'bendice a los pueblos que sufren víctimas de dictaduras y opresiones, a los que se les niegan a veces los derechos más fundamentales, y dales la verdadera libertad.',
      dia3: 'bendice a los que viven en especiales peligros y tentaciones, y ayúdales para que no caigan.',
    },
    escritura: {
      cita: 'Isaías 49, 16',
      texto: '«Míralo: en las palmas de mis manos te llevo tatuada.»',
    },
    simbolismo:
      'Las manos de Cristo sanaron leprosos, partieron el pan y levantaron a los caídos; en la cruz permanecen abiertas de par en par, incapaces de cerrarse en un puño. La llaga de la mano izquierda despierta una santa humildad: reconocemos nuestra fragilidad y confiamos no en nuestros méritos, sino en las heridas de Aquel que nos lleva grabados en sus palmas.',
    sanPablo: {
      texto: '«Quien permanece en su nada y confía en Dios, no será engañado.»',
      fuente: 'San Pablo de la Cruz · Cartas a los Laicos (I)',
    },
    jaculatoriaSilencio: 'En tus manos abiertas encomiendo mi fragilidad y mi esperanza.',
    audioSrc: './audio/cinco-llagas/llaga-3.ogg',
  },
  {
    index: 3,
    id: 'llaga-4',
    romano: 'IV',
    numero: 'Cuarta Llaga',
    titulo: 'La de la mano derecha',
    tituloCorto: 'Mano derecha',
    lema: 'Bendición · Entrega creadora',
    oracionTradicional:
      'Jesús mío crucificado, adoro devotamente la llaga de tu mano derecha. Señor, por el dolor que en ella sentiste, y por la sangre preciosa que por ella derramaste, concédeme la gracia de bendecir mi alma y conducirla a tu reino celestial.',
    baseTresDias:
      'Jesús mío crucificado, adoro devotamente la llaga dolorosa de tu mano derecha. Por el dolor que en ella sentiste y por la sangre que derramaste,',
    dias: {
      dia1: 'bendice mi alma y condúcela a tu reino.',
      dia2: 'haz que las grandes potencias sientan la responsabilidad de fomentar la paz y ayudar a los demás pueblos.',
      dia3: 'te pedimos que a nuestros hermanos difuntos les concedas el premio y la felicidad eterna del cielo.',
    },
    escritura: {
      cita: 'Lucas 24, 39–40 · 50',
      texto: '«Mirad mis manos y mis pies: soy yo en persona… Y levantando las manos, los bendijo.»',
    },
    simbolismo:
      'La diestra del Señor es signo bíblico de bendición, fuerza salvadora y acogida en el Reino. Incluso después de la Resurrección, Jesús conserva gloriosas las señales de los clavos en sus manos para mostrar que su amor no borra la historia de su entrega: desde esa mano herida sigue bendiciendo al mundo y conduciendo nuestras obras hacia el bien.',
    sanPablo: {
      texto: '«La paz del corazón es reposo en Dios.»',
      fuente: 'San Pablo de la Cruz · Cartas a los Laicos (I)',
    },
    jaculatoriaSilencio: 'Bendice mi vida, Señor, y haz de mis manos instrumento de tu paz.',
    audioSrc: './audio/cinco-llagas/llaga-4.ogg',
  },
  {
    index: 4,
    id: 'llaga-5',
    romano: 'V',
    numero: 'Quinta Llaga',
    titulo: 'La del sagrado costado',
    tituloCorto: 'Costado',
    lema: 'Fuente del Amor · Oratorio del Corazón',
    oracionTradicional:
      'Jesús mío crucificado, adoro devotamente la llaga sagrada de tu costado. Señor, por la sangre preciosa que de ella derramaste, enciende en mi corazón el fuego de tu amor y concédeme la gracia de perseverar amándote por toda la eternidad.',
    baseTresDias:
      'Jesús mío crucificado, adoro devotamente la llaga sagrada de tu costado. Por la sangre que derramó,',
    dias: {
      dia1: 'enciende en mi corazón el fuego de tu amor, y concédeme la gracia de amarte por toda la eternidad.',
      dia2: 'concédenos que la humanidad se convierta en la gran familia de Dios, en la que todos los hombres nos amemos como hermanos.',
      dia3: 'concédenos que todos los cristianos, según tu gran deseo, estemos unidos en la fe y en el amor.',
    },
    escritura: {
      cita: 'Juan 19, 34 · Zacarías 12, 10',
      texto: '«Uno de los soldados le atravesó el costado con una lanza, y al instante salió sangre y agua.» · «Mirarán al que traspasaron.»',
    },
    simbolismo:
      'La llaga del costado es la puerta abierta del Corazón de Cristo: de ella brotan la sangre y el agua, fuentes de la Eucaristía, del Bautismo y de la Iglesia naciente. En la espiritualidad de San Pablo de la Cruz, esta herida es el refugio donde el alma descansa, aprende el silencio de fe y descubre que «la Pasión de Jesús es la obra más grande y estupenda del amor de Dios».',
    sanPablo: {
      texto: '«Hacer del propio corazón un oratorio para el Crucificado.»',
      fuente: 'San Pablo de la Cruz · Cartas a los Laicos (II)',
    },
    jaculatoriaSilencio: 'Corazón traspasado de Jesús, enciende en mí el fuego de tu amor.',
    audioSrc: './audio/cinco-llagas/llaga-5.ogg',
  },
];

export const CORONA_META = {
  titulo: 'Corona de las Cinco Llagas',
  subtitulo: 'Devoción propia de la Congregación de la Pasión',
  rubricaContemplativa:
    '«La oración vocal ha de ir siempre acompañada y animada por la meditación; conviene rezar delante de un crucifijo que te inspire devoción, o tenerlo contigo, contemplarlo y besar la llaga correspondiente.» — P. Pablo García, C.P., «Nuestra» Pasión.',
  inicio: {
    tradicional: [
      { rol: 'P.', texto: 'Dios mío, ven en mi ayuda.' },
      { rol: 'R.', texto: 'Señor, date prisa en socorrerme.' },
      { rol: 'Rúbrica', texto: 'Gloria al Padre… y estrofa inicial.' },
    ],
    tresDias: [
      { rol: 'V.', texto: 'Dios mío, ven en mi auxilio.' },
      { rol: 'R.', texto: 'Señor, date prisa en socorrerme.' },
    ],
  },
  cierre: {
    tradicional: {
      titulo: 'Oración a la Virgen Dolorosa',
      texto:
        'Virgen María, cuyo corazón fue desgarrado de dolor por las llagas de tu Hijo, dígnate aceptar este pequeño recuerdo de sus sufrimientos y de los que también tú padeciste. Ofrece a Jesús este homenaje y haz que por tu intercesión escuche nuestras oraciones.',
      rubrica: 'Tres Avemarías y jaculatoria pasionista.',
    },
    tresDias: {
      titulo: 'A la Madre Dolorosa',
      texto:
        '¡Oh Madre afligida, oh corazón virginal desgarrado por las llagas de tu Hijo! Dígnate admitir este pequeño recuerdo de sus sufrimientos, en unión con los que tú misma has padecido. Ofrece este homenaje a Jesús y, por tu santa intercesión, haz que reciba mis oraciones.',
      rubrica: 'Tres Avemarías y jaculatoria pasionista.',
    },
  },
  diasEtiquetas: [
    { id: 'dia1', nombre: 'Día 1.º · Personal' },
    { id: 'dia2', nombre: 'Día 2.º · Social y universal' },
    { id: 'dia3', nombre: 'Día 3.º · Moral y religioso' },
  ],
};

/**
 * Construye el guion completo sincronizable paso a paso entre audio, cuentas y cámara 3D.
 */
export function buildCincoLlagasScript({ variante = 'tradicional', dia = 'dia1', silencioSec = 15 } = {}) {
  const isTrad = variante === 'tradicional';
  const steps = [];

  // 1. Apertura
  steps.push({
    id: 'inicio-invocacion',
    phase: 'inicio',
    cameraTarget: 'intro',
    woundIndex: -1,
    kicker: 'Inicio de la Corona',
    title: 'Invocación inicial',
    text: isTrad
      ? 'Dios mío, ven en mi ayuda. Señor, date prisa en socorrerme.'
      : 'Dios mío, ven en mi auxilio. Señor, date prisa en socorrerme.',
    audioSrc: isTrad ? './audio/cinco-llagas/inicio.ogg' : null,
    pauseMs: 500,
  });

  if (isTrad) {
    steps.push({
      id: 'inicio-gloria',
      phase: 'inicio',
      cameraTarget: 'intro',
      woundIndex: -1,
      kicker: 'Inicio · Gloria',
      title: 'Gloria al Padre',
      text: COMMON_PRAYERS.gloria,
      audioSrc: './audio/comunes/gloria.ogg',
      pauseMs: 450,
    });
  }

  steps.push({
    id: 'inicio-estrofa',
    phase: 'inicio',
    cameraTarget: 'intro',
    woundIndex: -1,
    kicker: 'Inicio · Estrofa',
    title: 'A la Madre Dolorosa',
    text: ESTROFA_LLAGAS.texto,
    versos: ESTROFA_LLAGAS.versos,
    audioSrc: './audio/cinco-llagas/estrofa.ogg',
    pauseMs: 800,
    chimeAfter: true,
  });

  // 2. Las Cinco Llagas
  LLAGAS_PROFUNDIZACION.forEach((llaga, mIdx) => {
    const oracion = isTrad
      ? llaga.oracionTradicional
      : `${llaga.baseTresDias} ${llaga.dias[dia] || llaga.dias.dia1}`;

    steps.push({
      id: `llaga-${mIdx + 1}-oracion`,
      phase: 'llaga',
      cameraTarget: llaga.id,
      woundIndex: mIdx,
      kicker: `${llaga.numero} · ${llaga.lema}`,
      title: llaga.titulo,
      text: oracion,
      audioSrc: isTrad ? llaga.audioSrc : null,
      pauseMs: 700,
      silenceAfterSec: silencioSec,
      silencePrompt: llaga.jaculatoriaSilencio,
      silenceQuote: llaga.escritura.texto,
      silenceQuoteRef: llaga.escritura.cita,
    });

    // 5 Glorias
    for (let g = 1; g <= 5; g++) {
      steps.push({
        id: `llaga-${mIdx + 1}-gloria-${g}`,
        phase: 'cuenta',
        cameraTarget: llaga.id,
        woundIndex: mIdx,
        beadId: `m${mIdx}_g${g}`,
        beadKind: 'gloria',
        beadNum: g,
        kicker: `${llaga.numero} · Gloria ${g} de 5`,
        title: llaga.titulo,
        text: COMMON_PRAYERS.gloria,
        audioSrc: './audio/comunes/gloria.ogg',
        pauseMs: 360,
      });
    }

    // 1 Avemaría
    steps.push({
      id: `llaga-${mIdx + 1}-avemaria`,
      phase: 'cuenta',
      cameraTarget: llaga.id,
      woundIndex: mIdx,
      beadId: `m${mIdx}_am`,
      beadKind: 'avemaria',
      beadNum: 1,
      kicker: `${llaga.numero} · Avemaría`,
      title: llaga.titulo,
      text: COMMON_PRAYERS.avemaria,
      audioSrc: './audio/comunes/avemaria.ogg',
      pauseMs: 480,
    });

    // Estrofa final de la llaga
    steps.push({
      id: `llaga-${mIdx + 1}-estrofa`,
      phase: 'estrofa',
      cameraTarget: llaga.id,
      woundIndex: mIdx,
      kicker: `${llaga.numero} · Estrofa`,
      title: llaga.titulo,
      text: ESTROFA_LLAGAS.texto,
      versos: ESTROFA_LLAGAS.versos,
      audioSrc: './audio/cinco-llagas/estrofa.ogg',
      pauseMs: 900,
      chimeAfter: true,
    });
  });

  // 3. Conclusión a la Virgen Dolorosa
  const cierreData = isTrad ? CORONA_META.cierre.tradicional : CORONA_META.cierre.tresDias;
  steps.push({
    id: 'cierre-oracion',
    phase: 'cierre',
    cameraTarget: 'cierre',
    woundIndex: -1,
    kicker: 'Conclusión',
    title: cierreData.titulo,
    text: cierreData.texto,
    audioSrc: isTrad ? './audio/cinco-llagas/cierre.ogg' : null,
    pauseMs: 650,
  });

  for (let i = 1; i <= 3; i++) {
    steps.push({
      id: `cierre-avemaria-${i}`,
      phase: 'cierre-cuenta',
      cameraTarget: 'cierre',
      woundIndex: -1,
      beadId: `cierre_am${i}`,
      beadKind: 'cierre',
      beadNum: i,
      kicker: `Conclusión · Avemaría ${i} de 3`,
      title: cierreData.titulo,
      text: COMMON_PRAYERS.avemaria,
      audioSrc: './audio/comunes/avemaria.ogg',
      pauseMs: 420,
    });
  }

  steps.push({
    id: 'cierre-jaculatoria',
    phase: 'cierre-final',
    cameraTarget: 'cierre',
    woundIndex: -1,
    kicker: 'Jaculatoria Pasionista',
    title: 'Memoria de la Pasión',
    text: COMMON_PRAYERS.jaculatoriaPasionista,
    audioSrc: './audio/comunes/jaculatoria-pasionista.ogg',
    pauseMs: 700,
    chimeAfter: true,
  });

  return steps;
}
