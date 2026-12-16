# Quimeraria

Juego de cartas que combina personas, animales actuales, especies extintas, criaturas míticas y deidades. La colección inicial contiene seis cartas y 120 óbolos. Un tutorial opcional de tres pasos regala un Alquimista y un Lobo extra, garantiza la primera quimera y guía la compra del primer sobre y la primera expedición. Saltarlo conserva los óbolos iniciales.

El juego tiene seis secciones: **Forja** (con **Alquimia** dentro), **Colección**, **Sobres**, **Expediciones**, **Arena** y **Objetivos**. Las expediciones y la Arena sirven para poner en uso las cartas y ganar óbolos para más sobres; los Objetivos premian lo que haces cada día.

## Atributos

Todas las cartas usan los mismos seis atributos en la Arena, en las expediciones y en las fichas: Vitalidad (vida), Fuerza (daño físico), Defensa (reduce daño físico y refuerza escudos), Agilidad (iniciativa), Magia (daño mágico y curaciones) y Resistencia (reduce daño mágico y desgaste). El **poder total** es su suma. Los valores de Fuerza, Guardia e Ingenio del catálogo siguen existiendo como datos internos que orientan el reparto, pero ya no se muestran.

Una quimera exitosa siempre se nota mejor que sus progenitores: su poder total supera al del progenitor más fuerte entre un 12 % y un 25 % según la rareza, al menos dos atributos superan al mejor progenitor y ningún atributo baja del progenitor más débil. Las aberraciones no tienen atributos. `INHERITANCE_RULES` en `docs/creature-profiles.js` ajusta estos márgenes.

## Expediciones y heridas

Las expediciones duran de 5 minutos a 8 horas. Cada ruta pide un atributo y un número de cartas, muestra el poder recomendado y vuelve con óbolos y, según la ruta, cartas base o sobres sellados. El resultado se fija con una semilla al salir, así que recargar no lo cambia. Hay tres equipos a la vez como máximo y la Senda del recolector no necesita cartas, para que nadie se quede sin forma de ganar óbolos. Las rutas están en `EXPEDITION_ROUTES` de `docs/expeditions.js`.

La Arena y las expediciones cansan y hieren. La fatiga oscurece la ilustración, cada nivel de herida añade grietas y una carta fuera de combate se muestra partida en fragmentos. Las cartas se recuperan solas con el tiempo (`REST_RULES` en `docs/health.js`) o se curan al instante desde su ficha pagando óbolos. Curar cobra 2, 5 o 9 óbolos por herida leve, moderada o grave, y 1 óbolo por cada 25 puntos de fatiga; la fatiga por debajo de 25 no penaliza ni se cobra. Una criatura que termina un combate por encima del 52 % de su vida no se hiere, aunque haya recibido mucho daño y la hayan curado sus aliados.

## Objetivos, lore y árbol de evoluciones

- **Misiones diarias.** Cada día hay cinco: tres sencillas y dos difíciles, elegidas según la fecha y lo que ya puede hacer la partida (no se pide una G3 a quien no tiene quimeras G2). Las de racha cuentan la racha que ya llevas. Completar las cinco da un premio extra. Están en `MISSION_POOL` de `docs/progression-config.js`.
- **Logros.** 66 logros permanentes de descubrimiento, Forja y alquimia, colección, combate, expediciones y constancia (días jugados y días seguidos). Todos dan óbolos y muchos dan pistas o sobres.
- **Pistas.** Revelan qué carta falta en una pareja sin descubrir del árbol de evoluciones. Se ganan en misiones y logros o se compran por 30 óbolos.
- **Lore.** Cada carta base tiene una historia escrita (origen, vida y hazañas) y las formas reconocidas, como el Kitsune o Jörmungandr, tienen la suya. Las demás quimeras combinan los fragmentos de sus linajes con plantillas elegidas de forma estable, así que cada una tiene una historia propia (`docs/lore.js` y `docs/lore-data.js`).
- **Árbol de evoluciones.** En la ficha de cada carta, como un mapa que se arrastra con el ratón o el dedo y se acerca con la rueda o pellizcando: los antepasados a la izquierda, la carta en el centro, cada pareja posible unida por una línea y, a su derecha, las formas que puede dar. Las parejas que nunca fusionaste ocultan al otro progenitor (`docs/tree-canvas.js`). Tiene dos vistas: **Directas**, con todas las parejas de la carta, y **Todas las ramas**, que despliega en cascada cada forma descubierta con sus propias fusiones hasta G4. Las ramas se pliegan una por una o todas a la vez, y lo que falta por descubrir aparece como contador, porque desde una sola carta base hay unas 95 formas G1 y cientos de miles de G2. Si las ramas pasan de 450 nodos, las más profundas empiezan plegadas. Los retratos generados se pintan solo cuando entran en la vista.
- **Respaldo.** Configuración permite descargar un archivo o copiar un código con la partida y restaurarla en otro dispositivo.

`node scripts/economy-sim.mjs 8 21` simula tres semanas de un jugador casual y uno activo con Arena, expediciones, Forja, sobres, curación, misiones y logros. Al final, las misiones y los logros añaden alrededor de un 60 % a lo que se gana en la Arena y las expediciones, y curar cuesta entre un 15 y un 20 % de lo que da la Arena.

## Ejecutar la versión local

Sirve la carpeta del juego desde la raíz del proyecto y abre `http://localhost:8000`.

```sh
python3 -m http.server 8000 --directory docs
```

La partida pertenece al navegador y al origen desde el que se abre el juego. `docs/engine.js` aplica las reglas y produce los cambios de estado. `docs/catalog.js` contiene cartas, habilidades, fórmulas, sobres y expediciones. `docs/game-config.js` centraliza el porcentaje de éxito, el número de aberraciones que pide una esencia y la generación máxima. `docs/app.js`, `docs/alchemy-ui.js` y `docs/ritual.js` conectan estas reglas con la interfaz.

## Forja, revelación y guardado

La Forja muestra los materiales elegidos, el costo y las probabilidades de éxito y aberración. Al confirmar, aplica la tasa de la generación resultante y sortea una variante compatible del grupo correspondiente. Consume los dos materiales y los óbolos y revela la carta en el ritual. Configuración permite completar la animación, reducirla o saltarla.

El juego guarda el gasto, la carta nueva y la revelación pendiente juntos en LocalStorage antes de mostrar la animación. Al volver al juego después de una recarga, se reanuda la revelación del mismo resultado. El formato 6 incorpora la Arena y conserva las partidas anteriores. El formato 5 registra los sobres sellados, las aperturas pendientes y las copias obtenidas. El formato 4 añadió los identificadores de las copias de aberración. Las pilas históricas conservan su cantidad y su ficha.

## Aberraciones y esencias

Una fusión fallida sortea una de las aberraciones compatibles con sus dos progenitores. Su ficha registra el fallo, los aportes de ambos progenitores, el linaje base y la generación del intento. Las aberraciones se reservan para Alquimia y se pueden consultar en el inventario, en Descubiertas y en el historial alquímico.

1. Selecciona manualmente cinco aberraciones en Alquimia. Puedes elegir varias copias de una misma carta.
2. Destila la selección. La esencia consume las aberraciones y guarda las fichas completas de sus diez referencias directas, agrupadas con el número de copias.
3. Activa la esencia. El juego elige al azar una pareja válida entre los progenitores registrados, incluso de dos aberraciones distintas. Repetir un progenitor requiere dos registros del mismo. La recuperación respeta la rareza, el linaje, la generación y las recetas especiales de la Forja.
4. La recuperación tiene éxito garantizado y consume únicamente la esencia. Tras escoger los progenitores, se sortea una variante con los mismos pesos que en la Forja. La nueva carta se descubre en su propia animación y queda en el historial alquímico.

## Cómo se calcula una fusión

1. El motor ordena los dos identificadores de material. Invertirlos conserva la fórmula y el retrato de cada desenlace. Fusionar dos cartas iguales requiere dos copias.
2. El motor suma un punto si los rasgos coinciden o pertenecen a la misma familia, otro si los atributos principales difieren y otro si las categorías son distintas.
3. La rareza normal parte de la media de las rarezas de los materiales, redondeada hacia abajo. Sube un grado si la afinidad llega a dos puntos. Una fórmula registrada puede fijar la rareza. El resultado queda a un grado como máximo por encima del mejor material y para una mítica hacen falta dos materiales épicos o míticos.
4. El motor reparte un presupuesto interno de aptitudes (Fuerza, Guardia e Ingenio) ponderando las estadísticas de los dos materiales y la especialidad. Cada atributo recibe al menos 2 puntos y como máximo el 58 % del presupuesto, redondeado hacia arriba.
5. La quimera conserva hasta tres rasgos. Tiene una habilidad activa, heredada de uno de los materiales o definida por su fórmula. La habilidad suma hasta un 30 % a su aporte en las expediciones que piden su atributo (Fuerza → Fuerza, Guardia → Defensa, Ingenio → Magia).
6. Al confirmar se consumen dos cartas y se añade una. La tarifa se fija con la rareza del material de mayor nivel. Las cartas base son generación 0 y una quimera puede llegar a generación 4. Dos materiales distintos deben tener linajes separados si alguno es una quimera. La Forja aplica 95 % de éxito y 5 % de aberración a toda pareja válida, incluidas dos copias de la misma variante.

| Rareza | Presupuesto interno de aptitudes | Costo de forja si es la mayor rareza de los materiales |
| --- | ---: | ---: |
| Común | 12 | 18 óbolos |
| Poco común | 15 | 24 óbolos |
| Rara | 18 | 30 óbolos |
| Épica | 21 | 38 óbolos |
| Mítica | 24 | 48 óbolos |

El **Arcanolobo** combina el olfato del Lobo con la especialidad del Alquimista. Su fórmula da prioridad a Ingenio y fija la habilidad Olfato alquímico, que suma un 30 % en las expediciones de Magia. Su rareza es rara y cuesta 24 óbolos porque su material de mayor rareza, el Alquimista, es poco común.

## Variantes, perfiles y diagnóstico

Antes, cada pareja tenía una única fusión exitosa y repetirla podía mejorar su retrato. Ahora la fórmula original o fusión clásica sigue disponible y cada variante descubierta tiene su propio nivel de retrato. La combinación se identifica por los dos materiales ordenados. La especie permite agrupar cartas de distintos orígenes. La variante conserva sus progenitores y resulta siempre de una generación superior a ambos, incluso si comparte especie y arte con una carta base.

La calidad conceptual reparte 55, 30, 12 y 3 puntos entre común, poco común, rara y excepcional. Si falta algún nivel, su peso se redistribuye proporcionalmente entre los niveles disponibles. Las variantes de un mismo nivel se reparten el peso de ese nivel. Estas probabilidades se aplican después de un éxito. La rareza y los atributos de expedición siguen las reglas anteriores.

`docs/fusion-variants.js` registra las familias de hibridación, antropomorfización, linaje humanoide, transferencia de profesión, equipamiento, estructuras portátiles, transmutación, construcción viviente, manifestación elemental o divina y simbiosis. También incluye evoluciones y especies ancestrales, mitológicas y convergentes. Entre los resultados figuran Kitsune, Ortro, el lobo terrible y Dragón. Las 496 parejas de cartas base generan entre 1 y 8 opciones por pareja. La ampliación selectiva añade interpretaciones por aptitud y anatomía, instituciones de oficio y convergencias a Grifo y Esfinge. Las generaciones posteriores se calculan a demanda.

`docs/creature-concepts.js` registra los aportes del catálogo y limita la herencia a seis aportes inmediatos, con cupos por clase de rasgo. Las reglas filtran la compatibilidad con la anatomía y la función del resultado. `docs/creature-profiles.js` define los roles, las estadísticas y las familias de capacidades reutilizables. Un perfil de combate reparte entre seis atributos el presupuesto de la generación (200, 250, 300, 350 o 400), más 0 a 20 puntos por rareza. El rol principal, el secundario y la naturaleza ajustan la distribución dentro de límites comunes. El costo de despliegue orientativo va de 1 a 5 según la generación. La calidad conceptual queda fuera del cálculo.

La Arena adapta los roles, la movilidad, las afinidades y las capacidades de `getCreatureProfiles(card).combat` al combate por rondas. `getCreatureProfiles(card).utility` expone suministro, transporte, investigación, protección y otras capacidades de utilidad. Las expediciones usan los mismos seis atributos y las habilidades del catálogo.

Abre `/diagnostics.html` en el mismo servidor local (no se publica) para comparar éxitos y aberraciones, inspeccionar perfiles y descargar cada grupo en JSON. Una variante exitosa puede añadirse como progenitor para explorar generaciones posteriores. El ensayo de esencia permite seleccionar cinco aberraciones de parejas distintas y ejecutar Alquimia en memoria. Abre `/aberraciones.html` para ver las ocho pinturas del piloto.

Las variantes alternativas se representan con SVG locales que emplean siluetas, estructuras y rasgos anatómicos según el concepto. Las convergencias comparten el arte de la especie cuando coincide con el resultado. La fusión clásica y las históricas conservan las pinturas, los retratos WebP y los niveles que les corresponden. El catálogo genera únicamente las parejas consultadas y limita las cachés de variantes y retratos.

La tasa de Forja se configura por separado para G1, G2, G3 y G4. Alquimia garantiza el éxito cuando la esencia conserva al menos una pareja válida. Las reglas, el barrido y la migración están documentados en el informe. [Aberraciones y esencias](ABERRACIONES.md)

## Arena

Abre **Arena** en el menú o `/arena.html` en el servidor local. Elige un contrato contra bots, prepara la escuadra y gana puntos de rango, óbolos o sobres sellados de primer triunfo. [Arena, auditoría de perfiles y balance](ARENA.md)

## Sobres

La tienda ofrece ocho sobres de cinco a diez cartas base. Los paquetes de cinco y diez reducen el precio total un 5 % y un 10 %, respectivamente. El juego guarda los sobres sellados y permite abrir una compra, todos los de un tipo o todos los almacenados. El Quimérico nuevo reserva una de sus diez plazas para una carta rara o superior. Consulta `/pack-lab.html` para explorar probabilidades y simular aperturas en el servidor local. [Reglas, precios y análisis](SOBRES.md)

## Ampliar el catálogo

- **Añadir una profesión, un animal o una deidad.** Añade una fila a `CARDS` con un identificador único y estable, su familia, rareza, tres atributos, rasgos y habilidad. Usa los presupuestos de la tabla. El identificador también es la clave predeterminada de su ilustración. La carta entra automáticamente en los sobres que admiten esa rareza y familia y recibe fusiones con todo el catálogo.
- **Añadir un rasgo.** Decláralo en `TRAITS`. Su familia agrupa rasgos afines para la Forja. Para usarlo en un reto, asigna su clave a `trait` en una ruta de `EXPEDITION_ROUTES`; el equipo que lo tenga suma un 15 %.
- **Añadir una habilidad.** Declárala en `ABILITIES` con un atributo y una bonificación de 1 a 3. Después referencia su identificador en las cartas y fórmulas que la utilicen.
- **Registrar una fórmula.** Añade una entrada a `RECIPES` con dos identificadores de material y el nombre del resultado. Puedes definir descripción, rareza, habilidad, ilustración y rasgos destacados. `specialization` acepta un atributo y un peso de 0 a 6 que ajusta la distribución de puntos sin cambiar el presupuesto.
- **Añadir un sobre o una ruta.** Usa una nueva entrada de `SHOP_PACKS` en `docs/pack-config.js` o de `EXPEDITION_ROUTES` en `docs/expeditions.js`. Cada peso positivo del sobre necesita al menos una carta compatible con la rareza y familia indicadas. Mantén accesible la Senda del recolector al ajustar precios y recompensas.
- **Mantener compatibilidad.** Conserva los identificadores publicados. Las quimeras descubiertas se guardan con sus propios atributos y habilidad. Si vas a eliminar cartas, renombrar identificadores o cambiar el esquema de guardado, añade una migración en `loadGame`.

Por ejemplo, una profesión nueva que reutiliza rasgos y habilidad existentes se añade a `CARDS` con una sola entrada de datos.

```js
card("jardinera", "Jardinera", "human", 0, stats(3, 4, 5),
  ["adaptacion", "curacion"], "improvisar",
  "Reconoce qué plantas prosperan cuando cambia el terreno."),
```

Si quieres que con el Ajolote tenga nombre y habilidad propios, registra su cruce en `RECIPES`. El resultado sigue usando las reglas de herencia y presupuesto.

```js
{
  parents: ["jardinera", "ajolote"],
  name: "Guardiana del Humedal",
  rarity: 1,
  ability: "branquias",
  description: "Recupera los humedales a partir de brotes y tejidos que vuelven a crecer.",
},
```

### Retratos de cartas y quimeras

Añade un perfil en `docs/portrait-profiles.js` con el mismo identificador que la carta base. `face` define su contorno, `features` ordena sus distintivos por prioridad y `colors` guarda sus colores base, de sombra y de luz. `accent` da color a los detalles, `texture` define el acabado y `visual` describe la apariencia en español. Puedes reutilizar las formas y motivos de los perfiles existentes.

Las 496 fusiones clásicas de primera generación tienen su propio WebP inicial. Hay 44 cruces con pintura dedicada, incluidas las 12 fórmulas especiales, y 452 retratos generados individualmente y guardados como WebP. Las aberraciones muestran ocho pinturas del piloto corregido y una histórica. Siete pinturas históricas quedan en el archivo de revisión y sus fichas muestran un SVG que hace visible la disfunción. [Revisión de aberraciones](REVISION-ABERRACIONES.md)

La composición generada integra la anatomía, los rasgos y los objetos de ambos materiales. Conserva su apariencia al volver a cargar y se dibuja cuando la interfaz la necesita. Un linaje puede aportar el hocico de chacal y el otro la balanza de un abogado. El perfil de incompatibilidad define la estructura imposible de cada aberración.

Guarda la ilustración de la carta base en `docs/assets/<id>.webp`. Una fórmula puede usar el retrato generado o declarar una ilustración propia mediante `art`. El arreglo opcional `artVariants` admite las claves de archivo de los niveles refinado y magistral, en ese orden. Cada repetición guarda el mejor nivel del retrato en la partida. El retrato se comparte entre las copias de la misma quimera y los atributos conservan sus valores.

Para añadir una pintura a un cruce existente, registra el identificador de la carta y las claves de archivo en `PORTRAIT_OVERRIDES` de `docs/fusion-paintings.js`. Si amplías el catálogo base, puedes volver a preparar sus retratos WebP con `node scripts/bake-portraits.mjs`. El comando opcional requiere `@napi-rs/canvas` en el equipo de desarrollo. `QUIMERARIA_CANVAS` admite la ruta de una instalación local de ese módulo.

Configura `nameMotif` como `[raíz, forma, epíteto]` en una carta nueva para personalizar las palabras que aporta al generador de nombres. Cuando falta, el generador usa el nombre y los rasgos de la carta.

La auditoría de fusiones recoge los criterios artísticos y los dos retratos piloto. El lote 03 tiene un informe propio con el barrido de las 496 parejas y los resultados añadidos. [Auditoría de fusiones](AUDITORIA-FUSIONES.md) · [Ampliación del lote 03](AMPLIACION-FUSIONES-03.md)

La [guía artística](GUIA-ARTISTICA.md) describe el estilo y el formato. En el servidor local, abre `/lote-01.html`, `/lote-02.html`, `/lote-03.html`, `/lote-04.html` o `/lote-05.html` para revisar las pinturas y sus fichas. El recuento de cobertura por variante y archivo está en `/diagnostics.html#art-coverage`. [Producción del lote 04](LOTE-ARTISTICO-04.md) · [Producción del lote 05](LOTE-ARTISTICO-05.md)

## Comprobar cambios

Ejecuta la verificación del catálogo, la economía y las reglas desde la raíz con Node.js 22 o superior.

```sh
node tests/balance.mjs
node tests/portraits.mjs
node tests/alchemy.mjs
node tests/static.mjs
node --test tests/ritual.mjs
node --test tests/variants.mjs
node --test tests/art-batches.mjs
node --test tests/aberrations.mjs
node --test tests/combat.mjs
node --test tests/playback.mjs
node --test tests/packs.mjs
node --test tests/arena.mjs
node --test tests/health.mjs
node --test tests/expeditions.mjs
node --test tests/vfx.mjs
node --test tests/saved-lists.mjs
node --test tests/backup.mjs
node --test tests/progression.mjs
node --test tests/lore.mjs
node --test tests/interface.mjs
```

Las pruebas cubren probabilidades y progresión, la mejora de las quimeras, el tutorial, las expediciones por tiempo, ilustraciones y linajes, migración de partidas, consumo de recursos y recuperación de una revelación pendiente. Tras ajustar los costos, revisa la distribución de rarezas, la garantía de los sobres y la recuperación de moneda.

## Ritmo de la Arena

La Arena usa reglas propias (`ARENA_RULES` en `docs/arena-config.js`): 75 % más daño, curaciones y escudos 30 % más fuertes, presión que sube desde la ronda 5 y un límite de 12 rondas en el que gana quien conserve más vida. Los combates duran de 3 a 7 rondas en promedio.

Cada victoria suma bonos a los óbolos base (`ARENA_BONUSES`): victoria fulminante (hasta 4 rondas, +50 %) o rápida (hasta 6, +25 %), sin bajas (+25 %), racha (+10 % por victoria seguida, hasta +50 %) y 20 óbolos por la primera victoria del día. Se cobran igual en automático y a mano. `node scripts/arena-sim.mjs 150` simula combates por rango y dificultad y resume rondas, victorias y óbolos.

## Publicación

`node scripts/build-static.mjs` copia `docs/` en `dist/` y quita las páginas de desarrollo (diagnóstico, laboratorio de sobres, galerías de lotes y herramientas de prueba). Falla si una página pública enlaza alguna de ellas.

El flujo `.github/workflows/pages.yml` ejecuta las pruebas, prepara `dist/` y lo publica en GitHub Pages en cada cambio de `main`. Para usarlo hay que elegir una sola vez **Settings → Pages → Build and deployment → Source: GitHub Actions**. Así el público solo ve el juego.

En local, `docs/diagnostics.html` incluye herramientas de prueba: expediciones rápidas, terminar las expediciones en curso, +500 óbolos, curar todas las cartas y empezar una partida nueva.
