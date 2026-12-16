// Historias de las cartas base y fragmentos que heredan sus quimeras.
// place: lugar con preposición · habit: infinitivo · quirk: presente, 3.ª persona
// gift: lo que se hereda · love/fear: sustantivo con artículo · deed: pretérito, 3.ª persona
// sound: sustantivo con artículo indefinido.

export const BASE_LORE = {
  civil: {
    origin: "Benito Arcos vendía sopa en el mercado de Puerto Salobre y nunca quiso aventuras. Una caravana de expedicionarios le preguntó por el camino y él, por no quedar mal, se ofreció a acompañarlos «solo hasta la esquina». La esquina quedaba a cuarenta leguas.",
    life: "Desde entonces lleva una libreta con las costumbres de cada pueblo: dónde se saluda con la mano, dónde con la cabeza y dónde conviene no saludar. Siempre trae una cuchara de repuesto, por si alguien se presenta con hambre.",
    deeds: "Evitó una guerra entre dos aldeas del valle cuando descubrió que las dos llamaban «hogaza» a cosas distintas. Hoy esas aldeas celebran juntas el Día de la Hogaza, y lo invitan a comer.",
    place: ["en los mercados de Puerto Salobre", "en cualquier cocina donde haya una olla al fuego"],
    habit: ["preguntarle el nombre a todo el mundo", "preparar sopa para quien llegue tarde", "apuntar las costumbres de cada lugar"],
    quirk: ["saluda a los desconocidos como si fueran viejos amigos", "lleva siempre una cuchara de repuesto", "se aprende los cumpleaños de todo el campamento"],
    gift: ["una paciencia que desarma a cualquiera", "el don de caerle bien a todo el mundo"],
    love: ["la sopa de lentejas", "las conversaciones largas junto al fuego"],
    fear: ["los silencios incómodos", "quedarse sin cucharas"],
    deed: ["evitó una pelea entre dos aldeas con una olla de sopa", "convenció a un oso hambriento de que no valía la pena discutir", "consiguió que tres caravanas rivales compartieran campamento"],
    sound: "una charla amable sobre el clima"
  },
  obrero: {
    origin: "Ramiro aprendió a levantar andamios antes que a leer. Lo llaman Cuña desde que sostuvo con el hombro el dintel del Puente quebrado durante toda una tarde, mientras los demás cruzaban por una sola viga.",
    life: "Duerme poco, come mucho y cuenta los clavos de memoria. Desconfía de cualquier pared que no haya golpeado con los nudillos y silba cada vez que una viga cruje, para que la viga sepa que la está escuchando.",
    deeds: "Reconstruyó en una sola noche el muelle de Puerto Salobre después de la gran marea, con las tablas de tres barcos hundidos. El muelle sigue en pie y todavía huele un poco a pescado.",
    place: ["entre los andamios del Puente quebrado", "en las obras que nadie más quiere terminar"],
    habit: ["golpear cada pared con los nudillos", "contar clavos de memoria", "apuntalar lo que todavía no se ha caído"],
    quirk: ["le habla a las vigas cuando crujen", "lleva una cuña de madera en cada bolsillo", "come el doble cuando el trabajo es difícil"],
    gift: ["unos hombros capaces de sostener un dintel", "un instinto infalible para saber qué va a ceder primero"],
    love: ["el olor a madera recién cortada", "los almuerzos abundantes"],
    fear: ["los techos que crujen sin motivo", "los planos dibujados a mano alzada"],
    deed: ["sostuvo un dintel entero mientras evacuaban una mina", "levantó un puente provisional con dos troncos y una cuerda", "reconstruyó un muelle en una sola noche"],
    sound: "un silbido corto para avisar a las vigas"
  },
  alquimista: {
    origin: "Ilse creció en las minas de Vetaclara, donde distinguía los minerales por el olor antes de verlos. Su primer crisol fue un casco de minero abollado, y su primera fusión, un accidente que le dejó las cejas chamuscadas para siempre.",
    life: "Su cuaderno guarda 312 recetas, de las que funcionan 40. Las otras, asegura, «funcionarán». Duerme con un frasco de sal de Vetaclara bajo la almohada, por si alguna idea necesita estabilizarse a medianoche.",
    deeds: "Fue la primera persona en unir a dos seres vivos sin destruirlos. De aquel experimento salió el diseño del crisol que hoy usa la Forja, y también la regla de no fusionar nada antes del desayuno.",
    place: ["en los laboratorios de Vetaclara", "junto a cualquier crisol encendido"],
    habit: ["oler los minerales antes de usarlos", "anotar recetas que todavía no funcionan", "remover el crisol en sentido contrario a las agujas del reloj"],
    quirk: ["tiene las cejas chamuscadas desde niña", "huele cada frasco antes de abrirlo", "murmura proporciones mientras come"],
    gift: ["un olfato capaz de reconocer un mineral por su vapor", "una curiosidad que no sabe cuándo detenerse"],
    love: ["el burbujeo de una mezcla a punto de estabilizarse", "los cuadernos con muchas páginas en blanco"],
    fear: ["los crisoles que se enfrían de golpe", "una receta que funciona a la primera, porque no se fía"],
    deed: ["estabilizó una fusión que estaba a punto de estallar", "convirtió un pozo envenenado en agua potable", "diseñó el crisol que hoy usa la Forja"],
    sound: "un burbujeo de matraz"
  },
  mago: {
    origin: "Orvel pasó veinte años en el Observatorio sellado intentando descifrar la escritura de sus umbrales. Cuando por fin la entendió, descubrió que decía «empujar». Desde entonces es el mago más humilde del valle.",
    life: "Habla en voz baja para no despertar a las runas de su bastón, que tienen mal genio. Colecciona puertas que no llevan a ninguna parte y las guarda, cerradas, en un granero.",
    deeds: "Abrió el Umbral celeste con una sola palabra que jamás ha querido repetir. Dice que no fue para tanto. Las tres personas que estaban presentes no han vuelto a hablar del tema.",
    place: ["en las torres del Observatorio sellado", "frente a puertas que nadie sabe abrir"],
    habit: ["leer inscripciones en voz muy baja", "trazar runas en el polvo con el dedo", "probar cada puerta dos veces"],
    quirk: ["le pide perdón a su bastón cuando lo deja caer", "nunca dice una palabra mágica dos veces", "colecciona llaves de cerraduras que ya no existen"],
    gift: ["la paciencia de quien estudió una puerta durante veinte años", "un bastón con runas de muy mal carácter"],
    love: ["los manuscritos antiguos con letra difícil", "el silencio de una biblioteca vacía"],
    fear: ["las puertas que se abren solas", "que alguien lea en voz alta su cuaderno de runas"],
    deed: ["abrió un umbral con una sola palabra", "selló una grieta del Observatorio antes de que se escapara lo que había detrás", "descifró una advertencia que llevaba siglos sin leerse"],
    sound: "un susurro de conjuro"
  },
  abogado: {
    origin: "Leandro Pliego ganó su primer pleito a los nueve años: defendió a un gato acusado de robar pescado y demostró que el pescado, técnicamente, se había ido solo. El gato todavía lo visita.",
    life: "Viste de negro, lleva sellos de cera en todos los bolsillos y lee la letra pequeña incluso en las etiquetas de los frascos. Nunca firma nada sin leerlo tres veces; una vez tardó un día entero en aceptar una invitación a cenar.",
    deeds: "Negoció con la Esfinge el paso de una caravana entera gracias a un tecnicismo sobre lo que cuenta como «acertijo». La Esfinge sigue molesta, pero respeta el contrato.",
    place: ["en los tribunales de Puerto Salobre", "frente a cualquier frontera custodiada"],
    habit: ["leer la letra pequeña", "sellar acuerdos con cera roja", "buscar contradicciones en lo que dicen los demás"],
    quirk: ["firma todo con tres rúbricas distintas", "nunca dice «sí» sin añadir «según los términos»", "colecciona sellos de lacre de ciudades lejanas"],
    gift: ["un olfato infalible para las contradicciones", "la capacidad de convertir una discusión en un contrato"],
    love: ["los documentos bien redactados", "una buena objeción en el momento justo"],
    fear: ["los acuerdos de palabra", "la tinta que se corre con la lluvia"],
    deed: ["negoció el paso de una caravana ante una esfinge", "defendió con éxito a un gato acusado de robo", "deshizo con un solo argumento un contrato abusivo"],
    sound: "un carraspeo antes de una objeción"
  },
  medica: {
    origin: "Remedios llegó al Crisol Errante como paciente, con una fiebre que nadie sabía curar. Se curó sola, a fuerza de leer todos los libros del campamento, y se quedó para curar a los demás.",
    life: "Lleva vendas en cada bolsillo y una lista con los nombres de quienes no pudo salvar. La relee cada noche, no para castigarse, sino para recordar por qué sigue despierta cuando todos duermen.",
    deeds: "Durante la Peste de Ceniza atendió al campamento entero sin dormir en seis días. Cuando por fin se sentó, se quedó dormida con una venda a medio enrollar en las manos, y nadie se atrevió a quitársela.",
    place: ["en la enfermería del Crisol Errante", "junto a cualquiera que esté herido"],
    habit: ["revisar el pulso de todo el que pasa", "enrollar vendas mientras conversa", "preparar infusiones para los turnos de noche"],
    quirk: ["lleva vendas en cada bolsillo", "no deja que nadie diga «no es nada» sin revisarlo", "guarda una lista de nombres que relee cada noche"],
    gift: ["unas manos firmes incluso a oscuras", "la calma de quien ha visto lo peor y sigue adelante"],
    love: ["el primer suspiro tranquilo de un paciente", "las infusiones de manzanilla"],
    fear: ["las fiebres que no ceden", "llegar tarde"],
    deed: ["atendió a un campamento entero durante seis días sin dormir", "cosió una herida a la luz de una luciérnaga", "convirtió una cueva en hospital durante una tormenta"],
    sound: "un «a ver, déjame ver eso»"
  },
  herrera: {
    origin: "Brasa nació junto a una fragua y, según su madre, su primer llanto sonó como un martillo sobre el yunque. A los siete años ya templaba clavos; a los doce, reparaba las rejas de la ciudad.",
    life: "Canta mientras trabaja, siempre la misma canción y siempre desafinada. El metal, dice, la entiende igual. Tiene las manos llenas de pequeñas quemaduras y una memoria exacta de cada espada que ha arreglado.",
    deeds: "Forjó la reja que todavía cierra la Necrópolis sumergida. Nadie ha conseguido abrirla desde fuera, y por lo que se oye por las noches, tampoco desde dentro.",
    place: ["junto a la fragua de la calle de los Martillos", "donde haya metal que reparar"],
    habit: ["templar metal al ritmo de una canción", "reparar herramientas ajenas sin que se lo pidan", "probar el filo de todo lo que toca"],
    quirk: ["canta desafinado mientras martillea", "reconoce cada espada que ha reparado", "se calienta las manos en las brasas como si nada"],
    gift: ["unos brazos templados como el acero", "un oído capaz de saber si un metal está bien templado"],
    love: ["el chispazo de un buen martillazo", "las herramientas bien cuidadas"],
    fear: ["el óxido", "que alguien use un cuchillo bueno para abrir latas"],
    deed: ["forjó una reja que nadie ha podido abrir", "reparó la espada de un capitán en plena batalla", "templó en una noche las herramientas de toda una mina"],
    sound: "un martillazo sobre el yunque"
  },
  cartografa: {
    origin: "Aurelia dibujó su primer mapa en el dorso de una carta de amor que nunca envió. El mapa era mucho mejor que la carta, así que se dedicó a lo primero.",
    life: "Recuerda rutas que la lluvia borra y anota los nombres que tienen los caminos en cada estación. Siempre lleva tres brújulas, porque dice que una sola miente y dos se pelean.",
    deeds: "Trazó la única ruta conocida hasta la Cumbre de los dioses. Tardó once años y gastó catorce pares de botas. El mapa original está en la Forja, enmarcado, con una mancha de té en la esquina.",
    place: ["en los caminos que no aparecen en ningún mapa", "en lo alto de cualquier colina con buena vista"],
    habit: ["dibujar mapas en cualquier superficie", "contar los pasos entre dos árboles", "comparar tres brújulas antes de decidir"],
    quirk: ["lleva siempre tres brújulas", "le pone nombre a cada sendero", "no puede ver una montaña sin calcular su altura"],
    gift: ["una memoria capaz de guardar rutas que la lluvia borra", "un sentido de la orientación que nunca falla"],
    love: ["un mapa recién terminado", "los cruces de caminos sin señal"],
    fear: ["la niebla espesa", "los mapas mal escalados"],
    deed: ["trazó la ruta hasta la Cumbre de los dioses", "sacó a una caravana de un laberinto de cañones", "encontró un paso que llevaba un siglo perdido"],
    sound: "un «por aquí no, por allá»"
  },
  musico: {
    origin: "Nilo tocaba la flauta en las bodas de Puerto Salobre hasta que descubrió que, si daba con la nota justa, una caravana entera marchaba al mismo paso. Desde entonces lo contratan los expedicionarios, no los novios.",
    life: "Afina el laúd cada mañana y se pone de mal humor si alguien silba fuera de tono. Conoce una canción para cada cosa: para caminar, para cruzar ríos, para que se duerman los niños y para que se despierten los guardias.",
    deeds: "Mantuvo unida una formación durante tres días de ventisca cantando la misma copla, una y otra vez. Nadie se perdió. Pero varios expedicionarios todavía tienen pesadillas con el estribillo.",
    place: ["en las bodas y los muelles de Puerto Salobre", "al frente de cualquier marcha larga"],
    habit: ["afinar el laúd al amanecer", "marcar el ritmo con el pie", "inventar coplas sobre lo que ve"],
    quirk: ["se ofende si alguien silba desafinado", "tiene una canción para cada ocasión", "tararea cuando está nervioso"],
    gift: ["un oído capaz de distinguir un paso fuera de ritmo", "una voz que se oye por encima del viento"],
    love: ["un coro improvisado junto al fuego", "los instrumentos bien afinados"],
    fear: ["el silencio absoluto", "que alguien aplauda a destiempo"],
    deed: ["mantuvo unida una formación durante una ventisca cantando", "calmó a un rebaño en estampida con una nana", "despertó a un campamento dormido justo antes de una emboscada"],
    sound: "una copla pegadiza"
  },
  arquitecta: {
    origin: "Celestina leyó ruinas antes que libros. De niña jugaba a adivinar cómo habían sido los edificios caídos del valle, y casi siempre acertaba.",
    life: "Lleva un compás colgado del cuello y lo mide todo, incluso a la gente que le cae mal. Sus planos tienen notas al margen como «aquí va una ventana, porque sí».",
    deeds: "Diseñó las casas que viajan sobre el lomo del Crisol Errante. Ninguna se ha caído nunca, aunque dos se han perdido y nadie sabe muy bien cómo.",
    place: ["entre las ruinas del valle", "sobre los tejados del Crisol Errante"],
    habit: ["medir todo con su compás", "reconstruir ruinas de memoria", "dibujar ventanas donde no las hay"],
    quirk: ["lleva un compás colgado del cuello", "no soporta las paredes torcidas", "llama por su nombre a cada edificio que diseña"],
    gift: ["un ojo que reconstruye un edificio a partir de sus huellas", "un sentido del equilibrio que no falla"],
    love: ["los planos limpios", "las bóvedas que resisten sin columnas"],
    fear: ["los cimientos mal hechos", "que alguien pinte una pared sin preguntar"],
    deed: ["diseñó las casas que viajan sobre un mamut", "reconstruyó un templo entero a partir de sus escombros", "levantó un refugio para cincuenta personas en una tarde"],
    sound: "un «¿quién ha dejado esto torcido?»"
  },
  lobo: {
    origin: "Lo encontraron cachorro junto a la Senda del recolector, solo y aullando a una manada que no volvía. Lo adoptó la manada de la Escarcha Alta, que nunca le preguntó de dónde venía.",
    life: "Da tres vueltas antes de echarse a dormir y aúlla cada vez que alguien desafina. Conoce el olor de cada miembro del campamento y se pone nervioso si falta alguno a la hora de cenar.",
    deeds: "Guió a una caravana perdida en la ventisca siguiendo el olor del pan recién hecho. Desde entonces, en la Escarcha Alta se deja una hogaza en la ventana cada noche de tormenta.",
    place: ["en los bosques de la Escarcha Alta", "a orillas de la Senda del recolector"],
    habit: ["dar tres vueltas antes de echarse a dormir", "seguir rastros de varios días", "contar a los miembros de su manada"],
    quirk: ["aúlla cada vez que alguien desafina", "se pone nervioso si falta alguien a la hora de cenar", "recuerda el olor de cada persona que ha conocido"],
    gift: ["un olfato capaz de seguir un rastro de tres días", "la lealtad de quien nunca abandona a su manada"],
    love: ["la primera nevada del año", "dormir apretado contra los suyos"],
    fear: ["quedarse solo", "los cascabeles"],
    deed: ["guió a una caravana perdida siguiendo el olor del pan", "encontró a un niño perdido bajo la nieve", "defendió el campamento de una manada rival"],
    sound: "un aullido largo"
  },
  zorro: {
    origin: "Nadie sabe de dónde salió el zorro, y él se encarga de que siga así: cada vez que alguien se lo pregunta, cuenta una historia distinta. En la última versión era hijo de un rey y de una tormenta.",
    life: "Memoriza las rutas de escape de cada lugar al que entra, incluido el baño. Esconde cosas brillantes por todo el campamento y luego finge sorpresa cuando alguien las encuentra.",
    deeds: "Le robó el sombrero al juez de Puerto Salobre en plena sesión y nadie se dio cuenta hasta que el juez se levantó a dictar sentencia. El sombrero apareció un mes después, en la cabeza de una estatua.",
    place: ["en los callejones de Puerto Salobre", "en cualquier sitio con dos salidas"],
    habit: ["memorizar las rutas de escape", "esconder cosas brillantes", "inventarse su propio pasado"],
    quirk: ["cuenta una historia distinta cada vez que le preguntan por su origen", "nunca se sienta de espaldas a la puerta", "finge sorpresa cuando encuentran lo que escondió"],
    gift: ["un oído capaz de oír una conversación a tres calles", "un talento natural para desaparecer"],
    love: ["las bromas bien preparadas", "los objetos que brillan"],
    fear: ["las habitaciones con una sola puerta", "que alguien descubra su verdadera historia"],
    deed: ["robó el sombrero de un juez en plena sesión", "despistó a una patrulla entera con huellas falsas", "encontró un atajo que no aparecía en ningún mapa"],
    sound: "un chillido burlón"
  },
  buho: {
    origin: "Bruma anidaba en la torre del Observatorio sellado y, según cuentan, aprendió a leer mirando por encima del hombro de Orvel el mago. Todavía corrige su ortografía.",
    life: "Duerme de día, vigila de noche y gira la cabeza de una forma muy inquietante cuando alguien miente. Los niños del campamento le dejan ratones de pan en la ventana, y Bruma finge no darse cuenta.",
    deeds: "Avisó a tiempo de la emboscada del Barranco de los fósiles: vio moverse una sombra que nadie más vio. Desde entonces, en el Crisol Errante nadie hace guardia nocturna sin Bruma.",
    place: ["en lo alto de la torre del Observatorio sellado", "en las ramas más altas del bosque"],
    habit: ["vigilar en silencio toda la noche", "girar la cabeza para mirar hacia atrás", "planear sin hacer ruido"],
    quirk: ["gira la cabeza de forma inquietante cuando alguien miente", "corrige la ortografía de los demás", "solo come lo que caza en silencio"],
    gift: ["unos ojos que distinguen un ratón a la luz de la luna", "un vuelo completamente silencioso"],
    love: ["las noches sin luna", "los libros abiertos que nadie vigila"],
    fear: ["los faroles que se encienden de golpe", "el ruido de las campanas"],
    deed: ["avisó de una emboscada que nadie más vio", "guió a una patrulla de noche a través del bosque", "encontró un mapa robado en la torre del Observatorio"],
    sound: "un ulular grave"
  },
  oso: {
    origin: "Tronco se despertó de la hibernación once días antes de tiempo, de mal humor y con hambre, y bajó al Crisol Errante a quejarse. Le dieron miel. Se quedó.",
    life: "Se rasca contra los pinos más viejos y abraza a quien le da miel, quiera o no. En invierno duerme tanto que los niños lo usan de colchón, y él gruñe en sueños sin despertarse.",
    deeds: "Atravesó un muro de zarzas de cien pasos para rescatar a una cría de ciervo. Luego se la devolvió a su madre sin comérsela, lo que en el bosque todavía se considera un acontecimiento.",
    place: ["en los pinares del valle", "cerca de cualquier colmena"],
    habit: ["rascarse la espalda contra los pinos viejos", "buscar colmenas", "dormir inviernos enteros"],
    quirk: ["abraza a quien le da miel, quiera o no", "gruñe en sueños sin despertarse", "se despierta de mal humor y se le pasa con comida"],
    gift: ["una fuerza capaz de abrir camino entre las zarzas", "una piel que soporta los inviernos más largos"],
    love: ["la miel de flores silvestres", "las siestas largas al sol"],
    fear: ["las abejas enfadadas", "despertar antes de tiempo"],
    deed: ["atravesó un muro de zarzas para rescatar a una cría", "apartó un árbol caído que bloqueaba el camino", "espantó a una manada de lobos solo con un rugido"],
    sound: "un gruñido somnoliento"
  },
  pulpo: {
    origin: "Ocho escapó de un acuario de Puerto Salobre desenroscando la tapa desde dentro. Esa misma noche volvió para liberar a todos los demás peces, uno por uno.",
    life: "Cambia de color según su humor: rojo si se enfada, azul si está tranquilo y a rayas cuando miente. Guarda sus tesoros en una vasija rota y no deja que nadie la toque.",
    deeds: "Cubrió la retirada de una expedición entera en la Necrópolis sumergida con una nube de tinta del tamaño de una catedral. Los expedicionarios salieron morados, pero salieron todos.",
    place: ["en los muelles de Puerto Salobre", "en las galerías de la Necrópolis sumergida"],
    habit: ["desenroscar tapas", "esconderse en vasijas rotas", "cambiar de color para pasar desapercibido"],
    quirk: ["se vuelve de color rojo cuando se enfada", "se pone a rayas cuando miente", "no deja que nadie toque su vasija"],
    gift: ["ocho brazos capaces de abrir cualquier cerradura", "una tinta que oscurece el agua al instante"],
    love: ["las vasijas antiguas", "los objetos que se pueden desarmar"],
    fear: ["las redes", "los acuarios con tapa de rosca"],
    deed: ["cubrió una retirada con una nube de tinta", "liberó a todo un acuario en una noche", "abrió desde dentro una cerradura sumergida"],
    sound: "un burbujeo nervioso"
  },
  ajolote: {
    origin: "El ajolote vivía en un canal olvidado de las chinampas del valle, sonriendo a todo el que pasaba. Durante años nadie le devolvió la sonrisa, y él siguió sonriendo de todos modos.",
    life: "Regenera todo lo que pierde y no le guarda rencor a nadie: dice que no vale la pena si todo vuelve a crecer. Cuida el agua del manantial como si fuera su casa, porque lo es.",
    deeds: "Durante la defensa del manantial de la aldea perdió la cola tres veces, y tres veces le volvió a crecer. Al final, los atacantes se rindieron. No por miedo: por desconcierto.",
    place: ["en los canales de las chinampas", "en los manantiales de agua dulce"],
    habit: ["sonreírle a todo el que pasa", "cuidar el agua del manantial", "esperar sin prisa a que todo vuelva a crecer"],
    quirk: ["sonríe incluso cuando las cosas van mal", "no le guarda rencor a nadie", "se deja acariciar solo con las manos mojadas"],
    gift: ["un cuerpo que se regenera", "una calma a prueba de cualquier desastre"],
    love: ["el agua fresca y limpia", "que alguien le devuelva la sonrisa"],
    fear: ["el agua sucia", "los canales que se secan"],
    deed: ["defendió un manantial aunque perdió la cola tres veces", "limpió un canal entero en una semana", "rescató a un pescador que se había enredado bajo el agua"],
    sound: "un chapoteo alegre"
  },
  mamut: {
    origin: "El mamut lleva tanto tiempo caminando por las estepas de Hielomanso que recuerda cuando el hielo cubría todo el valle. Es el último de su manada, aunque nunca lo dice en voz alta.",
    life: "Camina siempre hacia el norte, despacio, y se detiene a oler los huesos de sus parientes cuando los encuentra. Los niños del Crisol Errante le trenzan el pelo con cintas, y él se queda muy quieto para que no se les deshaga.",
    deeds: "Sobre su lomo se levantó el primer Crisol Errante: un caserío entero que viaja con él de estepa en estepa. Lleva generaciones cargándolo y jamás ha dejado caer una sola casa.",
    place: ["en las estepas heladas de Hielomanso", "a la cabeza del Crisol Errante"],
    habit: ["caminar despacio hacia el norte", "oler los huesos de sus parientes", "rascarse contra las rocas heladas"],
    quirk: ["se queda quieto para que los niños le trencen el pelo", "barrita bajito cuando recuerda a su manada", "nunca pisa una flor si puede evitarlo"],
    gift: ["una memoria que llega hasta la última glaciación", "un lomo capaz de cargar un caserío entero"],
    love: ["la sal de las lagunas heladas", "el olor de la nieve recién caída"],
    fear: ["el deshielo", "olvidar los nombres de su manada"],
    deed: ["cargó un caserío entero de estepa en estepa", "abrió un paso en un glaciar empujando durante tres días", "protegió a una aldea entera de una avalancha"],
    sound: "un barritar grave"
  },
  velociraptor: {
    origin: "Lo sacaron del Barranco de los fósiles dentro de un huevo que alguien usaba de pisapapeles. El huevo se rompió durante una reunión muy aburrida, y nadie volvió a aburrirse en esa oficina.",
    life: "Es más pequeño de lo que la gente espera y más listo de lo que conviene: abre puertas, cajones y, una vez, una caja fuerte. Le gusta saltar de mueble en mueble para no tocar el suelo.",
    deeds: "Cruzó el Barranco de los fósiles saltando de roca en roca con un mensaje atado a la cola, ida y vuelta, antes de que terminara de hervir el agua del té.",
    place: ["entre las rocas del Barranco de los fósiles", "encima de los muebles, nunca en el suelo"],
    habit: ["saltar de roca en roca", "abrir puertas y cajones", "acechar antes de cada salto"],
    quirk: ["no soporta tocar el suelo si hay un mueble cerca", "abre cualquier cajón que encuentra", "golpea el suelo con la garra cuando se impacienta"],
    gift: ["un salto capaz de cruzar un barranco", "una astucia que abre cualquier cerradura"],
    love: ["los terrenos llenos de obstáculos", "los cajones con sorpresas"],
    fear: ["los suelos resbaladizos", "las reuniones aburridas"],
    deed: ["cruzó un barranco ida y vuelta antes de que hirviera el té", "abrió una caja fuerte sin herramientas", "dio caza al ladrón que asaltaba los almacenes"],
    sound: "un chasquido rápido"
  },
  triceratops: {
    origin: "Despertó en el Barranco de los fósiles cuando un derrumbe dejó al descubierto su nido. Tardó una semana en entender que ya no quedaba nadie como él, y otra más en decidir que eso no lo iba a detener.",
    life: "Embiste a todo lo que le asusta, incluidas las mariposas. Después se queda muy avergonzado y se sienta lejos, con la gola agachada, hasta que alguien le dice que no pasa nada.",
    deeds: "Sostuvo el portón de la aldea con la gola mientras evacuaban a los niños durante el ataque del invierno pasado. El portón quedó abollado. Él, no.",
    place: ["en el Barranco de los fósiles", "en las praderas al pie del barranco"],
    habit: ["embestir todo lo que le asusta", "pastar despacio al atardecer", "proteger a los más pequeños con la gola"],
    quirk: ["embiste a las mariposas y luego se avergüenza", "agacha la gola cuando se siente culpable", "se pone delante de cualquiera que parezca en peligro"],
    gift: ["unos cuernos que no retroceden ante nada", "una gola ósea capaz de sostener un portón"],
    love: ["los helechos tiernos", "que le rasquen detrás de la gola"],
    fear: ["las mariposas que vuelan de frente", "los derrumbes"],
    deed: ["sostuvo un portón con la gola durante una evacuación", "embistió a un depredador que acechaba a las crías", "abrió un camino entre rocas caídas"],
    sound: "un resoplido de advertencia"
  },
  anquilosaurio: {
    origin: "El anquilosaurio pasó millones de años dormido bajo la plaza del mercado. Cuando por fin despertó, nadie lo notó durante tres días: lo habían confundido con un banco.",
    life: "Es tan lento como imposible de mover: cuando se planta, la discusión termina. Todavía deja que la gente se siente sobre su espalda en la plaza, porque dice que se acostumbró.",
    deeds: "Resistió una avalancha entera en el Puente quebrado y luego se sacudió la nieve como si nada. Los expedicionarios que se refugiaron detrás de él le hicieron una placa de agradecimiento, que él usa de almohada.",
    place: ["en la plaza del mercado", "a la entrada del Puente quebrado"],
    habit: ["plantarse en medio del camino", "dormir siglos si nadie lo despierta", "dejar que la gente se siente encima"],
    quirk: ["no se mueve si no quiere moverse", "usa de almohada la placa que le regalaron", "agita la cola cuando oye su nombre"],
    gift: ["unas placas que resisten golpes desde cualquier ángulo", "una paciencia de millones de años"],
    love: ["las plazas tranquilas", "el sol de la tarde sobre las placas"],
    fear: ["que lo vuelvan a confundir con un banco", "los terremotos"],
    deed: ["resistió una avalancha entera", "bloqueó un desfiladero durante una retirada", "aguantó una tormenta de granizo protegiendo a una caravana"],
    sound: "un golpe sordo de cola"
  },
  megalodon: {
    origin: "Los pescadores de Puerto Salobre lo llaman la Sombra Larga. Lo vieron por primera vez la mañana en que el mar se retiró de golpe y dejó a la vista una aleta como una vela negra.",
    life: "Duerme en las fosas bajo la Necrópolis sumergida y solo sube a la superficie cuando huele tormenta. Los pescadores dejan de faenar esos días; no por miedo, dicen, sino por respeto.",
    deeds: "Arrastró de vuelta a mar abierto un barco encallado, con toda la tripulación a bordo rezando. Nadie sabe por qué lo hizo. La tripulación, por si acaso, se hizo vegetariana.",
    place: ["en las fosas bajo la Necrópolis sumergida", "en las corrientes frías de alta mar"],
    habit: ["patrullar las corrientes profundas", "subir a la superficie cuando huele tormenta", "seguir a los barcos a distancia"],
    quirk: ["sube a la superficie solo cuando se acerca una tormenta", "sigue a los barcos sin atacarlos", "deja que las rémoras viajen gratis"],
    gift: ["unas mandíbulas capaces de partir un mástil", "una fuerza que arrastra barcos enteros"],
    love: ["las tormentas en alta mar", "el silencio de las fosas profundas"],
    fear: ["las aguas poco profundas", "las redes de arrastre"],
    deed: ["arrastró un barco encallado de vuelta a mar abierto", "espantó a una flota pirata con una sola aparición", "rescató a un buzo atrapado en la Necrópolis"],
    sound: "un estruendo de oleaje"
  },
  rinoceronte_lanudo: {
    origin: "Lo encontraron dentro de un bloque de hielo durante el deshielo de Hielomanso, con una flor todavía entre los dientes. Nadie sabe qué flor era: no crece en ningún lugar conocido.",
    life: "Su pelaje guarda tan bien el calor que los niños se duermen encima de él en invierno, y él no se mueve hasta que despiertan. Busca por toda la estepa la flor que llevaba en la boca.",
    deeds: "Abrió un sendero en la ventisca para que pasara la caravana de mercaderes: embistió los ventisqueros uno a uno durante toda la noche, y al amanecer el camino estaba despejado.",
    place: ["en las llanuras de Hielomanso", "en los pasos de montaña cubiertos de nieve"],
    habit: ["buscar una flor que nadie conoce", "embestir los ventisqueros", "dejar que los niños duerman sobre su lomo"],
    quirk: ["no se mueve mientras alguien duerme encima", "huele todas las flores que encuentra", "resopla vapor cuando está contento"],
    gift: ["un pelaje que guarda el calor en plena ventisca", "un cuerno capaz de abrir paso en la nieve"],
    love: ["las flores de montaña", "los niños dormidos sobre su lomo"],
    fear: ["los inviernos sin nieve", "no volver a encontrar su flor"],
    deed: ["abrió un sendero en la ventisca embistiendo los ventisqueros", "mantuvo calientes a seis niños durante una noche helada", "rompió el hielo de un lago para rescatar a un ciervo"],
    sound: "un resoplido de vapor"
  },
  grifo: {
    origin: "Los relatos griegos y escitas cuentan que los grifos, con cuerpo de león y cabeza y alas de águila, custodiaban el oro de las montañas del norte. Este grifo custodia otra cosa: el nido vacío de sus padres, en lo alto del Paso de las Cornisas.",
    life: "Vuela al amanecer para revisar las cornisas y no soporta que nadie le toque las plumas sin pedir permiso. Es orgulloso, pero si alguien se pierde en la montaña, es el primero en salir a buscarlo.",
    deeds: "Llevó en sus garras a la cartógrafa Aurelia hasta la primera estación de la Cumbre de los dioses cuando a ella se le gastaron las botas. Todavía discuten sobre quién le debe el favor a quién.",
    place: ["en lo alto del Paso de las Cornisas", "en los riscos donde anidan las águilas"],
    habit: ["revisar las cornisas al amanecer", "vigilar desde las alturas", "afilar las garras contra la roca"],
    quirk: ["no deja que le toquen las plumas sin pedir permiso", "se ofende si alguien lo llama «pájaro»", "cuenta su oro aunque no tenga"],
    gift: ["unas garras capaces de sujetar una cornisa", "un vuelo que sube por encima de los pasos estrechos"],
    love: ["el viento de las cumbres", "el brillo del oro al sol"],
    fear: ["los nidos vacíos", "las jaulas"],
    deed: ["llevó a una cartógrafa hasta una cumbre imposible", "rescató a un pastor atrapado en una cornisa", "espantó a unos cazadores de nidos"],
    sound: "un graznido con rugido"
  },
  dragon: {
    origin: "Los dragones aparecen en mitos de medio mundo, casi siempre custodiando algo. Este custodia las brasas del primer fuego que encendió la Forja, y nadie se ha atrevido a decirle que ya no hace falta.",
    life: "Duerme enroscado sobre piedras calientes y lleva la cuenta exacta de cada moneda del valle, aunque no posee ninguna. Cuando está de buen humor, enciende las chimeneas del campamento con un estornudo.",
    deeds: "Fundió en una sola noche la nieve del Paso Blanco para que el agua bajara a los campos durante la sequía. Los campesinos le ofrecieron oro; él pidió que le pusieran su nombre a un pozo.",
    place: ["en las cuevas volcánicas sobre el valle", "junto a las brasas más antiguas de la Forja"],
    habit: ["dormir enroscado sobre piedras calientes", "contar monedas que no son suyas", "vigilar su territorio desde el aire"],
    quirk: ["enciende las chimeneas con un estornudo", "sabe cuántas monedas hay en el valle", "suelta humo por la nariz cuando se ríe"],
    gift: ["un aliento capaz de fundir la nieve", "unas alas que cubren el sol"],
    love: ["las piedras calientes", "que alguien le cuente bien su tesoro"],
    fear: ["la lluvia fría", "que alguien le diga que el fuego de la Forja ya no necesita guardián"],
    deed: ["fundió la nieve de un paso entero durante una sequía", "encendió todas las fraguas del valle en una noche", "espantó a una tormenta con un rugido"],
    sound: "un rugido con chispas"
  },
  fenix: {
    origin: "El fénix de los relatos antiguos arde y renace de sus propias cenizas. Este va ya por su vida número siete y se acuerda de todas, lo cual resulta un problema en las cenas, porque siempre tiene una anécdota de hace cuatrocientos años.",
    life: "Cada pocos siglos arde y renace; mientras tanto, colecciona en una caja las plumas de sus vidas anteriores. Dice que la tercera fue la más aburrida.",
    deeds: "Devolvió el calor a la aldea de Hielomanso el invierno en que se apagaron todos los fuegos: se posó en la plaza y ardió hasta que la gente pudo volver a encender sus hogares.",
    place: ["en las cumbres donde amanece primero", "en los nidos de ceniza del Umbral celeste"],
    habit: ["contar anécdotas de hace siglos", "guardar plumas de sus vidas anteriores", "volver a empezar cuando todo parece perdido"],
    quirk: ["recuerda todas sus vidas anteriores", "brilla un poco más cuando está contento", "se niega a hablar de su tercera vida"],
    gift: ["un fuego del que brotan plumas nuevas", "la certeza de que siempre se puede volver a empezar"],
    love: ["los amaneceres", "las cenas largas con buenas historias"],
    fear: ["el agua helada", "aburrirse como en su tercera vida"],
    deed: ["devolvió el fuego a una aldea helada", "renació en mitad de una batalla perdida", "iluminó el camino de una caravana durante una noche sin luna"],
    sound: "un canto que crepita"
  },
  esfinge: {
    origin: "Según el mito griego, la esfinge de Tebas devoraba a quien no resolvía su acertijo, hasta que Edipo dio con la respuesta. Esta esfinge es una pariente lejana, y cambió la regla: quien falla, invita a cenar.",
    life: "Vigila la entrada del Observatorio sellado y se aburre muchísimo cuando nadie viene. A veces se inventa acertijos nuevos y se los plantea a las piedras, por practicar.",
    deeds: "Planteó un acertijo tan bueno que el abogado Leandro Pliego tardó cuatro años en encontrarle un tecnicismo. Lo considera su mayor victoria, aunque al final perdiera.",
    place: ["a la entrada del Observatorio sellado", "frente a las puertas más antiguas del valle"],
    habit: ["plantear acertijos a quien pasa", "vigilar entradas antiguas", "inventar enigmas nuevos para las piedras"],
    quirk: ["contesta las preguntas con otras preguntas", "se aburre si nadie intenta pasar", "lleva la cuenta de quién le debe una cena"],
    gift: ["una mente que pone a prueba a cualquiera", "una mirada que adivina lo que alguien esconde"],
    love: ["un buen acertijo sin resolver", "las cenas que le deben"],
    fear: ["que alguien conteste sin pensar", "las respuestas obvias"],
    deed: ["planteó un acertijo que tardó cuatro años en resolverse", "protegió el Observatorio de unos saqueadores", "descubrió a un espía con una sola pregunta"],
    sound: "un «¿qué camina con cuatro patas por la mañana?»"
  },
  sirena: {
    origin: "En la Odisea, las sirenas cantaban para atraer a los marinos hasta las rocas. Esta sirena canta justo para lo contrario: avisa a los barcos de Puerto Salobre de dónde están los arrecifes.",
    life: "Se orienta por los ecos de las cuevas inundadas y colecciona las campanas de los barcos hundidos. Cada campana tiene un nombre, y ella se sabe la historia de todas.",
    deeds: "Durante la Niebla Larga guio a puerto a toda la flota pesquera, cantando desde la escollera hasta quedarse sin voz. No se perdió ni un solo bote.",
    place: ["en las cuevas inundadas de la costa", "junto a la escollera de Puerto Salobre"],
    habit: ["cantar para avisar a los barcos", "coleccionar campanas de barcos hundidos", "orientarse por los ecos"],
    quirk: ["le pone nombre a cada campana que encuentra", "tararea cuando hay niebla", "se ofende si comparan su voz con la de sus antepasadas"],
    gift: ["un canto que atraviesa la niebla", "un oído que lee los ecos del agua"],
    love: ["las campanas de bronce", "las noches de luna sobre el mar"],
    fear: ["los barcos que no escuchan", "la niebla sin viento"],
    deed: ["guio a puerto a una flota entera durante la niebla", "encontró un barco hundido siguiendo el eco de su campana", "advirtió a tiempo de una tormenta"],
    sound: "un canto marino"
  },
  quetzalcoatl: {
    origin: "En las tradiciones mesoamericanas, Quetzalcóatl es la serpiente emplumada: viento como Ehécatl, señor del conocimiento y héroe que, según los relatos, enseñó a la gente a cultivar el maíz y a contar el tiempo.",
    life: "En Quimeraria sopla sobre el valle al amanecer. Se sabe por dónde pasó porque las plumas de todos los pájaros quedan apuntando en la misma dirección.",
    deeds: "Los relatos antiguos cuentan que bajó al Mictlán, el inframundo, a recuperar los huesos de las generaciones pasadas para dar vida a una humanidad nueva. Aquí dicen que, de vuelta, se detuvo a enseñarle a la Forja a no desperdiciar nada.",
    place: ["en los vientos que bajan de la Cumbre de los dioses", "sobre los campos de maíz del valle"],
    habit: ["soplar sobre el valle al amanecer", "enseñar a contar el tiempo", "recoger lo que otros dan por perdido"],
    quirk: ["deja las plumas de los pájaros apuntando en la misma dirección", "habla con el viento como con un viejo amigo", "nunca pasa dos veces por el mismo camino"],
    gift: ["un viento que anuncia lo que va a venir", "plumas que guardan la sabiduría de los antiguos"],
    love: ["el maíz recién cosechado", "los amaneceres sobre el valle"],
    fear: ["el aire quieto", "que se olvide lo aprendido"],
    deed: ["bajó al inframundo a recuperar los huesos de los antiguos", "enseñó a una aldea a cultivar en terrazas", "desvió una tormenta lejos del valle"],
    sound: "un silbido de viento entre plumas"
  },
  anubis: {
    origin: "Para el antiguo Egipto, Anubis, con cabeza de chacal, presidía el embalsamamiento y guiaba a los difuntos. En la Sala de las Dos Verdades pesaba su corazón frente a la pluma de Maat.",
    life: "En Quimeraria custodia la Necrópolis sumergida y conoce el nombre de cada uno de los que descansan allí. Visita sus tumbas una por una, en orden, y nunca se salta ninguna.",
    deeds: "Devolvió al mundo de los vivos a un niño que se había perdido en la necrópolis: lo guio hasta la salida solo con el olfato y le pidió que no le contara a nadie que lo había visto sonreír.",
    place: ["en las galerías de la Necrópolis sumergida", "en los umbrales entre el día y la noche"],
    habit: ["pesar corazones frente a una pluma", "visitar las tumbas en orden", "guiar a quien se ha perdido"],
    quirk: ["conoce el nombre de cada difunto de la necrópolis", "no soporta que alguien se salte la fila", "sonríe solo cuando nadie mira"],
    gift: ["un olfato que guía entre la vida y la muerte", "una balanza que nunca miente"],
    love: ["el orden de los rituales", "el silencio de las tumbas"],
    fear: ["los nombres olvidados", "una balanza mal calibrada"],
    deed: ["guio a un niño perdido fuera de la necrópolis", "juzgó con justicia a un ladrón de tumbas", "devolvió a su lugar una momia que había salido a pasear"],
    sound: "un gruñido solemne de chacal"
  },
  atenea: {
    origin: "Según el mito griego, Atenea nació de la cabeza de Zeus, ya adulta y con armadura. Diosa de la sabiduría, de la estrategia y de los oficios, ganó la ciudad de Atenas al regalarle un olivo.",
    life: "En Quimeraria visita los talleres de noche y deja resueltos los problemas de quien se quedó dormido pensando en ellos. Su lechuza la acompaña siempre y discute con Bruma, el búho del Observatorio.",
    deeds: "Se dice que escribió las reglas de la Arena: antes de ella se peleaba sin turnos, sin mandos y sin ganas de repetir. Ahora hay estrategia, y la gente vuelve.",
    place: ["en los talleres de los oficios", "en las salas de estrategia de la Arena"],
    habit: ["resolver problemas ajenos por la noche", "planificar cada movimiento", "tejer mientras piensa"],
    quirk: ["deja resueltos los problemas de quien se queda dormido", "nunca empieza una pelea sin un plan", "discute con los búhos sobre quién es más sabio"],
    gift: ["una estrategia que prevé tres movimientos por delante", "unas manos que dominan cualquier oficio"],
    love: ["los olivos", "un problema bien planteado"],
    fear: ["las batallas sin sentido", "los tejidos mal rematados"],
    deed: ["escribió las reglas de la Arena", "ganó una ciudad regalando un olivo", "diseñó la defensa que salvó el Puente quebrado"],
    sound: "una orden clara y tranquila"
  },
  thor: {
    origin: "En la mitología nórdica, Thor es el dios del trueno, hijo de Odín y protector de los humanos con su martillo Mjölnir. Según el mito, en el Ragnarök se enfrentará a la serpiente Jörmungandr.",
    life: "Viaja en un carro tirado por dos cabras que, según el mito, puede comerse por la noche y resucitar por la mañana siempre que nadie les rompa los huesos. En Quimeraria las cabras están hartas del truco.",
    deeds: "Partió en dos con un solo martillazo la tormenta que amenazaba al Crisol Errante. Media tormenta cayó sobre el mar; la otra media, por desgracia, sobre su propio carro.",
    place: ["entre las nubes de tormenta", "en la cima de la Cumbre de los dioses"],
    habit: ["lanzar el martillo y esperar a que vuelva", "desafiar a las tormentas", "comer como diez guerreros"],
    quirk: ["se le eriza la barba antes de cada trueno", "no soporta que le toquen el martillo", "cuenta la misma batalla de forma distinta cada vez"],
    gift: ["un martillo que siempre vuelve a su mano", "una fuerza capaz de partir una tormenta"],
    love: ["los banquetes", "el olor del aire antes de un trueno"],
    fear: ["perder el martillo", "las serpientes demasiado largas"],
    deed: ["partió en dos una tormenta con un martillazo", "protegió una aldea de un gigante de hielo", "levantó una roca que diez caballos no movían"],
    sound: "un trueno lejano"
  }
};

// Historias propias de formas reconocidas, por clave de variante o de receta.
export const SPECIAL_LORE = {
  "fusion(alquimista+lobo)": {
    origin: "El Arcanolobo es la fórmula más antigua del registro de la Forja. Ilse la alquimista quería un ayudante que oliera los reactivos peligrosos antes que ella; el lobo solo quería las sobras de la cena. Los dos consiguieron lo que buscaban.",
    life: "Distingue un veneno de un remedio por el vapor y gruñe a cualquier frasco mal etiquetado. Duerme junto al crisol, porque le gusta el calor y porque no se fía de nadie más para vigilarlo.",
    deeds: "Olió una fuga de gas en las minas de Vetaclara y sacó a rastras a tres mineros antes de la explosión. Desde entonces, en Vetaclara no se enciende una lámpara sin que el Arcanolobo dé su permiso."
  },
  "variant(fusion(alquimista+mamut);laboratory)": {
    origin: "El primer laboratorio ambulante nació porque Ilse se cansó de cargar frascos. Le pidió al mamut que la llevara a ella y a sus reactivos; el mamut aceptó, y el laboratorio fue creciendo sobre su lomo frasco a frasco.",
    life: "La trompa del mamut abre y cierra las válvulas sin que nadie se lo pida. Si un reactivo burbujea demasiado, se detiene en seco hasta que todo vuelve a la calma.",
    deeds: "Destiló, en plena marcha por la estepa, el antídoto que salvó a una aldea entera de un pozo envenenado."
  },
  "variant(fusion(alquimista+mamut);siege)": {
    origin: "Nadie quería construir un cañón alquímico, pero los saqueadores de la estepa no dejaron otra opción. El mamut fue el único capaz de aguantar el retroceso.",
    life: "Odia el ruido de su propio cañón y se tapa los oídos con la trompa cada vez que dispara. Cuando no hay peligro, lo usa para regar los huertos.",
    deeds: "Con un solo disparo de pólvora verde derribó la torre de los saqueadores sin herir a nadie: el humo hizo que todos salieran corriendo."
  },
  "variant(fusion(alquimista+mamut);settlement)": {
    origin: "El Asentamiento del Crisol Errante empezó con una tienda de campaña atada al lomo de un mamut. Hoy es un caserío con talleres, depósitos, una enfermería y una escuela donde los niños aprenden a leer con el vaivén de cada paso.",
    life: "Camina despacio para que no se derramen las sopas ni se caigan los libros. Los contrapesos que cuelgan a sus costados suenan como campanas, y por ese sonido se sabe en la estepa que el Crisol viene de camino.",
    deeds: "Lleva generaciones cruzando Hielomanso sin perder una sola casa. Cuando la gran ventisca cerró todos los caminos, el asentamiento siguió avanzando, y con él, todo un pueblo."
  },
  "variant(fusion(alquimista+mamut);transmuted)": {
    origin: "En las minas de Vetaclara, un mamut bebió de un manantial saturado de sal alquímica. A la mañana siguiente sus colmillos se habían vuelto de cristal, y su pelaje guardaba el calor como una estufa.",
    life: "Sus vetas brillan cuando está nervioso y se apagan cuando duerme. Los mineros lo usan para encontrar filones: donde el mamut brilla más, hay mineral.",
    deeds: "Desvió con los colmillos de cristal un derrumbe que habría sepultado la galería principal de Vetaclara."
  },
  "variant(fusion(alquimista+mamut);practitioner)": {
    origin: "El Destilador de Marfil aprendió alquimia mirando trabajar a Ilse durante años. Un día se levantó sobre las patas traseras, tomó la retorta con la trompa y terminó él la receta. Le salió mejor.",
    life: "Usa la trompa como tercera mano y no soporta que lo interrumpan mientras destila. Tiene su propio cuaderno, escrito con una letra enorme.",
    deeds: "Inventó una pomada contra la congelación que hoy usa todo Hielomanso; la receta sigue siendo un secreto que solo comparte con otros mamuts."
  },
  "variant(fusion(alquimista+mamut);kin)": {
    origin: "En las aldeas de Hielomanso se dice que hay familias de alquimistas con sangre de mamut. Se les reconoce por el pelo abundante, los colmillos cortos y una paciencia que no se acaba nunca.",
    life: "Trabaja en invierno sin abrigo, porque su propio pelo le basta, y huele los minerales con la misma precisión que su abuela Ilse.",
    deeds: "Mantuvo encendido el crisol de la aldea durante la noche más fría del siglo, calentándolo con su propio cuerpo."
  },
  "variant(fusion(alquimista+mamut);colossus)": {
    origin: "El Coloso Alquímico es lo que ocurre cuando alguien intenta construir un mamut sin tener un mamut. Placas de piedra, cristal y un núcleo de reactivos que late como un corazón.",
    life: "No duerme, no come y no sabe muy bien qué hacer cuando no le encargan nada, así que se queda quieto en mitad del camino, mirando el horizonte.",
    deeds: "Sostuvo sobre sus hombros el techo del laboratorio de Vetaclara durante tres días, mientras los alquimistas sacaban todos sus cuadernos."
  },
  kitsune: {
    origin: "En la tradición japonesa, el kitsune es un zorro con poderes mágicos que gana colas con los años, hasta nueve, y que puede cambiar de forma o crear ilusiones. Muchos relatos lo asocian con Inari, la deidad del arroz.",
    life: "Cuenta sus colas cada mañana para ver si le ha salido una nueva. Engaña a quien se lo merece y protege a quien le cae bien, aunque nunca dice cuál de las dos cosas está haciendo.",
    deeds: "Mantuvo perdidos a unos ladrones durante tres días en un bosque que solo tenía diez árboles."
  },
  orthros: {
    origin: "En el mito griego, Ortro era el perro de dos cabezas que vigilaba el ganado del gigante Gerión, hermano del famoso Cerbero. Heracles lo venció en uno de sus trabajos.",
    life: "Sus dos cabezas casi nunca están de acuerdo: una quiere dormir y la otra quiere vigilar. Han resuelto turnarse, lo que lo convierte en el mejor guardián del valle.",
    deeds: "Vigiló a la vez la puerta norte y la puerta sur del Crisol Errante durante la noche de los saqueadores, y no se coló nadie."
  },
  "dire-wolf": {
    origin: "El lobo terrible existió de verdad: vivió en América durante la última glaciación y era más robusto que los lobos actuales. Se conservan cientos de esqueletos en los pozos de alquitrán de La Brea.",
    life: "Caza en manada como sus primos pequeños, pero con una mandíbula capaz de sujetar presas enormes. Mira a los lobos actuales con una mezcla de cariño y decepción.",
    deeds: "Guio a su manada a través de una estepa helada siguiendo el rastro de un rebaño que había pasado una semana antes."
  },
  cerbero: {
    origin: "En el mito griego, Cerbero es el perro de tres cabezas que custodia la entrada del Hades para que los muertos no salgan. Capturarlo fue el último de los doce trabajos de Heracles.",
    life: "Ahora vigila la Necrópolis sumergida bajo las órdenes de Anubis. Cada cabeza se encarga de un turno, y las tres comparten una debilidad: la música, que las duerme.",
    deeds: "Detuvo a un ladrón de tumbas que llevaba años saqueando la necrópolis. Le bastó con ladrar tres veces a la vez."
  },
  ahuizotl: {
    origin: "En la tradición mexica, el ahuízotl es una criatura acuática parecida a un perro, con manos y una mano extra al final de la cola, que arrastra al fondo a quien se acerca demasiado a la orilla.",
    life: "Vigila los canales de las chinampas y protege a los ajolotes. Solo arrastra al agua a quienes la ensucian, y luego los devuelve a la orilla, empapados y arrepentidos.",
    deeds: "Salvó el manantial de la aldea de unos contrabandistas que querían desviarlo, uno a uno, sin que ninguno llegara a verlo."
  },
  simurgh: {
    origin: "En la mitología persa, el simurgh es un ave enorme y benévola, a veces descrita con cabeza de perro y garras de león, tan antigua que ha visto el mundo destruirse tres veces. En el Shahnameh cría al héroe Zal.",
    life: "Anida en el árbol más alto del valle y cura con sus plumas a quien se lo pide de verdad. Conoce todas las lenguas y no presume de ninguna.",
    deeds: "Crió a un niño abandonado en la montaña hasta que pudo volver con su familia, igual que hizo con Zal, según el mito."
  },
  kraken: {
    origin: "El kraken es el monstruo marino de los relatos escandinavos, un cefalópodo tan grande que los marineros lo confundían con una isla. Se decía que vivía frente a las costas de Noruega y Groenlandia.",
    life: "Duerme en las fosas bajo la Necrópolis sumergida y, cuando se estira, el nivel del mar sube un poco en Puerto Salobre. Los pescadores ya lo tienen apuntado en su calendario.",
    deeds: "Una flota pirata echó el ancla sobre su espalda pensando que era una isla. Al día siguiente, la flota estaba en la playa, ordenada por tamaños."
  },
  jormungandr: {
    origin: "En la mitología nórdica, Jörmungandr es la serpiente de Midgard, tan larga que rodea el mundo y se muerde su propia cola. Es la enemiga destinada de Thor en el Ragnarök.",
    life: "Rodea el valle entero cuando duerme, y por eso los caminos de Quimeraria dan un rodeo extraño cerca de la costa. Tiene una relación complicada con los truenos.",
    deeds: "Cuando se movió por primera vez, el mar subió hasta las puertas de Puerto Salobre. Desde entonces, se pasea con cuidado."
  },
  wyvern: {
    origin: "El guiverno es un dragón de la heráldica europea con dos patas en lugar de cuatro, alas y una cola acabada en punta. Aparecía en los escudos de armas de familias y ciudades.",
    life: "Le gusta posarse en lo alto de las torres para que lo pinten, porque le recuerda a su época en los escudos. Caza al amanecer y duerme en las almenas.",
    deeds: "Defendió la torre del Observatorio sellado de una bandada de cuervos ladrones, uno a uno, durante una semana."
  },
  aker: {
    origin: "Para el antiguo Egipto, Aker era una deidad de la tierra y del horizonte, representada a menudo como dos leones sentados espalda con espalda que vigilan el lugar por donde sale y por donde se pone el sol.",
    life: "Una mitad mira al amanecer y la otra al atardecer, así que nunca se le escapa nada. Duerme poco, porque siempre hay un horizonte que vigilar.",
    deeds: "Mantuvo abierto el paso entre la noche y el día durante el eclipse que asustó al valle, y el sol volvió a salir."
  },
  smilodon: {
    origin: "El esmilodonte, el famoso «tigre dientes de sable», vivió en América durante la última glaciación. Sus colmillos superiores podían medir más de veinte centímetros.",
    life: "Pasa el día tumbado al sol y se mueve muy poco, pero cuando se mueve, nadie se lo esperaba. Cuida sus colmillos con un esmero casi ridículo.",
    deeds: "Ahuyentó a un oso cavernario que había ocupado la mejor cueva del valle, solo enseñándole los dientes."
  },
  "oso-cavernario": {
    origin: "El oso cavernario vivió en Europa durante la última glaciación. Era más grande que el oso pardo y, a pesar de su tamaño, se alimentaba sobre todo de plantas. Muchos de sus restos se han encontrado en cuevas.",
    life: "Vive en las cuevas del Barranco de los fósiles, entre los huesos de sus antepasados, y se ofende si alguien insinúa que come carne.",
    deeds: "Descubrió una cueva llena de pinturas antiguas y se quedó a vivir allí para protegerla."
  },
  elasmotherium: {
    origin: "El elasmotherium fue un rinoceronte gigante de las estepas de Eurasia con un único cuerno enorme en la frente. Por eso a veces lo llaman el «unicornio siberiano».",
    life: "Recorre Hielomanso con la cabeza baja, y todos los ventisqueros se apartan a su paso. A los niños les dice que es un unicornio, y no está del todo equivocado.",
    deeds: "Abrió con su cuerno un túnel a través de un glaciar para que la caravana de invierno llegara a tiempo."
  },
  utahraptor: {
    origin: "El utahraptor fue el más grande de los dromeosáuridos, los parientes del velociraptor. Vivió hace unos 130 millones de años en lo que hoy es Utah, y medía unos seis metros.",
    life: "Le molesta muchísimo que lo confundan con su primo pequeño. Vigila las rutas desde los terraplenes y caza en grupo con una coordinación impecable.",
    deeds: "Se aferró con las garras a un terraplén que se derrumbaba y sostuvo la cuerda de la expedición hasta que todos subieron."
  },
  "variant(fusion(abogado+anubis);divine)": {
    origin: "Anubis sabe que el día que el abogado Leandro Pliego se presente ante su balanza querrá negociar. Por si acaso, se adelantó: así nació el Oráculo del Voto, un juez que entiende de pactos tanto como de corazones.",
    life: "Pesa sellos de cera en una balanza funeraria y lee los pactos que cada difunto dejó sin cumplir. Nadie cruza hasta que todo está en regla.",
    deeds: "Anuló un contrato maldito que llevaba tres generaciones atando a una familia de Puerto Salobre."
  },
  "hundred-pieces": {
    origin: "Dos talleres de Atenea se pasaron un siglo jugando la misma partida. El tablero acabó cobrando vida, y la Estratega de las Cien Piezas es lo que salió de él.",
    life: "Despliega su égida como un tablero y mueve hilos que reproducen el terreno. Nunca pierde, pero a veces deja ganar a los niños.",
    deeds: "Planeó la defensa del Puente quebrado con cien piezas de bronce y no perdió ninguna."
  },
  "echo-trial": {
    origin: "Dos esfinges se plantearon el mismo acertijo a la vez y ninguna supo responder. Del eco de aquella pregunta nació la Esfinge del Eco.",
    life: "Repite cada pregunta tres veces, cada vez con un significado distinto. Quien la entiende a la primera, puede pasar.",
    deeds: "Descubrió a un impostor que se hacía pasar por embajador porque contestó demasiado rápido."
  },
  convergence: {
    origin: "No nació como {species}: llegó a serlo. Sus progenitores, {A} y {B}, eran muy distintos, pero el crisol encontró en los dos el mismo camino, y la criatura lo recorrió hasta el final.",
    life: "Se comporta como cualquier {species} de los relatos, aunque a veces, sin saber por qué, {quirk}. Eso lo heredó de {heir}.",
    deeds: "Los demás de su especie tardaron en aceptar a la criatura, hasta que una vez {deed}. Desde entonces nadie discute de dónde viene."
  }
};

// Hazañas propias de las manifestaciones divinas, por clave de variante.
export const DIVINE_LORE = {
  "divine-manifest": [
    { origin: "Cuando dos dioses del valle se encontraron en la Cumbre de los dioses, ninguno quiso cederle el paso al otro. Discutieron durante siete días, y de la discusión nació {name}.",
      life: "Conserva la majestad de {A} y la voluntad de {B}. Los peregrinos de la Cumbre le dejan ofrendas, y {name} las reparte entre quienes suben con hambre.",
      deeds: "Detuvo una avalancha que bajaba hacia el Crisol Errante con un solo gesto, y luego se fue sin esperar las gracias." },
    { origin: "{name} apareció en el cielo la noche en que la tormenta y el silencio cayeron juntos sobre el valle. Nadie la invocó; simplemente llegó.",
      life: "Vigila desde lo alto y baja solo cuando algo está fuera de lugar. Se le reconoce por el viento que la precede y por el silencio que deja.",
      deeds: "Restauró el equilibrio entre la noche y el día después del eclipse que asustó a todo el valle." }
  ]
};
