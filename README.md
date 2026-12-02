# La ruta de nuestras canciones ⛰️🎶

Página estática (HTML + CSS + JS sin frameworks). Se abre con doble clic en `index.html`
y funciona igual en GitHub Pages, Netlify o Vercel.

```
index.html
css/styles.css
js/data.js      ← TODO tu contenido va aquí
js/player.js    ← reproductor + Radio de medianoche
js/route.js     ← sendero, campamentos, altímetro, pasaporte
js/extras.js    ← fogata, constelación, arañitas, telarañas, mapa, trivia
js/summit.js    ← cumbre, pedida, celebración, cartas, aventuras, boleto
js/main.js      ← estado guardado, mochila, portada, arranque
animacion/      ← script de Python que crea la animación “¿Por qué el 4?”
audio/          ← tus mp3
img/            ← portadas y fotos
```

---

## 1. Editar `js/data.js`

Solo tienes que tocar ese archivo. Todo lo que está entre `[CORCHETES]` es un placeholder.
**Si dejas una lista vacía (`[]`), esa sección se oculta sola.**

| Parte | Qué va |
|---|---|
| `CONFIG` | Nombres, fecha en que se conocieron (`"AAAA-MM-DD"`), textos de portada, mensaje final, la pregunta, mensaje del “sí”, mensaje de “necesito pensarlo”, mensaje secreto de las arañitas, iniciales para la constelación y (opcional) `cancionSi`, una canción que suena al decir que sí. |
| `CANCIONES` | Las canciones de la ruta **en orden** (ya vienen 26; agrega o borra bloques `{ ... },` si quieres más o menos). Cada una es un campamento. `fraseFavorita` es la frase que se ve en grande (escríbela tú). `altitud` es solo texto (ya van subiendo de 150 en 150 m, de 1.000 a 4.750 m). `sello` es el emoji del sello del pasaporte. La fogata aparece sola a mitad de camino. |
| `CANCIONES_BONUS` | Pistas ocultas (vienen 2). Mismos campos, sin altitud ni sello. Aparecen debajo de la cumbre, en la Radio y en la mochila **solo después del “sí”**. Si la dejas `[]`, no aparecen. |
| `RAZONES_FOGATA` | 10–20 cosas que te gustan de ella. Salen como chispas del fuego, en el orden que las escribas. |
| `CONSTELACION` | 6–10 recuerdos cortos. Al tocarlos todos, las estrellas forman un corazón. |
| `LUGARES` | Lugares del mapa. `tipo: "fuimos"` (📍) o `tipo: "iremos"` (⛰️, unidos con línea punteada). |
| `CARTAS` | Cartas “Ábrela cuando…”. Se desbloquean después del “sí”. Puedes usar saltos de línea con `\n`. |
| `AVENTURAS_PENDIENTES` | La lista de cosas por vivir juntos (ella puede ir marcándolas). |
| `BOLETO` | El pase para la primera aventura: destino, fecha e “incluye”. |
| `TRIVIA` | Preguntas opcionales. `correcta` es la posición de la respuesta correcta **empezando en 0**. |
| `ARANITAS` | 5 mensajitos cortos para las arañitas escondidas. |

### Audio de cada canción

Cada canción trae `deezer`, `spotify`, `inicioSegundos` y `finSegundos` (dónde está la frase).
Qué suena, en orden:

1. **`audio: "audio/cancion1.mp3"`** (tu propio recorte), si existe: arranca en la frase, en cualquier aparato.
2. **Spotify completo, solo en computador**: si configuraste Spotify (abajo), la canción suena completa,
   salta a `inicioSegundos` y pausa en `finSegundos` (con play sigue). Usa tu cuenta Premium.
3. **Muestra de 30 s de Deezer** (celular, o si Spotify no está configurado): Deezer elige qué 30 s.

Siempre aparece el link “Escucharla completa en Deezer ↗”.

#### Configurar Spotify (variables de entorno)

Necesitas Spotify **Premium** y publicar en Netlify **con funciones** (Git o `netlify deploy`; *Netlify Drop*
arrastrando la carpeta no sube funciones).

1. Entra a <https://developer.spotify.com/dashboard> → *Create app*.
   - Redirect URI: `http://127.0.0.1:8888/callback`
   - Marca **Web API** y **Web Playback SDK**.
2. Copia `.env.example` como `.env` y pon `SPOTIFY_CLIENT_ID` y `SPOTIFY_CLIENT_SECRET`.
3. Saca tu refresh token (una sola vez):
   ```
   node --env-file=.env scripts/spotify-auth.mjs
   ```
   Abre el link, acepta y copia `SPOTIFY_REFRESH_TOKEN=...` a tu `.env`.
4. En Netlify → *Site configuration → Environment variables*, crea las 3 variables
   (`SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REFRESH_TOKEN`) y vuelve a publicar.
5. Para probar en tu computador con Spotify: `node --env-file=.env scripts/dev-server.mjs` y abre
   <http://127.0.0.1:8765>.

Cosas a saber:
- El secreto y el refresh token quedan solo en Netlify. Pero cualquiera con el link de la página puede pedir
  un token de 1 hora de tu cuenta (con él puede controlar tu reproducción y ver tu perfil). No compartas el
  link con más gente, y si algo raro pasa, revoca el acceso en <https://www.spotify.com/account/apps/>.
- La música sale de **tu** cuenta: si tú pones Spotify mientras ella escucha, a ella se le pausa.
- Los segundos de la frase se midieron en YouTube; si en Spotify quedan corridos, ajústalos en `data.js`.
- Nunca subas `.env` (ya está en `.gitignore`).


Si un pedazo empieza un poco tarde o temprano, ajusta `inicioSegundos` / `finSegundos` en `data.js`.

**Tus frases:** escríbelas en `frases.txt` y corre `python3 poner_frases.py` (las copia a `data.js`).

### Imágenes

- `portada`: imagen cuadrada (ej. `img/cancion1.jpg`). Si la dejas vacía se dibuja una portada genérica.
- `foto`: polaroid opcional que cuelga de una telaraña en el campamento.
- Fotos del mapa: `foto` dentro de cada lugar.
- Usa imágenes livianas (menos de 300 KB). En <https://squoosh.app> puedes comprimirlas gratis.

### Cómo sacar latitud y longitud de Google Maps

1. Abre Google Maps y busca el lugar.
2. **Clic derecho** sobre el punto exacto (en el celular: mantén presionado).
3. Arriba del menú aparecen dos números, por ejemplo `5.5353, -73.3678`. Clic para copiarlos.
4. El primero es `lat` y el segundo es `lng`:
   `{ nombre: "Villa de Leyva", lat: 5.5353, lng: -73.3678, tipo: "fuimos", nota: "..." }`

### La animación “¿Por qué el 4?”

Ya viene hecha (`img/por-que-4.mp4` + `img/por-que-4.jpg`) y sale como la última parada antes de la cumbre:
26 y 2 → `2 × 2 = 4` → `6 − 2 = 4` → `26 + 2 = 28` y `8 ÷ 2 = 4` → los tres 4 se juntan en uno → **4 / 12**: “el 4 del 12, y el 12 es mi número favorito”.

- En `data.js` cambia `textoCuatro` (el texto debajo del video). Con `animacion4: ""` se oculta.
- Para cambiar los textos *dentro* de la animación, edita las líneas de arriba de `animacion/por_que_4.py`
  (`ETIQUETA_ELLA`, `CAPTION_1`, `FINAL`, …) y vuelve a generarla:

```
python3 -m venv .venv-anim
.venv-anim/bin/pip install pillow
.venv-anim/bin/python animacion/por_que_4.py
```

  Necesita `ffmpeg` para el mp4 (`brew install ffmpeg`); sin él crea un GIF y te dice qué poner en `data.js`.
  Para revisar un momento sin generar todo: `--frame 12.5` guarda ese cuadro en `img/preview.png`.
- Si publicas arrastrando la carpeta a Netlify, borra antes `.venv-anim` (pesa mucho y no se necesita).

---

## 2. Recortar un mp3 gratis

Lo ideal es un fragmento de **30–60 s** que empiece un poco antes de la frase favorita.

- **En el navegador:** <https://mp3cut.net/es> → abre la canción → arrastra los bordes → “Guardar”.
- **Con Audacity** (gratis, Windows/Mac): abre el archivo → selecciona el pedazo →
  `Archivo → Exportar → Exportar audio seleccionado` → MP3.
- Agrega un *fade in / fade out* de 1–2 s para que entre y salga suave.
- Guarda los archivos en `/audio` con nombres simples, sin espacios ni tildes: `cancion1.mp3`, `cancion2.mp3`…

Si prefieres no recortar, puedes poner el mp3 completo y usar `inicioSegundos` para que arranque justo en la frase.

> Es una página privada solo para ella. Usa fragmentos o embeds de Spotify/YouTube.

---

## 3. Probarla en tu computador

Doble clic en `index.html`. Ya funciona así.

> El mapa, el confeti y la descarga del boleto cargan librerías desde internet,
> así que necesitan conexión. Si no hay internet, el resto de la página funciona igual.

---

## 4. Publicarla gratis

### Opción A: Netlify Drop (la más fácil, 2 minutos)

1. Entra a <https://app.netlify.com/drop>.
2. Arrastra **la carpeta completa** del proyecto a la página.
3. Te da un link tipo `https://nombre-raro-123.netlify.app`. Crea una cuenta gratis para que no se borre
   y en *Site configuration → Change site name* puedes ponerle un nombre más bonito.
4. Para actualizarla: *Deploys* → arrastra la carpeta otra vez.

### Opción B: GitHub Pages

1. Crea un repositorio en GitHub y sube todos los archivos (botón *Add file → Upload files*).
2. Ve a *Settings → Pages*.
3. En *Source* elige `Deploy from a branch`, rama `main` y carpeta `/ (root)` → *Save*.
4. En 1–2 minutos queda en `https://tu-usuario.github.io/nombre-del-repo/`.

> En GitHub Pages el repositorio gratis es **público**: cualquiera podría ver el código.
> Si eso te molesta, usa Netlify. La página ya trae `noindex, nofollow` para que Google no la muestre.

---

## 5. Generar un código QR

Para ponerlo en una carta, dentro de un libro o en el regalo del día de la pedida:

1. Copia el link de tu página publicada.
2. Entra a un generador gratis sin registro, por ejemplo <https://www.qrcode-monkey.com/es/> o <https://qr.io>.
3. Pega el link, si quieres ponle colores morados (`#7b4bb3`) y descárgalo en PNG o SVG.
4. **Escanéalo con tu celular antes de imprimirlo** para confirmar que abre bien.

Tip: imprime el QR de al menos 3 × 3 cm para que se lea fácil.

---

## 6. ⚠️ Antes de enviársela: reinicia la aventura

Mientras la pruebas se guardan sellos, arañitas, cartas abiertas y hasta el “sí”.
Para dejarla limpia, abre la página con `?reset=1` al final del link **en cada navegador donde la probaste**:

```
https://tu-pagina.netlify.app/?reset=1
```

(o `index.html?reset=1` en tu computador). Aparece el aviso “Aventura reiniciada” y todo vuelve a cero.

El progreso de ella se guarda **en su navegador**, así que si vuelve a entrar desde el mismo celular
sigue donde iba, y después del “sí” tiene sus cartas, su lista y su boleto.

---

## Checklist antes del gran día

- [ ] Todos los `[CORCHETES]` reemplazados en `data.js`.
- [ ] Audios probados en el celular (toca “Empezar la aventura” primero).
- [ ] La revisé en el celular de principio a fin.
- [ ] Abrí `?reset=1` en todos los navegadores donde la probé.
- [ ] El QR abre el link correcto.

## Detalles útiles

- **Mantener presionado el fondo** lanza una telaraña. Las 5 arañitas están escondidas en la portada,
  en algunos campamentos, en la fogata y en los senderos secundarios.
- **La mochila** (abajo a la derecha) siempre tiene un atajo “Ir a la cumbre”: ningún extra bloquea la pedida.
- **Botón 🔊** (arriba a la derecha): silencia todo.
- Si el celular tiene activado “reducir movimiento”, las animaciones se simplifican solas.
# chispitas
