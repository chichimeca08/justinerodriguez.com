// The one data file. The plain page and the 3D scene both read it.
// Every fact here comes from Justine's own site, résumé or LinkedIn export.
// Nothing is invented: a gap is a `todo`, and it shows on the page.
// Spanish strings marked (tr) were translated for this site and need her review.

export type Lang = "en" | "es";
export type L = Record<Lang, string>;
const same = (s: string): L => ({ en: s, es: s });

export interface Award {
  id: string;
  show: string; // festival, as she writes it
  year: string;
  medal: "gold" | "silver" | "bronze" | "shortlist" | "winner";
  category: L;
  work: string; // title of the piece, left in its original language
  project?: string; // id of a project on this site
  todo?: L;
}

export interface Picture {
  src: string;
  width: number;
  height: number;
  alt: L;
}

export interface Project {
  id: string;
  title: string;
  originalTitle?: string;
  category: L;
  role: L;
  kind: L; // what sort of work it was: never implies a client that was not one
  brief?: L; // the brief, as her own case board states it
  summary: L[];
  result?: L; // what happened, in her résumé's words
  credits: { name: string; role: L }[];
  image: Picture; // the lead picture
  gallery: Picture[]; // the rest of the case
  clip?: { src: string; poster: string; label: L }; // a short silent loop cut from her film
  video?: { url: string; label: L };
  todo?: L;
}

export interface Job {
  id: string;
  employer: string;
  title: L;
  years: string;
  place: string;
  notes: L[];
}

export interface Content {
  person: {
    name: string;
    role: L;
    line: L; // the home line from her current site
    creed: L[]; // how she works, from her résumé
    signoff: L; // the closing line of her résumé
    about: L[];
    current: { title: L; employer: string };
    portrait: { src: string; width: number; height: number; alt: L };
  };
  projects: Project[];
  awards: Award[];
  jobs: Job[];
  education: { school: string; what: L }[];
  links: { id: string; label: string; handle: string; url: string }[];
}

export const content: Content = {
  person: {
    name: "Justine Rodriguez",
    role: same("Copywriter"),
    line: same("I'm here to show you Honest Work."),
    creed: [
      { en: "I don't pitch ideas I can't defend.", es: "No presento ideas que no pueda defender." },
      { en: "Every concept I present has a reason to exist.", es: "Cada concepto que presento tiene una razón de ser." },
      { en: "I solve problems, not just briefs.", es: "Resuelvo problemas, no solo briefs." },
    ],
    signoff: { en: "Let's make it real.", es: "Hagámoslo real." }, // (tr)
    about: [
      {
        en: "Copywriting is my jam. I started my career as an art director and in the meantime, fell in love with words.",
        es: "El copywriting es lo mío. Empecé mi carrera como directora de arte y, en el camino, me enamoré de las palabras.",
      },
      {
        en: "I'm the girl that journals, likes to write direct to paper, and also doodles things people actually understand.",
        es: "Soy la que lleva un diario, la que prefiere escribir directo en papel, y la que hace garabatos que la gente sí entiende.",
      },
      {
        en: "I'm a Senior Storyteller who trusts intuition as much as insights. With a strong art direction background (and still designing), I now lead creatively as a copywriter. Oh, and I always say thanks to AI.",
        es: "Soy una Storyteller Senior que confía en la intuición tanto como en los insights. Con una base fuerte en dirección de arte (y todavía diseñando), hoy lidero creativamente como copywriter. Ah, y siempre le doy las gracias a la IA.",
      },
    ],
    current: { title: same("Storyteller Sr."), employer: "Pagés BBDO" },
    portrait: {
      src: "/img/justine.webp",
      width: 240,
      height: 300,
      alt: { en: "Justine Rodriguez, portrait on a black background.", es: "Justine Rodriguez, retrato sobre fondo negro." },
    },
  },

  projects: [
    {
      id: "moverse-es-la-meta",
      title: "Moverse es la Meta",
      category: { en: "Advertising", es: "Publicidad" },
      role: same("Storyteller Sr."),
      kind: { en: "Campaign for the Claro Half Marathon 2026, at Pagés BBDO", es: "Campaña del Medio Maratón Claro 2026, en Pagés BBDO" },
      brief: {
        en: "Develop the campaign for the Claro Half Marathon, to keep strengthening its position as the biggest race in the country and reach 6,200 participants.",
        es: "Desarrollar la campaña de Medio Maratón Claro, con el objetivo de continuar reforzando su posicionamiento como la carrera más grande del país y alcanzar una participación de 6,200 personas.",
      },
      summary: [],
      result: {
        en: "Sold out a month early, turning #MoverseEsLaMeta into a cultural hit.",
        es: "Se agotó un mes antes, y #MoverseEsLaMeta se volvió un fenómeno cultural.",
      },
      credits: [{ name: "Justine Rodríguez", role: same("Storyteller Sr.") }],
      image: { src: "/img/work/moverse-1.webp", width: 1100, height: 1403, alt: { en: "Key visual: Moverse es la meta, over runners leaving the start line at night.", es: "Visual principal: Moverse es la meta, sobre corredores saliendo de la meta de noche." } },
      gallery: [
        { src: "/img/work/moverse-2.webp", width: 1100, height: 1837, alt: { en: "Key visuals: race posters with runners in red, for 5K, 10K and 21K.", es: "Visuales clave: afiches de la carrera con corredores de rojo, para 5K, 10K y 21K." } },
        { src: "/img/work/moverse-3.webp", width: 1100, height: 1948, alt: { en: "The kit: red race shirts for 5K, 10K and 21K.", es: "El kit: camisetas rojas de carrera para 5K, 10K y 21K." } },
        { src: "/img/work/moverse-4.webp", width: 1100, height: 1948, alt: { en: "The kit: bag, lanyards and finisher medals.", es: "El kit: bolso, lanyards y medallas de finalista." } },
      ],
      clip: { src: "/clips/moverse.mp4", poster: "/clips/moverse.webp", label: { en: "A silent cut from the campaign film.", es: "Un corte sin sonido del video de campaña." } },
      todo: { en: "The idea, in her words, and the team credits.", es: "La idea, en sus palabras, y los créditos del equipo." },
    },
    {
      id: "art-of-waiting",
      title: "Art of Waiting",
      originalTitle: "El Arte de la Espera",
      category: { en: "Advertising", es: "Publicidad" },
      role: same("Copywriter"),
      kind: { en: "Young Lions competition entry", es: "Pieza para la competencia Young Lions" },
      summary: [
        {
          en: "Puntos GOB are one-stop offices where Dominicans can handle paperwork for many government institutions. But the offices have so little visibility that people don't know they exist, and keep running their errands the old way.",
          es: "Los puntos GOB, son oficinas centralizadas para realizar diversos trámites de diferentes instituciones gubernamentales. Sin embargo, la falta de visibilidad de estas oficinas, hacen que los dominicanos no conozcan su existencia y por lo tanto continúen haciendo sus diligencias de forma tradicional.",
        },
      ],
      credits: [
        { name: "Justine Rodríguez", role: same("Copywriter") },
        { name: "Julio Rodríguez", role: same("Motion") },
      ],
      image: {
        src: "/img/work/waiting-1.webp",
        width: 1600,
        height: 835,
        alt: {
          en: "Title card: El Arte de la Espera, lettered over a dim gallery wall of classical paintings.",
          es: "Título: El Arte de la Espera, rotulado sobre una pared de galería en penumbra con pinturas clásicas.",
        },
      },
      gallery: [
        { src: "/img/work/waiting-2.webp", width: 600, height: 600, alt: { en: "Two takes on the Mona Lisa: worn out from going in circles, and smiling with every document in one place.", es: "Dos versiones de la Mona Lisa: agotada de dar mil vueltas, y sonriendo con todo en un solo lugar." } },
        { src: "/img/work/waiting-3.webp", width: 600, height: 600, alt: { en: "Two takes on a Van Gogh self-portrait: waiting in rush-hour queues, and done in one go.", es: "Dos versiones de un autorretrato de Van Gogh: esperando en filas en hora pico, y resuelto de una vez." } },
        { src: "/img/work/waiting-4.webp", width: 600, height: 600, alt: { en: "Two takes on a classical portrait: no time during work hours, and relieved by evening opening hours.", es: "Dos versiones de un retrato clásico: sin tiempo en horario de trabajo, y aliviada con los horarios nocturnos." } },
      ],
      video: { url: "https://vimeo.com/1188503531", label: { en: "Watch the case on Vimeo", es: "Ver el caso en Vimeo" } },
    },
    {
      id: "love-language-lessons",
      title: "Love Language Lessons",
      category: { en: "Advertising", es: "Publicidad" },
      role: { en: "Copywriter and designer", es: "Copywriter y diseñadora" },
      kind: { en: "Student concept campaign for Duolingo", es: "Campaña conceptual estudiantil para Duolingo" },
      summary: [
        {
          en: "Bringing parents and children with Down Syndrome together to talk about sex, love, and relationships, without taboos, in a fun and accessible way.",
          es: "Unir a padres e hijos con síndrome de Down para hablar de sexo, amor y relaciones, sin tabúes, de una forma divertida y accesible.",
        },
        {
          en: "Sex is one of the most avoided topics when it comes to the Down Syndrome community. Parents often feel unprepared, uncomfortable, or even afraid to talk about relationships and sexuality, which leaves young people navigating this space without the support and clarity they deserve.",
          es: "El sexo es uno de los temas más evitados cuando se trata de la comunidad con síndrome de Down. Los padres suelen sentirse poco preparados, incómodos o incluso con miedo de hablar de relaciones y sexualidad, y eso deja a los jóvenes sin el apoyo y la claridad que merecen.",
        },
      ],
      credits: [
        { name: "Justine Rodríguez", role: { en: "Copywriter and designer", es: "Copywriter y diseñadora" } },
        { name: "Jimmy Jimenez", role: { en: "Copywriter and designer", es: "Copywriter y diseñador" } },
        { name: "Javiel Matos", role: same("Motion graphics") },
        { name: "Franklin Valdez", role: same("Motion graphics") },
        { name: "Pedro Luis Arias", role: same("Motion graphics") },
      ],
      image: {
        src: "/img/work/lll-1.webp",
        width: 1600,
        height: 900,
        alt: {
          en: "Out-of-home board: a billboard reading The most important language you'll ever learn: Boundaries.",
          es: "Lámina de exteriores: una valla que dice The most important language you'll ever learn: Boundaries.",
        },
      },
      gallery: [
        { src: "/img/work/lll-2.webp", width: 1600, height: 900, alt: { en: "Campaign board: The Dustin Takeover, a cartoon character with Down syndrome taking over the app's brand for a week.", es: "Lámina de campaña: The Dustin Takeover, un personaje con síndrome de Down que toma la marca de la app durante una semana." } },
        { src: "/img/work/lll-3.webp", width: 1600, height: 900, alt: { en: "Campaign board: The Journey, lessons by level that adapt to the child's age.", es: "Lámina de campaña: The Journey, lecciones por nivel que se adaptan a la edad." } },
        { src: "/img/work/lll-4.webp", width: 1600, height: 900, alt: { en: "Campaign board: 2-Player mode Flashcards, for parents and kids to practise together.", es: "Lámina de campaña: 2-Player mode Flashcards, para que padres e hijos practiquen juntos." } },
      ],
      video: {
        url: "https://www.youtube.com/watch?v=AZT47spB1gc",
        label: { en: "Watch the case on YouTube", es: "Ver el caso en YouTube" },
      },
    },
    {
      id: "factory-of-emotions",
      title: "Factory of Emotions",
      originalTitle: "Fábrica de las Emociones",
      category: { en: "2D animation", es: "Animación 2D" },
      role: { en: "Creative director", es: "Directora creativa" },
      kind: { en: "Class project", es: "Proyecto de clase" },
      summary: [
        {
          en: "The various emotional states are caused by the release of neurotransmitters or hormones, which then turn these emotions into feelings and finally into language. That's why we wanted to create a video that explained this with a little of our imagination, and 'The Factory Of Emotions' animation was born.",
          es: "Los distintos estados emocionales nacen de la liberación de neurotransmisores u hormonas, que convierten esas emociones en sentimientos y, al final, en lenguaje. Por eso quisimos crear un video que lo explicara con un poco de nuestra imaginación, y así nació la animación 'La Fábrica de las Emociones'.",
        },
      ],
      credits: [
        { name: "Justine R.", role: { en: "Creative director", es: "Directora creativa" } },
        { name: "Leonardo Ariel", role: { en: "Art director", es: "Director de arte" } },
      ],
      image: {
        src: "/img/work/factory-1.webp",
        width: 1600,
        height: 900,
        alt: {
          en: "A frame from the animation: the factory floor, with a neon sign reading Fábrica de Emociones.",
          es: "Un cuadro de la animación: el piso de la fábrica, con un letrero de neón que dice Fábrica de Emociones.",
        },
      },
      gallery: [
        { src: "/img/work/factory-2.webp", width: 1200, height: 675, alt: { en: "A frame: a blushing cartoon face with curly hair on a coral background.", es: "Un cuadro: una cara de caricatura sonrojada, con pelo rizado, sobre fondo coral." } },
        { src: "/img/work/factory-3.webp", width: 1200, height: 675, alt: { en: "A frame: a gumball machine labelled Hormona Machine.", es: "Un cuadro: una máquina de chicles con la etiqueta Hormona Machine." } },
        { src: "/img/work/factory-4.webp", width: 1200, height: 675, alt: { en: "A frame: jars of green and pink liquid beside a robot arm on a conveyor belt.", es: "Un cuadro: frascos de líquido verde y rosa junto a un brazo robótico sobre una cinta." } },
        { src: "/img/work/factory-5.webp", width: 1600, height: 745, alt: { en: "The audiovisual script with hand-drawn storyboard frames.", es: "El guion audiovisual con los cuadros del storyboard dibujados a mano." } },
      ],
      clip: { src: "/clips/factory.mp4", poster: "/clips/factory.webp", label: { en: "A silent cut from the film.", es: "Un corte sin sonido del video." } },
      todo: { en: "The full film, with sound.", es: "El video completo, con sonido." },
    },
  ],

  // Order: newest first. Wording follows her résumé.
  awards: [
    {
      id: "clio-health-2025",
      show: "Clio Health Awards",
      year: "2025",
      medal: "silver",
      category: { en: "Student, Digital Innovation", es: "Estudiantes, Innovación Digital" },
      work: "Love Language Lessons",
      project: "love-language-lessons",
    },
    {
      id: "young-lions-2024",
      show: "Cannes Lions Dominicana",
      year: "2024",
      medal: "gold",
      category: same("Young Lions Digital"),
      work: "The Art of Waiting",
      project: "art-of-waiting",
    },
    {
      id: "fiap",
      show: "FIAP Awards",
      year: "",
      medal: "bronze",
      category: same(""),
      work: "Love Language Lessons",
      project: "love-language-lessons",
      todo: { en: "Year and category.", es: "Año y categoría." },
    },
    {
      id: "la-vara-2023",
      show: "La Vara",
      year: "2023",
      medal: "silver",
      category: { en: "Student category", es: "Categoría estudiantil" },
      work: "Baraja El Vape",
    },
    {
      id: "clio-2022",
      show: "Clio Awards",
      year: "2022",
      medal: "shortlist",
      category: same("Emerging Creatives"),
      work: "Prime Video: Watch for Good",
    },
    {
      id: "young-lions-design-2022",
      show: "Cannes Lions Dominicana",
      year: "2022",
      medal: "silver",
      category: same("Young Lions Design"),
      work: "Cervecería Presidente: Ecolmado",
    },
    {
      id: "young-lions-digital-2022",
      show: "Cannes Lions Dominicana",
      year: "2022",
      medal: "silver",
      category: same("Young Lions Digital"),
      work: "Scotiabank: Scot",
    },
    {
      id: "challenge-popular-2021",
      show: "Challenge Popular",
      year: "2021",
      medal: "gold",
      category: { en: "Innovation", es: "Innovación" },
      work: "PopularFeed",
    },
    {
      id: "mercadexpo-2021",
      show: "Mercadexpo (UNIBE)",
      year: "2021",
      medal: "gold",
      category: { en: "Event branding, design and campaign contest", es: "Branding de evento, concurso de diseño y campaña" },
      work: "Five Senses",
      todo: { en: "Confirm the title of the piece.", es: "Confirmar el título de la pieza." },
    },
    {
      id: "desafine-2019",
      show: "Desafine Creativo (ITLA)",
      year: "2019",
      medal: "gold",
      category: { en: "24-hour challenge, commercial campaign", es: "Reto de 24 horas, campaña comercial" },
      work: "",
    },
    {
      id: "best-of-class",
      show: "Best Project of the Class",
      year: "",
      medal: "winner",
      category: same(""),
      work: "Factory of Emotions",
      project: "factory-of-emotions",
      todo: { en: "School and year.", es: "Escuela y año." },
    },
  ],

  // From her LinkedIn export. One line each, in her words.
  jobs: [
    {
      id: "pages-bbdo",
      employer: "Pagés BBDO",
      title: same("Storyteller Sr."),
      years: "2024 –",
      place: "Santo Domingo",
      notes: [
        {
          en: "Leads creative campaigns for Claro, from 360 campaigns to tactical product launches.",
          es: "Lidera campañas creativas para Claro, desde campañas 360 hasta lanzamientos tácticos de producto.",
        },
        {
          en: "Sold out Claro's Half Marathon 2026 a month before race day by turning #MoverseEsLaMeta into a cultural movement.",
          es: "Agotó las inscripciones del Medio Maratón Claro 2026 un mes antes de la carrera al convertir #MoverseEsLaMeta en un movimiento cultural.",
        },
      ],
    },
    {
      id: "ogilvy",
      employer: "Ogilvy República Dominicana",
      title: { en: "Art Director", es: "Directora de arte" },
      years: "2024",
      place: "Santo Domingo",
      notes: [
        {
          en: "Art direction for Presidente across digital and social media campaigns.",
          es: "Dirección de arte para Presidente en campañas digitales y de redes sociales.",
        },
      ],
    },
    {
      id: "tbwa-raad",
      employer: "TBWA\\Raad",
      title: { en: "Junior Art Director", es: "Directora de arte junior" },
      years: "2024",
      place: "Dubai",
      notes: [
        {
          en: "Developed a campaign concept for NEOM: \"Experience #Unedited at NEOM\".",
          es: "Desarrolló un concepto de campaña para NEOM: \"Experience #Unedited at NEOM\".",
        },
      ],
    },
    {
      id: "joan",
      employer: "JOAN Creative",
      title: { en: "Junior Art Director", es: "Directora de arte junior" },
      years: "2023 – 2024",
      place: "New York",
      notes: [
        {
          en: "Graphic systems for Zumba, Frontier and CityFurniture pitch decks; animations, GIFs and decks for Joan Studios.",
          es: "Sistemas gráficos para pitch decks de Zumba, Frontier y CityFurniture; animaciones, GIFs y presentaciones para Joan Studios.",
        },
      ],
    },
    {
      id: "capital-dbg",
      employer: "Capital DBG",
      title: { en: "Junior Art Director", es: "Directora de arte junior" },
      years: "2021 – 2023",
      place: "Santo Domingo",
      notes: [
        {
          en: "Art direction and photography for \"Los Dominicanos Somos el Final\", Altice's brand campaign, across OOH and digital.",
          es: "Dirección de arte y fotografía para \"Los Dominicanos Somos el Final\", la campaña de marca de Altice, en exteriores y digital.",
        },
        {
          en: "Pitched the winning concept for a parental leave campaign that drove national conversation.",
          es: "Presentó el concepto ganador de una campaña sobre licencia parental que generó conversación nacional.",
        },
      ],
    },
    {
      id: "grupo-tarrazo",
      employer: "Grupo Tarrazo",
      title: { en: "Graphic Designer", es: "Diseñadora gráfica" },
      years: "2021",
      place: "Santo Domingo",
      notes: [
        {
          en: "Lead designer and motion animator for Domino's Pizza, Trojan, Comunidad de Belleza and NYX Cosmetics.",
          es: "Diseñadora principal y animadora para Domino's Pizza, Trojan, Comunidad de Belleza y NYX Cosmetics.",
        },
      ],
    },
    {
      id: "globein",
      employer: "GlobeIn",
      title: { en: "Motion Graphic Designer", es: "Diseñadora de motion graphics" },
      years: "2020",
      place: "San Francisco",
      notes: [
        {
          en: "Wrote scripts, designed visuals and animated ad videos for the Artisan Box subscription.",
          es: "Escribió guiones, diseñó visuales y animó videos publicitarios para la suscripción Artisan Box.",
        },
      ],
    },
    {
      id: "gniall",
      employer: "GniALL",
      title: { en: "Junior Graphic Designer", es: "Diseñadora gráfica junior" },
      years: "2020",
      place: "Santo Domingo",
      notes: [],
    },
  ],

  // Years left off: her résumé and LinkedIn disagree on them.
  education: [
    { school: "Miami Ad School Punta Cana", what: { en: "Portfolio program, art direction", es: "Programa de portafolio, dirección de arte" } },
    { school: "Universidad Iberoamericana (UNIBE)", what: { en: "Bachelor's degree, advertising", es: "Licenciatura en publicidad" } },
    { school: "ITLA", what: { en: "Associate's degree, multimedia", es: "Tecnólogo en multimedia" } },
  ],

  links: [
    { id: "linkedin", label: "LinkedIn", handle: "justine-rodriguez", url: "https://www.linkedin.com/in/justine-rodriguez" },
    { id: "instagram", label: "Instagram", handle: "@justinerodb", url: "https://www.instagram.com/justinerodb/" },
    { id: "email", label: "Email", handle: "justinajustinar@gmail.com", url: "mailto:justinajustinar@gmail.com" },
  ],
};
