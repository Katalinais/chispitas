/* =====================================================================
   data.js — ALL the editable content of the page lives here.
   ---------------------------------------------------------------------
   • Edit the text between quotes. Keep commas and quotes intact.
   • Anything in [BRACKETS] is a placeholder: replace it.
   • An empty list ( [] ) hides its section automatically.
   • File paths are relative to index.html (e.g. "img/photo1.jpg").
   • Page text is in Spanish on purpose: it is written for her.
   ===================================================================== */

const CONFIG = {
  herName: "Chispitas",
  myName: "Kata",
  herNickname: "Quesito",
  metOn: "2025-08-07T16:00",          // YYYY-MM-DD, optionally with time: "2025-08-07T16:00"
  heroTitle: "Una ruta hecha de canciones",
  heroSubtitle: "Cada una me recuerda a ti. Acompáñame hasta la cumbre.",
  // Note at the start of the trail explaining what the route is.
  routeIntro: "Este camino está hecho con todas las canciones que, en los diferentes momentos de nuestra historia, me hicieron pensar en ti. Cada campamento es una de ellas: lo que estaba pasando en ese momento, la frase que no me podía sacar de la cabeza y por qué me recuerda a ti. Súbelo sin prisa, que vamos juntas hasta la cumbre.",
  summitAltitude: "5.200 m",               // altitude shown at the summit on the altimeter
  finalMessage: "Llegaste hasta la cima como siempre, amor mío. Y si hay algo que quiero que te lleves de aquí, es que, sin importar cuántas montañas nos queden por escalar, no se me ocurre alguien con quien quisiera recorrerlas más que contigo.",
  // Secret message shown after finding the 5 little spiders.
  spiderSecretMessage: "¡Lo lograste! Sabía que tarde o temprano encontrarías hasta el último rinconcito de esta página. Parece que tu sentido arácnido es real, pero hay algo que espero que nunca dejes de encontrar: todas las pequeñas formas en las que te puedo amar. ",
  // Initials inside the constellation heart. "AB + BC" (shared middle letter) animates:
  // the two shared letters slide together and merge into one → "A B C".
  initials: "LK + KJ",
  initialsCaption: "la K que nos une",   // small line under the merged initials ("" for none)
  // "Why the 4th?" animation (made by animation/why_four.py). Use "" to hide it.
  // Shown as the last stop before the summit.
  fourAnimation: "img/why-four.mp4",
  fourText: "Creo que después de pensarlo un montón y buscar cuál era el día perfecto, descubrí que no existía ese día perfecto. Lo importante es que, desde hoy, este día tiene otro significado para nosotras.",
};

/* ---------------------------------------------------------------------
   SONGS — the main route. Each song is a camp, in order.
   Add or remove { ... }, blocks freely.
   - altitude: text for the altimeter (going up 150 m per camp).
   - cover: square image (img/...). "" draws a generic cover.
   - audio: optional own mp3 (full song) in /audio. Takes priority over everything.
   - startSeconds / endSeconds: where the favorite line starts and ends (from synced lyrics).
   - lineTimes: [second, word index] for each lyric line of the favorite line;
     the ink animation follows these anchors.
   - deezer: song link ("https://www.deezer.com/track/..."). Used for the
     "Escucharla completa en Deezer" link and the 30 s preview fallback.
   - spotify: song link. On desktop, if Spotify is configured (see README),
     the full song plays starting right at the line.
   - favoriteLine / why / moment: her texts (filled from phrases.txt for favoriteLine).
   - photo: optional polaroid hanging from a spider web.
   - stamp: emoji for the passport stamp.
   --------------------------------------------------------------------- */
const SONGS = [
  // ---- Camp 1 ---- (line plays 1:44.23–1:55.15, synced with lyrics)
  {
    title: "Tu Manta", artist: "Milo J",
    moment: "Recién hablábamos, tú seguías en USA.",
    altitude: "1.000 m",
    stamp: "🏕️",
    cover: "",
    audio: "", startSeconds: 104.23, endSeconds: 115.15,
    deezer: "https://www.deezer.com/track/2617422342",
    spotify: "https://open.spotify.com/track/0WEJDHCsiJyzyiJfHFGf63",
    favoriteLine: "Dicen que es amor, yo no sé en verdad, pero presentí que ibas a llegar",
    lineTimes: [[104.23, 0], [109.88, 9]], // [line start (s), index of its first word]
    why: "Al principio no sabía exactamente qué era lo que estaba sintiendo, ni cómo explicar todo lo que empezabas a despertar en mí. Pero había algo que sí tenía claro, sentía que llevaba toda mi vida esperándote. Como si, de alguna manera, una parte de mí ya supiera que tarde o temprano ibas a llegar a mi vida",
    photo: ""
  },
  // ---- Camp 2 ---- (line plays 0:12.35–0:22.73, synced with lyrics)
  {
    title: "Para Que Nadie Se Entere", artist: "Morat",
    moment: "",
    altitude: "1.150 m",
    stamp: "🌲",
    cover: "",
    audio: "", startSeconds: 12.35, endSeconds: 22.73,
    deezer: "https://www.deezer.com/track/460276122",
    spotify: "https://open.spotify.com/track/0vHHaHdM35DqIXhrptjjvn",
    favoriteLine: "Por el miedo a delatarme yo soy mi propio enemigo, todavía no sé que batallas deba emprender",
    lineTimes: [[12.35, 0], [14.98, 5], [17.52, 10], [20.52, 15]], // [line start (s), index of its first word]
    why: "En ese momento en el que no sabía si decirte lo que sentía o seguir guardándomelo, tenía miedo de delatarme. Quería que supieras lo que pasaba por mi cabeza, pero al mismo tiempo me daba miedo hacerlo.",
    photo: ""
  },
  // ---- Camp 3 ---- (line plays 0:49.58–1:11.05, synced with lyrics)
  {
    title: "Simplemente Pasan", artist: "Morat, Cami",
    moment: "",
    altitude: "1.300 m",
    stamp: "🍄",
    cover: "",
    audio: "", startSeconds: 49.58, endSeconds: 71.05,
    deezer: "https://www.deezer.com/track/1428718022",
    spotify: "https://open.spotify.com/track/2GNR6Cxg2oZP6W3rwxgAoD",
    favoriteLine: "Que bailemos Que lo peor que puede pasar es que nos gustemos Que a lo mejor de alguna otra vida nos conocemos Ay, qué suerte la mía que hoy te volví a encontrar en este lugar",
    lineTimes: [[49.58, 0], [52.65, 2], [58.13, 12], [63.37, 22], [68.17, 33]], // [line start (s), index of its first word]
    why: "¿Y si nos conocíamos de otra vida? No tenía sentido que sintiera esa conexión contigo. Y qué suerte la mía que, después de casi un año, la vida nos volviera a poner en el mismo lugar. Porque cuando las cosas buenas tienen que pasar simplemente pasan.",
    photo: ""
  },
  // ---- Camp 4 ---- (line plays 0:18.52–0:32.68, synced with lyrics)  · note: whole song
  {
    title: "Cosas Que No Te Dije", artist: "Saiko",
    moment: "",
    altitude: "1.450 m",
    stamp: "🔥",
    cover: "",
    audio: "", startSeconds: 18.52, endSeconds: 32.68,
    deezer: "https://www.deezer.com/track/1489803022",
    spotify: "https://open.spotify.com/track/5xSt1wxZobFcLzHrFakv6z",
    favoriteLine: "Vamos a escribir nuestras iniciales juntas, eh La verdad que tú me gustas en invierno y en verano y Si te hago la pregunta El horóscopo dice que somos compatibles",
    lineTimes: [[18.52, 0], [22.49, 7], [24.93, 13], [27.25, 19], [28.94, 24]], // [line start (s), index of its first word]
    why: "Desde nuestras primeras conversaciones por WhatsApp, al parecer para mí era muy importante saber si éramos compatibles, porque obviamente, había que asegurarse de que mi amiga y yo tuviéramos futuro. Apenas me dijiste tu signo, salí corriendo a buscar si éramos compatibles. Y lo mejor de todo es que el horóscopo dijo que sí.",
    photo: ""
  },
  // ---- Camp 5 ---- (line plays 0:09.74–0:28.46, synced with lyrics)  · note: really the whole song
  {
    title: "Aprender a Quererte", artist: "Morat",
    moment: "",
    altitude: "1.600 m",
    stamp: "🧭",
    cover: "",
    audio: "", startSeconds: 9.74, endSeconds: 28.46,
    deezer: "https://www.deezer.com/track/126846593",
    spotify: "https://open.spotify.com/track/47NKHRXdFtaNck3j2HIO9q",
    favoriteLine: "Cuando te vi senti aalgo raro por dentro, una mezcla de miedo con locura y tu mirada me juró que si re pierdo habré perdido la más grande fortuna",
    lineTimes: [[9.74, 0], [14.82, 8], [19.11, 14], [24.16, 23]], // [line start (s), index of its first word]
    why: "Realmente esta canción entera me hace pensar en ti, porque tal como lo dice la frase, fue lo que sentí desde que te vi. Supe desde hace muchísimo tiempo que si yo te dejaba ir estaría cometiendo un grave error. Pero, sobre todo, si hubo algo que quise desde que empezamos a hablar, fue aprender a quererte. Aprender a hacerlo bien, a conocerte cada vez más y a quererte de la manera en que a ti te gusta y mereces que te quieran",
    photo: ""
  },
  // ---- Camp 6 ---- (line plays 0:46.09–0:57.88, synced with lyrics)
  {
    title: "Hablar de Ti", artist: "Gepe",
    moment: "",
    altitude: "1.750 m",
    stamp: "🦇",
    cover: "",
    audio: "", startSeconds: 46.09, endSeconds: 57.88,
    deezer: "https://www.deezer.com/track/3248078381",
    spotify: "https://open.spotify.com/track/0uWGpqzemYAUegQ4QgIRLk",
    favoriteLine: "Me encanta esa manera en ti, me gusta tanto que puedo quedarme a hablar sobre ti para siempre",
    lineTimes: [[46.09, 0], [52.22, 6]], // [line start (s), index of its first word]
    why: "Desde que empecé a conocerte, me deslumbraste con tu personalidad. Había tantas cosas que me encantaban de ti que sentía que nunca iba a cansarme de descubrirte. Y hoy me sigue gustando tanto tu manera de ser, tu forma de ver el mundo y cada pequeño detalle que te hace ser tú, que puedo quedarme hablando de lo increíble que eres durante horas.",
    photo: ""
  },
  // ---- Camp 7 ---- (line plays 1:35.93–1:47.03, synced with lyrics)  · note: not sure
  {
    title: "Espacio Sideral", artist: "Jesse & Joy",
    moment: "",
    altitude: "1.900 m",
    stamp: "🕸️",
    cover: "",
    audio: "", startSeconds: 95.93, endSeconds: 107.03,
    deezer: "https://www.deezer.com/track/783900",
    spotify: "https://open.spotify.com/track/3OIoy3TNU7CL5PTaHOGmbR",
    favoriteLine: "Me siento tan normal, tan frágil, tan real, me elevas al espacio sideral",
    lineTimes: [[95.93, 0], [98.78, 4], [101.55, 8]], // [line start (s), index of its first word]
    why: "Contigo me siento tan normal, tan frágil y tan real. Me haces sentir que puedo bajar todas mis defensas, dejar de esconder cualquier parte de mí y mostrarme tal como soy, con el corazón completamente al descubierto. Y, aun así, tienes esa capacidad de hacerme sentir que puedo tocar el cielo, que puedo llegar a lugares que jamás imaginé.",
    photo: ""
  },
  // ---- Camp 8 ---- (line plays 1:21.23–1:25.58, synced with lyrics)
  {
    title: "EAVEMARÍA", artist: "Nanpa Básico, Camilo",
    moment: "",
    altitude: "2.050 m",
    stamp: "🌙",
    cover: "",
    audio: "", startSeconds: 81.23, endSeconds: 85.58,
    deezer: "https://www.deezer.com/track/3353400121",
    spotify: "https://open.spotify.com/track/19AkLxXcglb4NXjjJ5ynB3",
    favoriteLine: "Yo estaba en la vida cuadrando mis cosas pa estar lista para ti",
    lineTimes: [[81.23, 0]], // [line start (s), index of its first word]
    why: "Cuando empezó todo esto, sentía que justo estaba en ese momento de mi vida en el que había logrado organizar mis cosas y estaba preparada para ti. Y, aunque en parte era cierto, porque ya sabemos que la suerte es una combinación entre preparación y oportunidad, también había algo que no había entendido y era que no estaba tan lista como creía. Me di cuenta de que todavía tenía muchas cosas por mejorar, mucho por aprender y que quizás aún no estaba a la altura de todo lo bonito que mereces. Pero, si había algo que tenía clarísimo, eran las ganas inmensas que tenía de intentarlo contigo",
    photo: ""
  },
  // ---- Camp 9 ---- (line plays 0:30.29–0:57.59, synced with lyrics)
  {
    title: "El Cisne", artist: "Camilo",
    moment: "",
    altitude: "2.200 m",
    stamp: "🎸",
    cover: "",
    audio: "", startSeconds: 30.29, endSeconds: 57.59,
    deezer: "https://www.deezer.com/track/4265221162",
    spotify: "https://open.spotify.com/track/5qJvGe9BEcBRV4YD57rZnh",
    favoriteLine: "Gracias al cielo que entre tanta gente tú desde lejos me dijiste vente y decidimos ir contracorriente hacia el mismo lugar. Algo en mi supo que llegue lo sentí cuando te encontré, supe que tu eras mi casa porque no es donde sino quién te abraza",
    lineTimes: [[30.29, 0], [33.68, 7], [37.2, 13], [43.99, 21], [47.46, 27], [51.54, 32], [54.29, 38]], // [line start (s), index of its first word]
    why: "Sí, gracias al cielo que, entre tanta gente que hay en el mundo, me elegiste a mí. Que, de alguna manera, decidimos caminar en la misma dirección y apostar por lo que estaba empezando a nacer entre nosotras. Me encanta la seguridad que me das, la tranquilidad que siento cuando estoy contigo y esa sensación tan bonita de saber que, sin importar dónde estemos, contigo siempre encuentro un lugar al que pertenecer.",
    photo: ""
  },
  // ---- Camp 10 ---- (line plays 1:42.17–1:48.53, synced with lyrics)  · note: whole song
  {
    title: "A VOS", artist: "Milo J",
    moment: "",
    altitude: "2.350 m",
    stamp: "⭐",
    cover: "",
    audio: "", startSeconds: 102.17, endSeconds: 108.53,
    deezer: "https://www.deezer.com/track/3227161611",
    spotify: "https://open.spotify.com/track/2Yr4uOmBLMepYXQbhOVNTO",
    favoriteLine: "Gritemosle al tiempo que pare, soltate, enojate, retame y si un día te hago mal si debes soltame",
    lineTimes: [[102.17, 0], [104.54, 5], [105.86, 8]], // [line start (s), index of its first word]
    why: "Esta canción entera es para ti, pero hay algo que tengo clarísimo, mi amor, y es que si algún día dejo de hacerte bien, quiero que tengas la libertad de soltarme. Mi amor por ti es muchísimo más grande que cualquier capricho de querer tenerte a mi lado. Así que enójate conmigo, rétame, dime cuando me equivoque y nunca sientas que tienes que guardarte algo para no hacerme sentir mal. Quiero que podamos hablar incluso de las cosas difíciles y aprender de ellas. Pero si algún día, después de intentarlo, sientes que estar conmigo te hace más daño que bien, suéltame. Porque, por encima de mis ganas inmensas de estar contigo, siempre va a estar mi deseo de verte bien y feliz.",
    photo: ""
  },
  // ---- Camp 11 ---- (line plays 2:10.63–2:37.08, synced with lyrics)
  {
    title: "Corazón", artist: "Danny Ocean",
    moment: "",
    altitude: "2.500 m",
    stamp: "🗺️",
    cover: "",
    audio: "", startSeconds: 130.63, endSeconds: 157.08,
    deezer: "https://www.deezer.com/track/3486464711",
    spotify: "https://open.spotify.com/track/29CqIhaoPStcIs4mk7T0lv",
    favoriteLine: "¿Y ahora cómo te digo que me enamoré? De tu piel, de tu boca, de cómo hablas, de tus cosas, De cómo esquivas los Te Quiero, tú me encantas porque estás loca, De tu voz, de tus miedos, de tus victorias y tus derrotas. Fue tan fácil para ti enamorarme con tu corazón",
    lineTimes: [[130.63, 0], [135.22, 8], [137.42, 14], [139.88, 20], [142.21, 26], [144.76, 32], [146.65, 38], [149.46, 44], [151.65, 49]], // [line start (s), index of its first word]
    why: "Al final, fue increíblemente fácil enamorarme de tu corazón. De tu manera de actuar ante las cosas, de los sentimientos que te mueven, de lo sensible que eres, de lo mucho que te importa todo y hasta de lo irritable que puedes llegar a ser. Me enamoré de esa forma tan tuya de sentir las cosas y de cada pequeño detalle que te hace ser tú,",
    photo: ""
  },
  // ---- Camp 12 ---- (line plays 0:43.86–0:51.23, synced with lyrics)  · note: whole song
  {
    title: "Es Por Ti", artist: "Juanes",
    moment: "",
    altitude: "2.650 m",
    stamp: "🎒",
    cover: "",
    audio: "", startSeconds: 43.86, endSeconds: 51.23,
    deezer: "https://www.deezer.com/track/1098748",
    spotify: "https://open.spotify.com/track/3b1IQflSLrgzYQPGFzI9cl",
    favoriteLine: "Es por ti que late mi corazón",
    lineTimes: [[43.86, 0], [47.55, 3]], // [line start (s), index of its first word]
    why: "No hay mucho que explicar. Desde que llegaste a mi vida, te has convertido en una de mis razones favoritas para sonreír, en esa persona que hace que mi corazón se emocione hasta con las cosas más pequeñas.",
    photo: ""
  },
  // ---- Camp 13 ---- (line plays 1:13.46–1:35.74, synced with lyrics)  · note: whole song
  {
    title: "Donde Nadie Pueda Ir", artist: "Manuel Medrano",
    moment: "",
    altitude: "2.800 m",
    stamp: "🌧️",
    cover: "",
    audio: "", startSeconds: 73.46, endSeconds: 95.74,
    deezer: "https://www.deezer.com/track/109864136",
    spotify: "https://open.spotify.com/track/05xgON7xWm3yN1yarMHdBv",
    favoriteLine: "Y siempre que quieras a la hora que lo quieras voy a estar contigo ahí, escondidos hasta el fin, juntos donde nadie pueda ir",
    lineTimes: [[73.46, 0], [75.96, 4], [79.13, 10], [82.04, 15], [87.84, 20], [91.13, 22]], // [line start (s), index of its first word]
    why: "Quiero que sepas que siempre puedes contar conmigo, a la hora que sea y siempre que lo necesites. Quiero acompañarte en tus mejores días, celebrar tus alegrías y también estar a tu lado en los días difíciles, cuando sientas que todo pesa un poquito más. Quiero ser esa persona a la que puedas acudir sin pensarlo dos veces, con quien puedas sentirte tranquila. Juntas, siempre encontrando nuestro lugar, incluso donde nadie más pueda llegar.",
    photo: ""
  },
  // ---- Camp 14 ---- (line plays 0:27.05–0:47.57, synced with lyrics)  · note: whole song
  {
    title: "Desde Que Te Tengo", artist: "Carín León",
    moment: "",
    altitude: "2.950 m",
    stamp: "🌄",
    cover: "",
    audio: "", startSeconds: 27.05, endSeconds: 47.57,
    deezer: "https://www.deezer.com/track/3984505431",
    spotify: "https://open.spotify.com/track/27aIkG6qb03S40uNAorXkM",
    favoriteLine: "Lo que me resta de vida se me hace poco pa tanto que siento que quiero darte ya viendola bien no me va alcanzar, la perfección es de Dios y a ti Dios la neta cuando te hizo y te puso la belleza se le fueron cucharadas de más",
    lineTimes: [[27.05, 0], [30.39, 10], [32.69, 17], [37.84, 24], [40.86, 35], [43.3, 43]], // [line start (s), index of its first word]
    why: "La verdad, no tengo mucho más que decir. Siento que la vida se me va a quedar corta para todo lo que quiero darte y, si hablamos de lo hermosa que eres, creo que tampoco voy a encontrar nunca las palabras suficientes. Dios definitivamente se emocionó cuando te estaba haciendo, porque se le fueron unas cuantas cucharadas de más con tu belleza.",
    photo: ""
  },
  // ---- Camp 15 ---- (line plays 0:57.35–1:19.52, synced with lyrics)
  {
    title: "Hecha Pa' Mí", artist: "Grupo Frontera",
    moment: "",
    altitude: "3.100 m",
    stamp: "🦉",
    cover: "",
    audio: "", startSeconds: 57.35, endSeconds: 79.52,
    deezer: "https://www.deezer.com/track/3564524171",
    spotify: "https://open.spotify.com/track/3AIVCSqTfDX9NxStqhi80S",
    favoriteLine: "Porque has de saber que yo estoy hecho pa ti, Has de saber que tu estás hecha pa mi, pa mi, pa mi, así a la medida, donde andabas perdida. Le doy gracias a Dios porque me mando lo que tanto pedía",
    lineTimes: [[57.35, 0], [62.38, 10], [67.74, 23], [72.52, 30]], // [line start (s), index of its first word]
    why: "Te lo dije alguna vez, contigo sentí que la vida me había dado incluso más de lo que alguna vez me atreví a pedir. Realmente creo que estás hecha para mí, que hay algo en ti que encaja de una manera que nunca habría sabido explicar. Y espero poder ser para ti eso mismo que tú eres para mí, alguien con quien sientas que la vida te sorprendió de la manera más bonita.",
    photo: ""
  },
  // ---- Camp 16 ---- (line plays 1:02.42–1:24.96, synced with lyrics)  · note: whole song?
  {
    title: "Tú de Qué Vas", artist: "Franco De Vita",
    moment: "",
    altitude: "3.250 m",
    stamp: "🕷️",
    cover: "",
    audio: "", startSeconds: 62.42, endSeconds: 84.96,
    deezer: "https://www.deezer.com/track/13245772",
    spotify: "https://open.spotify.com/track/7amQluC4Fu6q8OYJOyPO3y",
    favoriteLine: "Si no hay un minuto de mi tiempo que no me pasas por el pensamiento, y todavía preguntas si te quiero. Si esto no es querer, entonces dime tú lo que será",
    lineTimes: [[62.42, 0], [68.12, 8], [74.26, 15], [79.52, 21]], // [line start (s), index of its first word]
    why: "Si me dieran la oportunidad de volver a empezar, volvería a elegirte. Porque cada día encuentro más razones para querer seguir compartiendo mi vida contigo. No tengo que pensarlo demasiado ni buscar motivos, simplemente sé que eres alguien con quien quiero estar.",
    photo: ""
  },
  // ---- Camp 17 ---- (line plays 0:00.34–0:19.02, synced with lyrics)  · note: whole song?
  {
    title: "Tengo Ganas", artist: "Andrés Cepeda",
    moment: "",
    altitude: "3.400 m",
    stamp: "🌌",
    cover: "",
    audio: "", startSeconds: 0.34, endSeconds: 19.02,
    deezer: "https://www.deezer.com/track/2702750942",
    spotify: "https://open.spotify.com/track/2jS4metN4Sfsp4DCjo17IB",
    favoriteLine: "Tengo ganas, tengo tiempo y mil canciones que cantarte, tengo historias, tengo cosas que contarte, más hoy tengo tu llegada y mi mano voy a darte",
    lineTimes: [[0.34, 0], [2.4, 2], [7.23, 9], [12.11, 15]], // [line start (s), index of its first word]
    why: "Tengo ganas de construir algo bonito contigo, de hacer que esto funcione y de seguir descubriendo cada día un poquito más de ti. Tengo mil historias que contarte, tantas cosas que quiero compartir contigo y muchas canciones que todavía quiero dedicarte. Pero lo más importante es que hoy te tengo a ti. Llegaste a mi vida y, desde entonces, no he dejado de pensar en todo lo que quiero compartir contigo. Hoy quiero darte mi mano, caminar a tu lado y descubrir hasta dónde podemos llegar juntas. Porque tengo ganas, tengo tiempo y, sobre todo, tengo a alguien con quien quiero compartirlo todo: tú.",
    photo: ""
  },
  // ---- Camp 18 ---- (line plays 3:01.77–3:20.25, synced with lyrics)  · note: whole song
  {
    title: "Make You Feel My Love", artist: "Adele",
    moment: "",
    altitude: "3.550 m",
    stamp: "🎧",
    cover: "",
    audio: "", startSeconds: 181.77, endSeconds: 200.25,
    deezer: "https://www.deezer.com/track/512575682",
    spotify: "https://open.spotify.com/track/273QnyCvJB65rScHJ1nPZb",
    favoriteLine: "Nothing that i wouln't do, go to the ends of the earth for you to make you feel my love",
    lineTimes: [[181.77, 0], [187.81, 5], [193.98, 14]], // [line start (s), index of its first word]
    why: "Realmente, más importante que todo el amor que siento por ti, es que tú puedas sentirlo también. Quiero aprender a quererte como te gusta que te quieran, entender tus formas de recibir amor y encontrar siempre la manera de hacerte saber lo importante que eres para mí. Quiero estar para ti, acompañarte, cuidarte y hacer todo lo que esté a mi alcance para verte feliz. No quiero que tengas que conformarte con escuchar que te amo; quiero demostrártelo tantas veces y de tantas maneras que nunca tengas que dudarlo. Te aseguro que esa será siempre una de mis prioridades.",
    photo: ""
  },
  // ---- Camp 19 ---- (line plays 0:57.15–1:13.04, synced with lyrics)
  {
    title: "DesOrden", artist: "Alleh",
    moment: "",
    altitude: "3.700 m",
    stamp: "🪨",
    cover: "",
    audio: "", startSeconds: 57.15, endSeconds: 73.04,
    deezer: "https://www.deezer.com/track/3997549851",
    spotify: "https://open.spotify.com/track/2Fd7PA5quhm73Aw7H3FwwN",
    favoriteLine: "Si me preguntan que me gusta más de ti no me decido, creo que fue la adicción de tus besos, fue la razón de mi desorden fueron tantas horas pero nunca olvidé lo lindo que fue la primera vez",
    lineTimes: [[57.15, 0], [61.3, 12], [64.11, 20], [66.25, 26], [70.6, 32]], // [line start (s), index of its first word]
    why: "Si me preguntan qué es lo que más me gusta de ti, realmente no sabría qué responder. Creo que no podría decidirme por una sola cosa, porque me gusta absolutamente todo de ti. Pero jamás voy a olvidar la primera vez que te besé, los nervios que tenía y esa sensación de que el corazón se me iba a salir del pecho. Definitivamente, es uno de mis recuerdos favoritos contigo.",
    photo: ""
  },
  // ---- Camp 20 ---- (line plays 1:10.22–1:25.30, synced with lyrics)  · note: whole song
  {
    title: "Baúl de los Recuerdos, Part 1", artist: "Kapo, Yandel",
    moment: "",
    altitude: "3.850 m",
    stamp: "❄️",
    cover: "",
    audio: "", startSeconds: 70.22, endSeconds: 85.3,
    deezer: "https://www.deezer.com/track/3427618591",
    spotify: "https://open.spotify.com/track/4eA0BFHcxY2C6O1MORav8w",
    favoriteLine: "Le pido a Dios que mis ojos te preste pa que te vea cuando despierte y quizas la cama me sirva de testigo pa que te explique lo que se siente dormir contigo",
    lineTimes: [[70.22, 0], [72.72, 9], [76.08, 15], [80.88, 23]], // [line start (s), index of its first word]
    why: "Le pediría a Dios que por un ratito te prestara mis ojos, para que pudieras verte como yo te veo. Para que entendieras lo hermosa que eres cuando despiertas, cuando apenas estás empezando el día, cuando te estás quedando dormida y en absolutamente todos los momentos que compartimos. Ojalá pudieras sentir, aunque fuera por un instante, todo lo que me haces sentir cuando te miro. ",
    photo: ""
  },
  // ---- Camp 21 ---- (line plays 1:05.28–1:32.70, synced with lyrics)
  {
    title: "Vivo en el Limbo", artist: "Kaleth Morales, Andrés Herrera",
    moment: "",
    altitude: "4.000 m",
    stamp: "🌋",
    cover: "",
    audio: "", startSeconds: 65.28, endSeconds: 92.7,
    deezer: "https://www.deezer.com/track/14927757",
    spotify: "https://open.spotify.com/track/6qvCE9WhoF57af6boMwaOz",
    favoriteLine: "Además de ser linda, me cambiaste la vida y la forma de pensar, decir las cosas y malas costumbres que tenía. Y eso es lo que me tiene contento que no puedo callar lo que siento, eres la que me inspira, la que mi alma indica y es por eso que te quiero, que te adoro y cada momento el corazón me grita que eres la dueña de mis sentimientos",
    lineTimes: [[65.28, 0], [67.25, 4], [69.02, 8], [71.51, 16], [74.22, 22], [76.79, 29], [80.87, 36], [83.05, 41], [84.74, 47], [87.41, 56], [90.05, 63]], // [line start (s), index of its first word]
    why: "Además de ser linda, llegaste a cambiarme la vida de maneras que probablemente ni te imaginas. Cambiaste mi forma de pensar, de actuar y hasta algunas costumbres que tenía. Me has enseñado tantas cosas y me has dado unas ganas enormes de ser mejor persona. Eres quien me inspira todos los días, a quien admiro por su fortaleza, su disciplina y su valentía. Y creo que por eso me cuesta tanto guardar lo que siento por ti, porque tengo tantas cosas bonitas que decirte y tantas razones para quererte que simplemente no me alcanzan las palabras. ",
    photo: ""
  },
  // ---- Camp 22 ---- (line plays 0:09.85–0:33.15, synced with lyrics)  · note: whole song
  {
    title: "carita linda ;)", artist: "Alleh",
    moment: "",
    altitude: "4.150 m",
    stamp: "🧗",
    cover: "",
    audio: "", startSeconds: 9.85, endSeconds: 33.15,
    deezer: "https://www.deezer.com/track/4389116521",
    spotify: "https://open.spotify.com/track/64N5BvavEYBpPoUXglzTQL",
    favoriteLine: "En ti voa' gastar to mis \"te amo\" no me importa el final que tengamos, si el final no es el tiempo sino en quién lo gastamos y contigo quisiera gastarme 3 vidas enteras, ya te di mi corazón haz con el lo que quieras. A ti te doy lo que pidas mi carita linda",
    lineTimes: [[9.85, 0], [13.89, 8], [16.46, 15], [21.73, 27], [26.03, 34], [29.99, 45]], // [line start (s), index of its first word]
    why: "Esta canción me recuerda mucho a cómo me sentía al principio, al miedo que tenía de aventurarme al amor. Pero qué bonito fue darme cuenta de lo rápido que ese miedo se fue convirtiendo en unas ganas inmensas de vivirlo todo contigo. Hoy sé que quiero compartir mi vida contigo, que quisiera gastarme tres vidas enteras a tu lado y que no me alcanzaría el tiempo para darte todos los \"te amo\" que tengo guardados. Y aunque espero que seamos capaces de construir algo que dure toda la vida, también tengo claro que quiero disfrutar cada segundo de este camino contigo. Al final, ya tienes mi corazón, mi carita linda, y puedes hacer con él lo que quieras.",
    photo: ""
  },
  // ---- Camp 23 ---- (line plays 0:12.05–0:29.86, synced with lyrics)  · note: whole song
  {
    title: "911", artist: "Feid, Nacho",
    moment: "",
    altitude: "4.300 m",
    stamp: "☄️",
    cover: "",
    audio: "", startSeconds: 12.05, endSeconds: 29.86,
    deezer: "https://www.deezer.com/track/353457511",
    spotify: "https://open.spotify.com/track/1denQBP7H6fh9BXaTIgvQy",
    favoriteLine: "Dicen que el amor solo llega una vez, y yo se que contigo lo encontré, eres todo lo que un día quise tener. Tu cuerpo, tu carita y tu forma de ser",
    lineTimes: [[12.05, 0], [16.89, 8], [21.47, 15], [25.66, 23], [28.67, 28]], // [line start (s), index of its first word]
    why: "Yo sé que contigo encontré el amor. Eres todo lo que alguna vez quise tener, incluso esas cosas que ni siquiera sabía que estaba buscando. Me encantas de todas las maneras posibles: tu carita, tu cuerpo, tu forma de ser y hasta esos pequeños detalles que quizás tú no notas, pero que a mí me tienen completamente enamorada.",
    photo: ""
  },
  // ---- Camp 24 ---- (line plays 1:59.94–2:22.41, synced with lyrics)  · note: whole song
  {
    title: "Para Siempre", artist: "Kany García",
    moment: "Cuando ya imaginaba un futuro contigo",
    altitude: "4.450 m",
    stamp: "🌕",
    cover: "",
    audio: "", startSeconds: 119.94, endSeconds: 142.41,
    deezer: "https://www.deezer.com/track/488058752",
    spotify: "https://open.spotify.com/track/2hut8CKkX5obUCgsbp3RHb",
    favoriteLine: "Déjame abrazarte para siempre, déjame besarte a mi manera, agarrar tu mano donde sea, porque yo he nacido pa quererte. Yo quiero ser tu compañera y solo sumar a tu vida",
    lineTimes: [[119.94, 0], [122.96, 4], [125.85, 9], [128.79, 14], [133.21, 20], [135.41, 25]], // [line start (s), index of its first word]
    why: "Quiero abrazarte y besarte toda la vida, agarrar tu mano donde sea y no dejar de buscar cualquier excusa para estar cerquita de ti. Siento que nací para quererte, pero, sobre todo, quiero ser tu compañera. Quiero acompañarte en tu vida, compartir contigo todo lo bonito que venga y procurar que mi presencia siempre sea algo bueno para ti. Quiero sumarte, hacerte feliz y que nunca sientas que tenerme a tu lado te resta algo. Y, como siempre, si algún día tenerme en tu vida deja de sumar a la tuya, quiero que tengas la libertad de soltarme.",
    photo: ""
  },
  // ---- Camp 25 ---- (line plays 2:33.29–3:18.48, synced with lyrics)  · note: whole song
  {
    title: "Tanto", artist: "Jesse & Joy, Luis Fonsi",
    moment: "Ya te amaba con locura",
    altitude: "4.600 m",
    stamp: "🏔️",
    cover: "",
    audio: "", startSeconds: 153.29, endSeconds: 198.48,
    deezer: "https://www.deezer.com/track/954317072",
    spotify: "https://open.spotify.com/track/3bCuNSiaBHqxdevMYEnGpe",
    favoriteLine: "Te amo tanto, tanto que no sé explicarlo, tanto que hasta yo me espanto solo de pensar, que te amo tanto, tanto que me siento tonta, tonta que me duela tanto cuando tu no estás, tanto y para que imagines cuanto, cuenta todas las estrellas, súmale todas mis pecas y cuando creas que ya se acerca súmale una más",
    lineTimes: [[153.29, 0], [156.36, 3], [159.55, 8], [165.59, 17], [169.45, 21], [172.92, 26], [179.99, 35], [182.85, 36], [186.23, 41], [189.72, 45], [192.75, 49]], // [line start (s), index of its first word]
    why: "Creo que esta es la mejor manera que he encontrado de explicarte cuánto te amo, porque por más que lo intente, nunca consigo encontrar palabras suficientes. Te amo tanto que a veces ni yo misma sé qué hacer con todo lo que siento por ti. Así que, cuando quieras imaginar cuánto te amo, cuenta todas las estrellas, súmale todas mis pecas y, cuando creas que ya te acercaste a la respuesta, súmale una más. Y así, quizás, puedas hacerte una pequeña idea.",
    photo: ""
  },
  // ---- Camp 26 ---- (line plays 0:48.66–1:07.22, synced with lyrics)
  {
    title: "The First Time", artist: "Damiano David",
    moment: "La primera vez que te vi en administración ",
    altitude: "4.750 m",
    stamp: "💜",
    cover: "",
    audio: "", startSeconds: 48.66, endSeconds: 67.22,
    deezer: "https://www.deezer.com/track/3388915941",
    spotify: "https://open.spotify.com/track/2t4RCWbICUqhPKVQeA7VPq",
    favoriteLine: "Nothing could ever compare a kiss, a touch, a song that made me cry and all the drugs I've done, they never got me higher than the first time we met, there's Nothing like the first time we met",
    lineTimes: [[48.66, 0], [52.21, 4], [55.73, 14], [59.63, 25], [62.56, 31]], // [line start (s), index of its first word]
    why: "No importa cuántas cosas bonitas haya vivido, cuántos momentos especiales haya tenido o cuántas canciones me hayan hecho sentir algo, nada se compara con lo que sentí la primera vez que te vi. Hay algo de ese primer encuentro que nunca voy a poder explicar del todo, pero que recuerdo con muchísimo cariño.Y ahora que miro hacia atrás, no puedo evitar sonreír al pensar que todo empezó ese día.",
    photo: ""
  }
];

/* ---------------------------------------------------------------------
   BONUS_SONGS — hidden tracks, like the ones at the end of an album.
   They show up below the summit (and in the Radio) ONLY once she reaches the summit.
   Same fields as above, without altitude or stamp. Use [] to hide them.
   --------------------------------------------------------------------- */
const BONUS_SONGS = [
  // ---- Bonus track 1 ---- (line plays 1:39.43–1:55.10, synced with lyrics)
  {
    title: "Morfina", artist: "HUMBE",
    moment: "",
    cover: "",
    audio: "", startSeconds: 99.43, endSeconds: 115.1,
    deezer: "https://www.deezer.com/track/3638513312",
    spotify: "https://open.spotify.com/track/0zLr0KLp3KUKGRBzgsrVK2",
    favoriteLine: "Y es verdad, Te amará mi alma cuando mi cabeza deje de pensar, cuando no haya tiempo y este corazón deje de palpitar",
    lineTimes: [[99.43, 0], [108.1, 10]], // [line start (s), index of its first word]
    why: "Porque si hay algo de lo que no tengo dudas es de que te amo con todo lo que soy. Y no hablo solamente de lo que siento hoy, ni de lo bonito que es tenerte en mi vida en este momento. Hablo de algo que siento mucho más profundo, algo que no depende de un día, de una circunstancia o de lo que pueda pasar. ",
    photo: ""
  },
  // ---- Bonus track 2 ---- (line plays 0:29.17–0:55.66, synced with lyrics)
  {
    title: "Cuando Estamos Solas", artist: "Jesse & Joy",
    moment: "",
    cover: "",
    audio: "", startSeconds: 29.17, endSeconds: 55.66,
    deezer: "https://www.deezer.com/track/3025973601",
    spotify: "https://open.spotify.com/track/36E5cnvLlDtNJTvfhDi5ZX",
    favoriteLine: "Cuando estamos solas, solitas las dos, ve el reloj y se van los días. Cuando estamos solas, ya no somos dos, tú, tú me elevas donde sé que me llevas y eso no se oculta",
    lineTimes: [[29.17, 0], [33.13, 6], [37.12, 14], [41.74, 21], [48.66, 30]], // [line start (s), index of its first word]
    why: "Me encanta cómo se me olvida el mundo cuando estoy contigo. Cómo podemos pasar horas juntas y sentir que apenas han pasado unos minutos. Me gusta que no necesitemos hacer nada extraordinario para que un momento se vuelva especial, porque basta con tenerte cerquita, hablar de cualquier cosa, reírnos o simplemente disfrutar de estar juntas. No sé exactamente cómo lo haces, pero tienes esa capacidad de hacer que el tiempo pase volando y que, cuando estamos juntas, lo único que quiera sea que se detenga un poquito.",
    photo: ""
  },
];

/* Campfire: things I like about her (10–20). They pop out as sparks. */
const CAMPFIRE_REASONS = [
  "Lo cool, misteriosa y tierna que eres",
  "Como te tocas los piecitos",
  "Tu forma de sonreír",
  "Tus chistes malos",
  "Cuando te asustas en las pelis de terror que tu pones",
  "Lo roja que te pones cuando algo te da pena",
  "La carita triste que pones como el gato",
  "Tu mirada",
  "Lo montadora que eres",
  "Tu capacidad para hacer drama",
];

/* Constellation: stars holding memories (6–10). Touching them all draws a heart. */
const CONSTELLATION = [
  { title: "Tu cumpleaños", text: "Recuerdo como desde el inicio quise hacer parte de tu vida, pues en la invitación a tu cumpleaños sentí que lo estaba logrando. Nunca había manejado fuera de la ciudad pero no dudé ni por un segundo que yo los podía llevar hasta Duitama." },
  { title: "La bolirana", text: "Como olvidar ese día, mi autismo me ayudo de sobremanera a conquistarte, sacrifiqué un tobillo sin imaginar todo lo que estaba ganado." },
  { title: "Picnic", text: "Aunque terminaste incluyendo a Mafe a nuestro plan, ese día me di cuenta que quería escucharte siempre, que contigo no me iba a aburrir jamás." },
  { title: "Las Flores", text: "Ese inolvidable día, fui a despedirme de ti y salí con flores y eso que eras tú la que se iba, yo ya estaba feliz de haber compartido un rato contigo y remataste lo feliz que estaba regalándome esas flores" },
  { title: "Overcooked", text: "Me acuerdo de esas primeras salidas y lo feliz que yo estaba, quería conocerte más y más, siempre que nos veíamos quedaba con más ganas de ti. No me importaba que me la montaras por lo mala que era jugando, cuando no era precisamente yo la que entre más tarde se hacía peor jugaba" },
  { title: "La piña colada", text: "Todo lo que debo agradecerle a esa piña colada, a la desmedida locura que manejaba ese día y a mi enorme valentía con la que te dije: antes o después de ti? " },
  { title: "El cine", text: "Como olvidar ese día de cine, la película no me dio miedo porque solo me la pasé pensando en como agarrarte la mano, estaba absolutamente nerviosa, no podía pensar con claridad." },
  { title: "Legos", text: "Me hace muy feliz remontarme solo unas tardes atrás, porque me recuerda como de a pocos hemos ido construyendo esto tan lindo, esa tarde se sintió como si todo encajara a la perfección." },
];


/* "Open when…" letters — unlocked at the summit. */
const LETTERS = [
  { openWhen: "Ábrela cuando me extrañes", text: "Amor mío:\n\nSi estás leyendo esto, probablemente me estés extrañando un poquito, y ojalá pudiera aparecer mágicamente a tu lado para darte todos los besitos y abrazos que quisiera darte.\n\nQuiero que sepas que yo también te extraño, incluso si hace poquito nos vimos. A veces simplemente quisiera detener el tiempo un ratito más cuando estoy contigo, quedarme abrazándote y no tener que despedirme todavía.\n\nPero mientras llega el momento de volver a vernos, quiero que recuerdes que hay una personita (obviamente yo) que piensa en ti muchísimo, que sonríe cuando se acuerda de tus ocurrencias y que siempre encuentra alguna manera de tenerte presente durante el día.\n\nOjalá pudiera teletransportarme para darte un abrazo pero sigo sin aprender a hacerlo. Por ahora, te toca conformarte con esta carta y recordar que tengo muchísimas ganas de volver a tenerte cerquita.\n\nTe amo y te extraño." },
  { openWhen: "Ábrela cuando tengas un mal día", text: "Mi amor:\n\nPrimero que todo, quiero que sepas que está bien tener días malos, no tienes que poder con todo siempre. No sé exactamente qué pudo haber pasado hoy, qué cosas te estarán dando vueltas por la cabeza o qué tan difícil habrá sido tu día, pero quiero recordarte que no estás sola y que puedes contar conmigo.\n\nOjalá pudiera quitarte todo eso que te está haciendo sentir mal, pero sé que no siempre puedo hacerlo. Así que, mientras pasa, quiero acompañarte. Si necesitas hablar, te escucho, si necesitas llorar, te abrazo y si simplemente necesitas que esté contigo sin decir nada, también puedo hacerlo.\n\nNo permitas que un día malo te haga olvidar lo increíble que eres, incluso en esos momentos en los que a ti misma te cuesta verlo. Yo sigo viendo en ti a esa mujer maravillosa de la que estoy tan enamorada. Quiero que tengas presente que te amo en tus días buenos, en los difíciles y en todos los que hay en medio.\n\nQuisiera darte un abrazoo yaaa, pero  no puedo, entonces mientras tanto, espero que estas palabritas te recuerden cuánto te amo y que siempre tienes un lugar seguro conmigo." },
  { openWhen: "Ábrela cuando no puedas dormir", text: "Mi niña bonita:\n\nEstoy segura que no puedes dormir porque me extrañas, seguro no hay mil cosas más importantes por las que no puedes dormir jejeje. No, pues nada, ¿qué te puedo decir, amor? Que cuentes ovejas, que medites, que te tomes una agüita… Mentiras.\n\nSi pudiera, estaría ahí contigo, abrazándote, dándote besitos en la frente y haciéndote compañía hasta que te quedaras dormida. Aunque probablemente terminaría molestándote un poquito antes de dejarte descansar.\n\nPero, hablando en serio, quiero que por un ratito dejes de pensar en todo lo que tienes pendiente, en las cosas que te preocupan y en todo lo que pueda estar dando vueltas por tu cabecita. No tienes que resolverlo todo esta noche, mi amor. Mañana habrá tiempo para eso.\n\nPor ahora, quiero que cierres esos ojitos, te acomodes y te imagines que estoy ahí, abrazándote muy fuerte. Espero que puedas descansar rico, que tengas sueños bonitos y que mañana despiertes sintiéndote mucho mejor.\n\nY si todavía no puedes dormir, recuerda que hay alguien que te ama muchísimo y que probablemente también quisiera estar despierta un ratito más solo para seguir hablando contigo.\n\nBuenas noches, mi amor. Te amoooo" },
  { openWhen: "Para cuando dudes de lo mucho que significas para mí.", text: "Amor mío:\n\nSi estás leyendo esto, quiero que te tomes un momento para recordar algo que quizás a veces se te olvida: eres una persona inmensamente importante para mí. Y no quiero que tengas que esperar a que te lo diga en un día especial, a que haga algo extraordinario o a que encuentres una razón para necesitar escucharlo. Quiero que lo sepas incluso en esos días en los que te cueste verlo.\n\nNo sé si alguna vez voy a encontrar las palabras suficientes para explicarte lo que significas para mí, pero quiero intentarlo. Desde que llegaste a mi vida, hay tantas cosas que han cambiado sin que siquiera me diera cuenta. Ahora hay canciones que me recuerdan a ti, lugares que quisiera conocer contigo, cosas que veo y automáticamente pienso que te encantarían, y momentos cotidianos que se vuelven mucho más bonitos cuando puedo compartirlos contigo.\n\nMe importas muchísimo más de lo que probablemente alcanzas a imaginar. Me importa cómo te sientes, qué te preocupa, qué te hace feliz, qué cosas te emocionan y hasta esos pequeños detalles que quizás tú consideras insignificantes. Me importa conocerte en todas tus versiones: cuando estás feliz, cuando estás sensible, cuando tienes un día difícil, cuando haces tus chistes malos y cuando simplemente necesitas un abrazo.\n\nQuiero que tengas la tranquilidad de saber que conmigo puedes ser tú, siempre. Que puedes contarme lo que te alegra, lo que te preocupa, lo que te da miedo y hasta esas cosas que a veces no sabes cómo explicar. Quiero conocer cada parte de ti, incluso aquellas que todavía no me has mostrado. Quiero estar para celebrar tus alegrías, escucharte cuando necesites desahogarte y abrazarte cuando no encuentres las palabras. Me hace ilusión descubrir todo lo que todavía nos queda por vivir y que, en cada una de esas experiencias, podamos seguir encontrando motivos para querernos más.\n\nY si alguna vez dudas de lo que significas para mí, piensa en todas las veces que te he mirado y he sentido una felicidad inmensa de tenerte en mi vida. Piensa en todas esas pequeñas cosas tuyas que se han convertido en algunas de mis favoritas del mundo. Piensa en que, entre tantas personas y tantas posibilidades, hay alguien que te mira con muchísimo amor y que tiene unas ganas inmensas de seguir construyendo cosas bonitas contigo.\n\nNo sé qué nos espera, ni puedo prometerte que todos los días serán perfectos. Pero sí puedo prometerte que lo que siento por ti es real, que no estoy aquí a medias y que quiero seguir eligiéndote incluso cuando la vida no sea tan sencilla.\n\nOjalá nunca tengas que preguntarte si eres suficiente para mí, porque, amor mío, no tienes idea de lo feliz que me hace simplemente tenerte.\n\nTe amo. Y si alguna vez se te olvida, vuelve a leer esto las veces que necesites. Mi amor por ti no desaparece los días en los que no encuentras la manera de verlo.\n\nCon todo mi amor.\n\n" },
];

/* Bucket list of adventures (she can tick them off). */
const ADVENTURES = [
  "Tejer crochet",
  "Ir a las zarzas ",
  "Viajar a la Patagonia",
  "Subir un Volcán ",
];

/* Ticket for the first adventure (final prize, downloadable as an image). */
const TICKET = {
  destination: "[Primera aventura juntos]",
  date: "[Cuando tú digas]",
  includes: "[Ej: termo de chocolate, playlist y yo]",
};


/* 5 short notes for the little spiders hidden around the page. */
const SPIDER_NOTES = [
  "Hola, te quiero",
  "Que ganas de una coquita",
  "Tenemos que ver una serie",
  "Algún día me enseñas a tejer?",
  "Como me encantaaas mujeer",
];
