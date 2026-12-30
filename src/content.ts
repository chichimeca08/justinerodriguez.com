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

export interface Project {
  id: string;
  title: string;
  originalTitle?: string;
  category: L;
  role: L;
  kind: L; // what sort of work it was: never implies a client that was not one
  summary: L[];
  credits: { name: string; role: L }[];
  image: { src: string; width: number; height: number; alt: L };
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
        en: "I'm a Senior Storyteller who trusts intuition as much as insights. I don't pitch ideas I can't defend; every concept I present has a reason to exist. I solve problems, not just briefs. Oh, and I always say thanks to AI.",
        es: "Soy una Storyteller Senior que confía en la intuición tanto como en los insights. No presento ideas que no pueda defender; cada concepto que presento tiene una razón de ser. Resuelvo problemas, no solo briefs. Ah, y siempre le doy las gracias a la IA.",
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
        src: "/img/art-of-waiting.webp",
        width: 768,
        height: 593,
        alt: {
          en: "Key art: an illustrated waiting room seen from above, with a street display reading El Arte de la Espera and a Young Lions Digital Gold badge.",
          es: "Arte principal: una sala de espera ilustrada vista desde arriba, con un mupi que dice El Arte de la Espera y una insignia Young Lions Digital Gold.",
        },
      },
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
        src: "/img/love-language-lessons.webp",
        width: 768,
        height: 432,
        alt: {
          en: "Campaign board: The Dustin Takeover, a cartoon character with Down syndrome taking over the app's brand for a week.",
          es: "Lámina de campaña: The Dustin Takeover, un personaje con síndrome de Down que toma la marca de la app durante una semana.",
        },
      },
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
        src: "/img/factory-of-emotions.webp",
        width: 768,
        height: 768,
        alt: {
          en: "A blushing cartoon face with curly hair on a coral background, a frame from the animation.",
          es: "Una cara de caricatura sonrojada, con pelo rizado, sobre fondo coral: un cuadro de la animación.",
        },
      },
      todo: { en: "The film itself. The file exists; it is not on the site yet.", es: "El video. El archivo existe; todavía no está en el sitio." },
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
