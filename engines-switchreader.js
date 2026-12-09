window.CLASSIC_LANGUAGES = {};

function crEscapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  }[c]));
}

function crColourLettersHtml(letters, group, prefix, under) {
  let html = "";
  let i = 0;
  while (i < letters.length) {
    let j = i;
    while (j < letters.length && group[j] === group[i] && (!under || under[j] === under[i])) j++;
    const piece = crEscapeHtml(letters.slice(i, j).join(""));
    let part = group[i] ? '<span class="' + prefix + group[i] + '">' + piece + "</span>" : piece;
    if (under && under[i]) part = '<span class="' + prefix + under[i] + '">' + part + "</span>";
    html += part;
    i = j;
  }
  return html;
}

// ═══════════════════════════════════════════════════════════════
//  1. FRENCH (SwitchReader Classic)
// ═══════════════════════════════════════════════════════════════
(function() {
  const FR_WORDS = {};
  function frAdd(group, colour, words) {
    words.split(" ").forEach(w => {
      FR_WORDS[w] = [group, colour];
      FR_WORDS[w.replace(/'/g, "\u2019")] = [group, colour];
    });
  }
  frAdd("articles", "m", "le un du au");
  frAdd("articles", "f", "la une");
  frAdd("articles", "e", "les des aux l'");
  frAdd("possessives", "m", "mon ton son");
  frAdd("possessives", "f", "ma ta sa");
  frAdd("possessives", "e", "mes tes ses nos vos notre votre leur leurs");
  frAdd("demonstratives", "m", "ce cet");
  frAdd("demonstratives", "f", "cette");
  frAdd("demonstratives", "e", "ces");

  const FR_CE_SKIP = new Set("qui que qu dont est sont n ne soit sera était fut".split(" "));
  const FR_FEMININE_ENDINGS = ["tions", "tion", "sions", "sion", "esses", "esse", "euses", "euse", "trices", "trice", "aisons", "aison"];
  const FR_NOT_FEMININE = new Set("cesse blesse dresse faisons défaisons refaisons satisfaisons plaisons".split(" "));
  const FR_MASCULINE_ENDINGS = ["ages", "age", "ismes", "isme", "eaux", "eau"];
  const FR_NOT_MASCULINE = new Set("page pages plage plages cage cages image images nage nages rage sage sages sauvage sauvages peau peaux eau eaux".split(" "));

  const FR_FALSE_FRIENDS = new Set();
  "pain raisin prune préservatif collège librairie crayon stage patron location tissu bague glace médecin ordonnance blessure injure déception conférence"
    .split(" ").forEach(w => { FR_FALSE_FRIENDS.add(w); FR_FALSE_FRIENDS.add(w + "s"); });

  const FR_ETRE = new Set("suis es est sommes êtes sont étais était étions étiez étaient serai seras sera serons serez seront serais serait serions seriez seraient fus fut fûmes fûtes furent sois soit soyons soyez soient".split(" "));
  const FR_ADVERBS = new Set("pas jamais plus déjà encore toujours bien vite enfin souvent tôt tard très assez trop si".split(" "));
  const FR_PARTICIPLES = new Set("parti partie partis parties sorti sortie sortis sorties venu venue venus venues devenu devenue devenus devenues revenu revenue revenus revenues descendu descendue descendus descendues mort morte morts mortes".split(" "));

  function frenchIsParticiple(c) {
    return (c.length >= 3 && /^.{2,}(é|ée|és|ées)$/.test(c)) || FR_PARTICIPLES.has(c);
  }
  function frenchParticipleEnd(c) {
    if (/ées$/.test(c)) return [3, "f"];
    if (/ée$/.test(c)) return [2, "f"];
    if (/és$/.test(c)) return [2, "m"];
    if (/é$/.test(c)) return [1, "m"];
    if (/es$/.test(c)) return [2, "f"];
    if (/e$/.test(c)) return [1, "f"];
    return [1, "m"];
  }

  const FR_LIAISON_WORDS = new Set("les des ces mes tes ses nos vos leurs aux deux trois nous vous ils elles dans sans sous chez très un mon ton son on en".split(" "));
  const FR_LIAISON_ADJECTIVES = new Set("petit grand bon".split(" "));
  const FR_DETERMINERS = new Set("un une le la les mon ton son ma ta sa ce cet cette ces des du notre votre leur".split(" "));
  const FR_NO_LIAISON_NEXT = new Set("et onze onzième oui ouais haricot haricots hache haine hall halle hamster handicap hanche hangar hareng harpe hasard hâte haut haute hauts hautes hérisson héros hibou hockey homard honte hors huit huitième hurler hurlement housse havre héron hêtre hollandais hongrie".split(" "));

  const FR_MONO_E = new Set("le de ne je me te se ce que".split(" "));
  const FR_SILENT_EXCEPTIONS = new Set("plus fils sens ours bus tennis lys as os mars six dix tous index virus cursus bonus campus jadis maïs hélas atlas express stress gaz quiz hiver enfer cher hier amer super cancer fier mer fer ver".split(" "));

  function frenchEndSilent(core, n) {
    if (FR_SILENT_EXCEPTIONS.has(core) || n < 3) return null;
    if (n >= 4 && /[aeiouyéèêàâîïôûùümnr](ts|ds|ps|gs)$/.test(core)) return [n - 2, n];
    if (n >= 4 && /es$/.test(core)) return [n - 2, n];
    if (/[^s]s$/.test(core)) return [n - 1, n];
    if (/[xz]$/.test(core)) return [n - 1, n];
    if (/e$/.test(core) && !FR_MONO_E.has(core)) return [n - 1, n];
    if (n >= 4 && /er$/.test(core)) return [n - 1, n];
    return null;
  }

  function renderFrench(text, on) {
    const parts = text.normalize("NFC").split(/([\p{L}\p{M}]+['\u2019]?)/u);
    const wordAt = [];
    for (let i = 1; i < parts.length; i += 2) wordAt.push(i);
    const coreOf = s => s.toLowerCase().replace(/['\u2019]$/, "");
    const isElided = s => /['\u2019]$/.test(s);
    const onlySpace = s => /^\s+$/.test(s);
    const aux = {}, participle = {}, liaison = {}, skip = {};

    wordAt.forEach((pos, k) => {
      const c = coreOf(parts[pos]);
      const elided = isElided(parts[pos]);
      const nextPos = wordAt[k + 1];
      if (!elided && FR_ETRE.has(c)) {
        for (let j = k + 1; j < wordAt.length; j++) {
          if (!onlySpace(parts[wordAt[j] - 1])) break;
          const next = coreOf(parts[wordAt[j]]);
          if (!isElided(parts[wordAt[j]]) && frenchIsParticiple(next)) { aux[pos] = true; participle[wordAt[j]] = true; break; }
          if (!FR_ADVERBS.has(next)) break;
        }
      }
      if (c === "ce" && nextPos && onlySpace(parts[nextPos - 1]) && FR_CE_SKIP.has(coreOf(parts[nextPos]))) skip[pos] = true;
      const afterHyphen = /[-\u2010\u2011]$/.test(parts[pos - 1]);
      const canLink = !elided && !afterHyphen && nextPos && onlySpace(parts[nextPos - 1]) && !isElided(parts[nextPos])
        && /^[aeiouyàâäéèêëîïôöùûüœæh]/i.test(parts[nextPos]) && !FR_NO_LIAISON_NEXT.has(coreOf(parts[nextPos]));
      if (canLink && FR_LIAISON_WORDS.has(c)) liaison[pos] = true;
      if (canLink && FR_LIAISON_ADJECTIVES.has(c)) {
        const prevPos = wordAt[k - 1];
        if (prevPos && onlySpace(parts[pos - 1]) && FR_DETERMINERS.has(coreOf(parts[prevPos]))) liaison[pos] = true;
      }
    });

    return parts.map((piece, i) => {
      if (i % 2 === 0) return crEscapeHtml(piece);
      const lower = piece.toLowerCase();
      const letters = Array.from(piece);
      const low = Array.from(lower);
      const n = letters.length;
      const elided = /['\u2019]$/.test(piece);
      const nc = elided ? n - 1 : n;
      const core = elided ? lower.slice(0, -1) : lower;
      const group = new Array(n).fill("");
      const under = new Array(n).fill("");
      const paint = (from, to, name) => { for (let x = from; x < to; x++) group[x] = name; };

      if (on.accents) letters.forEach((ch, idx) => { if (/[éèêëàâîïôûùüÿ]/i.test(ch)) group[idx] = "a"; });
      if (!elided && on.feminine && !FR_NOT_FEMININE.has(core)) {
        const ending = FR_FEMININE_ENDINGS.find(e => core.endsWith(e) && nc > e.length);
        if (ending) paint(nc - ending.length, nc, "f");
      }
      if (!elided && on.masculine && !FR_NOT_MASCULINE.has(core)) {
        const ending = FR_MASCULINE_ENDINGS.find(e => core.endsWith(e) && nc > e.length);
        if (ending) paint(nc - ending.length, nc, "m");
      }
      if (participle[i] && on.etre) {
        const end = frenchParticipleEnd(core);
        paint(n - end[0], n, end[1]);
      }
      const known = FR_WORDS[lower];
      if (known && !skip[i] && on[known[0]]) paint(0, n, known[1]);
      if (on.que && (lower === "que" || lower === "qu'" || lower === "qu\u2019")) paint(0, n, "q");
      if (on.falsefriends && !elided && FR_FALSE_FRIENDS.has(core)) paint(0, n, "b");
      if (liaison[i] && on.liaison) under[n - 1] = "l";
      if (on.silent && !elided) {
        const cut = frenchEndSilent(core, nc);
        if (cut) for (let x = cut[0]; x < cut[1]; x++) if (!group[x] && !under[x]) group[x] = "g";
        low.forEach((ch, idx) => {
          if (ch === "h" && (idx === 0 || !/[cpts]/.test(low[idx - 1])) && !group[idx]) group[idx] = "g";
        });
      }
      const html = crColourLettersHtml(letters, group, "fr-", under);
      return aux[i] && on.etre ? '<span class="fr-u">' + html + "</span>" : html;
    }).join("");
  }

  window.CLASSIC_LANGUAGES.french = {
    name: "French",
    langCode: "fr-FR",
    dir: "ltr",
    notes: "SwitchReader Classic: Plurals/elided forms (les, des, l') show green ('does not say gender'). Liaison and silent letters are optional toggles.",
    sample: "Il y a deux ans, Thomas et Clara se sont installés dans un petit appartement près de la gare. Chaque matin, ils prennent le bus pour aller à l'école, mais ils n'ont pas peur de parler. C'est une belle aventure qu'ils partagent avec leurs nouveaux amis.",
    rules: [
      { id: "articles", label: "1. Articles: le, un, du, au (masc) / la, une (fem) / les, des, aux, l' (either)", enabled: true, colors: [{ cssVar: "--cr-m", label: "masc", val: "#38bdf8" }, { cssVar: "--cr-f", label: "fem", val: "#fb7185" }, { cssVar: "--cr-e", label: "plural/l'", val: "#4ade80" }] },
      { id: "possessives", label: "2. Possessives: mon, ton, son / ma, ta, sa / mes, notre, leur…", enabled: true, colors: [] },
      { id: "demonstratives", label: "3. Demonstratives: ce, cet / cette / ces (skips c'est, ce qui, ce que)", enabled: true, colors: null },

      { id: "accents", label: "4. Accented vowels: é è ê ë à â î ï ô û ù ü ÿ", enabled: true, colors: [{ cssVar: "--cr-a", label: "accents", val: "#c084fc" }] },
      { id: "feminine", label: "5. Feminine endings (-tion, -sion, -esse, -euse, -trice, -aison)", enabled: true, colors: null },
      { id: "masculine", label: "6. Masculine endings (-age, -isme, -eau)", enabled: true, colors: null },
      { id: "falsefriends", label: "7. False friends (pain, raisin, librairie, crayon, stage, blessure…)", enabled: true, colors: [{ cssVar: "--cr-b", label: "false friends", val: "#fbbf24" }] },
      { id: "que", label: "8. The word que / qu'", enabled: true, colors: [{ cssVar: "--cr-q", label: "que", val: "#2dd4bf" }] },
      { id: "etre", label: "9. être + past participle agreement (être underlined, ending coloured)", enabled: true, colors: [{ cssVar: "--cr-u", label: "être", val: "#fb923c" }] },
      { id: "silent", label: "10. Silent final letters & silent h", enabled: false, colors: [{ cssVar: "--cr-g", label: "silent", val: "#94a3b8" }] },
      { id: "liaison", label: "11. Liaison linking consonants (underlined)", enabled: false, colors: [{ cssVar: "--cr-l", label: "liaison", val: "#f472b6" }] }
    ],
    customRender: renderFrench
  };
})();

// ═══════════════════════════════════════════════════════════════
//  2. SPANISH (SwitchReader Classic)
// ═══════════════════════════════════════════════════════════════
(function() {
  const SP_ARTICLES_M = new Set(["el", "los", "un", "unos", "al", "del"]);
  const SP_ARTICLES_F = new Set(["la", "las", "una", "unas"]);
  const SP_DEMONSTRATIVES_M = new Set(["este", "ese", "aquel", "estos", "esos", "aquellos", "éste", "ése", "aquél", "éstos", "ésos", "aquéllos"]);
  const SP_DEMONSTRATIVES_F = new Set(["esta", "esa", "aquella", "estas", "esas", "aquellas", "ésta", "ésa", "aquélla", "éstas", "ésas", "aquéllas"]);
  const SP_FEMININE_ENDINGS = ["ciones", "ción", "siones", "sión", "dades", "dad", "tades", "tad", "tudes", "tud", "umbres", "umbre", "ezas", "eza", "itis"];
  const SP_SIS_MASCULINE = new Set(["análisis", "énfasis", "paréntesis", "oasis", "éxtasis"]);
  const SP_MASCULINE_ENDINGS = ["ajes", "aje", "ismos", "ismo"];
  const SP_NOT_MASCULINE = new Set(["mismo", "mismos"]);

  const SP_FALSE_FRIENDS = new Set();
  "abogado* actual actualmente advertencia arena arma asignatura bigote billón bizarro* campo carpeta carta casualidad colegio comprensivo* costumbre crudo* decepción disgusto dormitorio embarazada éxito eventualmente fábrica genial gracioso* gratuito* idioma ingenuidad jubilado* largo* lectura librería noticia pariente preservativo propaganda reunión ropa sano* sauce sensible suave suceso tópico últimamente vaso"
    .split(" ").forEach(entry => {
      const both = entry.endsWith("*");
      const w = both ? entry.slice(0, -1) : entry;
      let forms;
      if (both) { const stem = w.slice(0, -1); forms = [w, stem + "a", stem + "os", stem + "as"]; }
      else if (/mente$/.test(w)) forms = [w];
      else if (/ón$/.test(w)) forms = [w, w.slice(0, -2) + "ones"];
      else if (/[aeiouáéíóú]$/.test(w)) forms = [w, w + "s"];
      else forms = [w, w + "es"];
      forms.forEach(f => SP_FALSE_FRIENDS.add(f));
    });

  function renderSpanish(text, on) {
    return text.normalize("NFC").split(/([\p{L}\p{M}]+)/u).map((piece, i) => {
      if (i % 2 === 0) return crEscapeHtml(piece);
      const lower = piece.toLowerCase();
      const letters = Array.from(piece);
      const n = letters.length;
      const group = new Array(n).fill("");
      const paint = (from, to, name) => { for (let x = from; x < to; x++) group[x] = name; };

      if (on.accents) letters.forEach((ch, idx) => { if (/[áéíóúü]/i.test(ch)) group[idx] = "a"; });
      if (on.feminine) {
        const ending = SP_FEMININE_ENDINGS.find(e => lower.endsWith(e) && n > e.length);
        if (ending) paint(n - ending.length, n, "f");
        else if (lower.endsWith("sis") && n > 3) paint(n - 3, n, SP_SIS_MASCULINE.has(lower) ? "m" : "f");
        else if (n >= 5 && piece.charAt(0) === piece.charAt(0).toLowerCase()) {
          if (lower.endsWith("ez")) paint(n - 2, n, "f");
          else if (lower.endsWith("eces")) paint(n - 4, n, "f");
        }
      }
      if (on.masculine && !SP_NOT_MASCULINE.has(lower)) {
        const ending = SP_MASCULINE_ENDINGS.find(e => lower.endsWith(e) && n > e.length);
        if (ending) paint(n - ending.length, n, "m");
      }
      if (on.articles) {
        if (SP_ARTICLES_M.has(lower)) paint(0, n, "m");
        else if (SP_ARTICLES_F.has(lower)) paint(0, n, "f");
      }
      if (on.demonstratives) {
        if (SP_DEMONSTRATIVES_M.has(lower)) paint(0, n, "m");
        else if (SP_DEMONSTRATIVES_F.has(lower)) paint(0, n, "f");
      }
      if (on.que && lower === "que") paint(0, n, "q");
      if (on.falsefriends && SP_FALSE_FRIENDS.has(lower)) paint(0, n, "b");

      const underline = (on.porpara && (lower === "por" || lower === "para")) ? lower : "";
      const html = crColourLettersHtml(letters, group, "sp-");
      return underline ? '<span class="sp-u sp-' + underline + '">' + html + "</span>" : html;
    }).join("");
  }

  window.CLASSIC_LANGUAGES.spanish = {
    name: "Spanish",
    langCode: "es-ES",
    dir: "ltr",
    notes: "SwitchReader Classic: Later layers paint over earlier ones—so the ó in -ción stays red for feminine rather than violet for accent.",
    sample: "Hace dos años, Tomás y Clara se mudaron a esta ciudad para aprender el idioma. Viven en un apartamento pequeño cerca de la estación, porque el alquiler no es caro. Mi abuela me dijo que la situación era difícil al principio, pero ahora hablan con mucha confianza.",
    rules: [
      { id: "articles", label: "1. Articles: el, los, un, unos, al, del (masc) / la, las, una, unas (fem)", enabled: true, colors: [{ cssVar: "--cr-m", label: "masc", val: "#38bdf8" }, { cssVar: "--cr-f", label: "fem", val: "#fb7185" }] },
      { id: "demonstratives", label: "2. Demonstratives: este, ese, aquel… / esta, esa, aquella…", enabled: true, colors: null },
      { id: "accents", label: "3. Accented vowels: á é í ó ú ü", enabled: true, colors: [{ cssVar: "--cr-a", label: "accents", val: "#c084fc" }] },
      { id: "feminine", label: "4. Feminine endings (-ción, -sión, -dad, -tad, -tud, -umbre, -eza, -itis, -sis, -ez)", enabled: true, colors: null },
      { id: "masculine", label: "5. Masculine endings (-aje, -ismo, excluding mismo)", enabled: true, colors: null },
      { id: "falsefriends", label: "6. False friends (embarazada, éxito, idioma, librería, pariente, carpeta…)", enabled: true, colors: [{ cssVar: "--cr-b", label: "false friends", val: "#fbbf24" }] },
      { id: "que", label: "7. The word que", enabled: true, colors: [{ cssVar: "--cr-q", label: "que", val: "#2dd4bf" }] },
      { id: "porpara", label: "8. por and para underlined", enabled: false, colors: [{ cssVar: "--cr-por", label: "por", val: "#4ade80" }, { cssVar: "--cr-para", label: "para", val: "#fb923c" }] }
    ],
    customRender: renderSpanish
  };
})();

// ═══════════════════════════════════════════════════════════════
//  3. ITALIAN (SwitchReader Classic)
// ═══════════════════════════════════════════════════════════════
(function() {
  const IT_WORDS = {};
  function itAdd(group, colour, words) {
    words.split(" ").forEach(w => {
      IT_WORDS[w] = [group, colour];
      IT_WORDS[w.replace(/'/g, "\u2019")] = [group, colour];
    });
  }
  itAdd("articles", "m", "il lo i gli un uno del dello dei degli al allo ai agli dal dallo dai dagli nel nello nei negli sul sullo sui sugli col coi");
  itAdd("articles", "f", "la le una un' della delle alla alle dalla dalle nella nelle sulla sulle");
  itAdd("articles", "e", "l' dell' all' dall' nell' sull'");
  itAdd("possessives", "m", "mio tuo suo nostro vostro miei tuoi suoi nostri vostri");
  itAdd("possessives", "f", "mia tua sua nostra vostra mie tue sue nostre vostre");
  itAdd("demonstratives", "m", "questo questi quello quelli quel quei quegli");
  itAdd("demonstratives", "f", "questa queste quella quelle");
  itAdd("demonstratives", "e", "quest' quell'");

  const IT_FEMININE_ENDINGS = ["zioni", "zione", "sioni", "sione", "gioni", "gione", "tudini", "tudine", "ezze", "ezza", "anze", "anza", "enze", "enza", "trici", "trice", "tà", "tù"];
  const IT_NOT_FEMININE = new Set(["senza", "avanza", "pranza", "firenze"]);
  const IT_MASCULINE_ENDINGS = ["ore", "ori", "aggio", "ismo", "ismi", "ame"];
  const IT_NOT_MASCULINE = new Set(["muore", "minore", "minori"]);

  const IT_FALSE_FRIENDS = new Set();
  "attualmente attitudine caldo* camera comodità corto* estate fattoria libreria parente preservativo riunione simpatico*"
    .split(" ").forEach(entry => {
      const both = entry.endsWith("*");
      const w = both ? entry.slice(0, -1) : entry;
      const stem = w.slice(0, -1);
      let forms;
      if (both) forms = [w, stem + "a", stem + "i", stem + "e"];
      else if (/(à|mente)$/.test(w)) forms = [w];
      else if (/o$/.test(w)) forms = [w, stem + "i"];
      else if (/a$/.test(w)) forms = [w, stem + "e"];
      else forms = [w, stem + "i"];
      forms.forEach(f => IT_FALSE_FRIENDS.add(f));
    });

  const IT_ESSERE = new Set("sono sei è siamo siete ero eri era eravamo eravate erano sarò sarai sarà saremo sarete saranno sarei saresti sarebbe saremmo sareste sarebbero sia siano siate fossi fosse fossimo foste fossero fui fosti fu fummo furono".split(" "));
  const IT_ADVERBS = new Set("già mai appena ancora sempre anche ormai poi".split(" "));
  const IT_IRREGULAR_PARTICIPLES = new Set("morto morta morti morte rimasto rimasta rimasti rimaste sceso scesa scesi scese successo successa".split(" "));

  function italianIsParticiple(c) {
    return (c.length >= 5 && /(at|ut|it)[oaie]$/.test(c)) || IT_IRREGULAR_PARTICIPLES.has(c);
  }

  function renderItalian(text, on) {
    const parts = text.normalize("NFC").split(/([\p{L}\p{M}]+['\u2019]?)/u);
    const wordAt = [];
    for (let i = 1; i < parts.length; i += 2) wordAt.push(i);
    const coreOf = s => s.toLowerCase().replace(/['\u2019]$/, "");
    const aux = {}, participle = {};

    wordAt.forEach((pos, k) => {
      if (!IT_ESSERE.has(coreOf(parts[pos]))) return;
      for (let j = k + 1; j < wordAt.length; j++) {
        if (!/^\s+$/.test(parts[wordAt[j] - 1])) return;
        const next = coreOf(parts[wordAt[j]]);
        if (italianIsParticiple(next)) { aux[pos] = true; participle[wordAt[j]] = true; return; }
        if (!IT_ADVERBS.has(next)) return;
      }
    });

    return parts.map((piece, i) => {
      if (i % 2 === 0) return crEscapeHtml(piece);
      const lower = piece.toLowerCase();
      const letters = Array.from(piece);
      const low = Array.from(lower);
      const n = letters.length;
      const elided = /['\u2019]$/.test(piece);
      const nc = elided ? n - 1 : n;
      const core = elided ? lower.slice(0, -1) : lower;
      const group = new Array(n).fill("");
      const paint = (from, to, name) => { for (let x = from; x < to; x++) group[x] = name; };

      if (on.accents) letters.forEach((ch, idx) => { if (/[àèéìíòóùú]/i.test(ch)) group[idx] = "a"; });
      if (!elided && on.feminine && !IT_NOT_FEMININE.has(core)) {
        const ending = IT_FEMININE_ENDINGS.find(e => core.endsWith(e) && nc > e.length);
        if (ending) paint(nc - ending.length, nc, "f");
      }
      if (!elided && on.masculine && !IT_NOT_MASCULINE.has(core) && !(/iore$|iori$/.test(core) && !/^fior[ei]$/.test(core))) {
        const ending = IT_MASCULINE_ENDINGS.find(e => core.endsWith(e) && nc > e.length && (e !== "ame" || nc >= 5));
        if (ending) paint(nc - ending.length, nc, "m");
      }
      if (participle[i] && on.essere) paint(n - 1, n, /[oi]$/.test(lower) ? "m" : "f");
      const known = IT_WORDS[lower];
      if (known && on[known[0]]) paint(0, n, known[1]);
      if (on.che && lower === "che") paint(0, n, "q");
      if (on.falsefriends && !elided && IT_FALSE_FRIENDS.has(core)) paint(0, n, "b");
      if (on.doubles) {
        for (let x = 1; x < nc; x++) {
          if (low[x] === low[x - 1] && /[bcdfglmnprstvz]/.test(low[x]) && !group[x] && !group[x - 1]) {
            group[x] = group[x - 1] = "g";
          }
        }
      }
      const html = crColourLettersHtml(letters, group, "it-");
      return aux[i] && on.essere ? '<span class="it-u">' + html + "</span>" : html;
    }).join("");
  }

  window.CLASSIC_LANGUAGES.italian = {
    name: "Italian",
    langCode: "it-IT",
    dir: "ltr",
    notes: "SwitchReader Classic: Elided forms (l', dell', quest') show green. Being verbs (essere) + past participle agreement are underlined and gender-coloured.",
    sample: "Quest'anno il mio amico è andato alla città per studiare la lingua. Abita in una piccola camera vicino alla stazione, ma dice che l'estate è molto calda. Ogni mattina prende l'autobus e parla con la gente senza paura.",
    rules: [
      { id: "articles", label: "1. Articles & prepositional contractions: il, lo, del… / la, le, della… / l', dell'…", enabled: true, colors: [{ cssVar: "--cr-m", label: "masc", val: "#38bdf8" }, { cssVar: "--cr-f", label: "fem", val: "#fb7185" }, { cssVar: "--cr-e", label: "elided", val: "#4ade80" }] },
      { id: "possessives", label: "2. Possessives: mio, tuo, suo… / mia, tua, sua… (loro stays plain)", enabled: true, colors: null },
      { id: "demonstratives", label: "3. Demonstratives: questo, quello, quel… / questa, quella… / quest', quell'", enabled: true, colors: null },
      { id: "accents", label: "4. Accented vowels: à è é ì í ò ó ù ú", enabled: true, colors: [{ cssVar: "--cr-a", label: "accents", val: "#c084fc" }] },
      { id: "feminine", label: "5. Feminine endings (-zione, -sione, -gione, -tà, -tù, -tudine, -ezza, -anza, -enza, -trice)", enabled: true, colors: null },
      { id: "masculine", label: "6. Masculine endings (-ore, -aggio, -ismo, -ame)", enabled: true, colors: null },
      { id: "falsefriends", label: "7. False friends (caldo, camera, estate, fattoria, libreria, parente…)", enabled: true, colors: [{ cssVar: "--cr-b", label: "false friends", val: "#fbbf24" }] },
      { id: "che", label: "8. The word che", enabled: true, colors: [{ cssVar: "--cr-q", label: "che", val: "#2dd4bf" }] },
      { id: "essere", label: "9. essere + past participle gender agreement (sei andato / andata)", enabled: true, colors: [{ cssVar: "--cr-u", label: "essere", val: "#fb923c" }] },
      { id: "doubles", label: "10. Doubled consonants in grey", enabled: false, colors: [{ cssVar: "--cr-g", label: "doubles", val: "#94a3b8" }] }
    ],
    customRender: renderItalian
  };
})();

// ═══════════════════════════════════════════════════════════════
//  4. PORTUGUESE (SwitchReader Classic)
// ═══════════════════════════════════════════════════════════════
(function() {
  const PT_WORDS = {};
  function ptAdd(group, colour, words) {
    words.split(" ").forEach(w => { PT_WORDS[w] = [group, colour]; });
  }
  ptAdd("articles", "m", "um uns dois os");
  ptAdd("articles", "f", "uma umas duas as");
  ptAdd("contractions", "m", "do dos no ao aos pelo pelos num nuns dum duns");
  ptAdd("contractions", "f", "da das na nas à às pela pelas numa numas duma dumas");
  ptAdd("possessives", "m", "meu teu seu nosso vosso meus teus seus nossos vossos");
  ptAdd("possessives", "f", "minha tua sua nossa vossa minhas tuas suas nossas vossas");
  ptAdd("demonstratives", "m", "este esse aquele estes esses aqueles deste desse daquele destes desses daqueles neste nesse naquele nestes nesses naqueles àquele àqueles");
  ptAdd("demonstratives", "f", "esta essa aquela estas essas aquelas desta dessa daquela destas dessas daquelas nesta nessa naquela nestas nessas naquelas àquela àquelas");

  const PT_FEMININE_ENDINGS = ["ções", "ção", "sões", "são", "dades", "dade", "tudes", "tude", "agens", "agem", "ezas", "eza", "ências", "ência", "âncias", "ância", "trizes", "triz"];
  const PT_NOT_FEMININE = new Set(["coração", "corações", "personagem", "personagens", "selvagem", "selvagens", "reza", "preza", "reagem", "xadrez", "xadrezes"]);
  const PT_MASCULINE_ENDINGS = ["ismos", "ismo", "ários", "ário", "órios", "ório"];

  const PT_FALSE_FRIENDS = new Set();
  "advertência atual actual atualmente actualmente compreensivo* decepção êxito gripe idioma lanche livraria oficina parente pasta preservativo"
    .split(" ").forEach(entry => {
      const both = entry.endsWith("*");
      const w = both ? entry.slice(0, -1) : entry;
      let forms;
      if (both) { const stem = w.slice(0, -1); forms = [w, stem + "a", stem + "os", stem + "as"]; }
      else if (/mente$/.test(w)) forms = [w];
      else if (/ção$/.test(w)) forms = [w, w.slice(0, -3) + "ções"];
      else if (/al$/.test(w)) forms = [w, w.slice(0, -2) + "ais"];
      else if (/[aeiouáéíóúâêôãõ]$/.test(w)) forms = [w, w + "s"];
      else forms = [w, w + "es"];
      forms.forEach(f => PT_FALSE_FRIENDS.add(f));
    });

  const PT_SAFE_BEFORE = new Set("com para sem sobre entre até contra durante desde perante após e ou mas como de em é são era eram será serão".split(" "));

  function portugueseContext(parts, pos) {
    const sep = parts[pos - 1];
    const afterHyphen = /[-\u2010\u2011]$/.test(sep);
    let safe = false;
    if (!afterHyphen) {
      if (pos === 1) safe = true;
      else if (/[.!?:;\u2026\n"\u201c\u00ab\u2014\u2013]\s*$/.test(sep) || /[\(\[]\s*$/.test(sep)) safe = true;
      else if (/^\s+$/.test(sep) && PT_SAFE_BEFORE.has(parts[pos - 2].toLowerCase())) safe = true;
    }
    return { afterHyphen, safe };
  }

  function renderPortuguese(text, on) {
    const parts = text.normalize("NFC").split(/([\p{L}\p{M}]+)/u);
    return parts.map((piece, i) => {
      if (i % 2 === 0) return crEscapeHtml(piece);
      const ctx = portugueseContext(parts, i);
      const lower = piece.toLowerCase();
      const letters = Array.from(piece);
      const n = letters.length;
      const group = new Array(n).fill("");
      const paint = (from, to, name) => { for (let x = from; x < to; x++) group[x] = name; };

      if (on.accents) letters.forEach((ch, idx) => { if (/[áàâãéêíóôõúü]/i.test(ch)) group[idx] = "a"; });
      if (on.feminine && !PT_NOT_FEMININE.has(lower)) {
        const ending = PT_FEMININE_ENDINGS.find(e => lower.endsWith(e) && n > e.length);
        if (ending) paint(n - ending.length, n, "f");
        else if (n >= 5 && piece.charAt(0) === piece.charAt(0).toLowerCase() && /ez(es)?$/.test(lower)) {
          paint(n - (lower.endsWith("es") ? 4 : 2), n, "f");
        }
      }
      if (on.masculine) {
        const ending = PT_MASCULINE_ENDINGS.find(e => lower.endsWith(e) && n > e.length);
        if (ending) paint(n - ending.length, n, "m");
      }
      const known = PT_WORDS[lower];
      if (known && on[known[0]] && !ctx.afterHyphen) paint(0, n, known[1]);
      if (on.articles && ctx.safe && (lower === "o" || lower === "a")) paint(0, n, lower === "o" ? "m" : "f");
      if (on.que && lower === "que") paint(0, n, "q");
      if (on.falsefriends && PT_FALSE_FRIENDS.has(lower)) paint(0, n, "b");
      return crColourLettersHtml(letters, group, "pt-");
    }).join("");
  }

  window.CLASSIC_LANGUAGES.portuguese = {
    name: "Portuguese",
    langCode: "pt-PT",
    dir: "ltr",
    notes: "SwitchReader Classic: Standalone o/a are coloured only in safe article positions (sentence start or after prepositions), ignoring hyphenated pronouns like vi-o.",
    sample: "A minha avó disse que a situação era difícil no início, mas agora eles moram num apartamento perto da estação. Todos os dias vão à escola de autocarro e falam o idioma com confiança.",
    rules: [
      { id: "articles", label: "1. Articles: um, uns, dois, os, o (safe) / uma, umas, duas, as, a (safe)", enabled: true, colors: [{ cssVar: "--cr-m", label: "masc", val: "#38bdf8" }, { cssVar: "--cr-f", label: "fem", val: "#fb7185" }] },
      { id: "contractions", label: "2. Contractions: do, no, ao, pelo, num… / da, na, à, pela, numa…", enabled: true, colors: null },
      { id: "possessives", label: "3. Possessives: meu, teu, seu, nosso… / minha, tua, sua, nossa…", enabled: true, colors: null },
      { id: "demonstratives", label: "4. Demonstratives: este, esse, aquele, neste… / esta, essa, aquela, nesta…", enabled: true, colors: null },
      { id: "accents", label: "5. Accented vowels: á à â ã é ê í ó ô õ ú ü", enabled: true, colors: [{ cssVar: "--cr-a", label: "accents", val: "#c084fc" }] },
      { id: "feminine", label: "6. Feminine endings (-ção, -são, -dade, -tude, -agem, -eza, -ez, -ência, -ância, -triz)", enabled: true, colors: null },
      { id: "masculine", label: "7. Masculine endings (-ismo, -ário, -ório)", enabled: true, colors: null },
      { id: "falsefriends", label: "8. False friends (atual, decepção, êxito, gripe, idioma, livraria, pasta…)", enabled: true, colors: [{ cssVar: "--cr-b", label: "false friends", val: "#fbbf24" }] },
      { id: "que", label: "9. The word que", enabled: true, colors: [{ cssVar: "--cr-q", label: "que", val: "#2dd4bf" }] }
    ],
    customRender: renderPortuguese
  };
})();

// ═══════════════════════════════════════════════════════════════
//  5. RUSSIAN (SwitchReader Classic)
// ═══════════════════════════════════════════════════════════════
(function() {
  const RU_FRIENDS = "АКМТакмт";
  const RU_FALSE_FRIENDS = "ВНРСУХвнрсух";
  const RU_SHIFTING = "ОоЕе";
  const RU_SIGNS = "ЪЬъь";

  function renderRussian(text, on, extra) {
    const italicView = !!(extra && extra.russianItalic);
    let html = "", run = "", runClass = "";
    const flush = () => {
      if (!run) return;
      html += runClass ? '<span class="ru-' + runClass + '">' + crEscapeHtml(run) + "</span>" : crEscapeHtml(run);
      run = "";
    };
    for (let i = 0; i < text.length; i++) {
      const ch = text.charAt(i);
      let cls = "";
      if (RU_SIGNS.includes(ch)) cls = on.signs ? "sg" : "";
      else if (italicView && ch === "т") cls = "";
      else if (RU_FRIENDS.includes(ch)) cls = on.friends ? "fr" : "";
      else if (RU_FALSE_FRIENDS.includes(ch)) cls = on.falsefriends ? "ff" : "";
      else if (RU_SHIFTING.includes(ch)) cls = on.shifting ? "sh" : "";

      if (cls !== runClass) { flush(); runClass = cls; }
      run += ch;
    }
    flush();
    return html;
  }

  window.CLASSIC_LANGUAGES.russian = {
    name: "Russian",
    langCode: "ru-RU",
    dir: "ltr",
    hasItalicToggle: true,
    notes: "SwitchReader Classic: Separates Cyrillic friends (А К М Т) from false friends (В Н Р С У Х), shifting vowels (О, Е), and hard/soft signs (Ъ, Ь).",
    sample: "Мой друг и я идём в старый парк. Два года назад Томас и Клара приехали сюда, чтобы учить русский язык. Сначала было трудно, но теперь они говорят свободно и без страха.",
    rules: [
      { id: "friends", label: "1. True friends (look & sound like English): А К М Т а к м т", enabled: true, colors: [{ cssVar: "--cr-e", label: "friends", val: "#4ade80" }] },
      { id: "falsefriends", label: "2. False friends (look like English, sound different): В Н Р С У Х в н р с у х", enabled: true, colors: [{ cssVar: "--cr-b", label: "false friends", val: "#fbbf24" }] },
      { id: "shifting", label: "3. Shifting unstressed vowels: О о Е е", enabled: true, colors: [{ cssVar: "--cr-a", label: "shifting", val: "#c084fc" }] },
      { id: "signs", label: "4. Hard & soft signs: Ъ Ь ъ ь", enabled: true, colors: [{ cssVar: "--cr-m", label: "signs", val: "#38bdf8" }] }
    ],
    customRender: renderRussian
  };
})();

// ═══════════════════════════════════════════════════════════════
//  6. JAPANESE (SwitchReader Classic)
// ═══════════════════════════════════════════════════════════════
(function() {
  const JA_NOT_PARTICLE_WORDS = [
    "かがみ", "ちがう", "ちがい", "ひがし", "がっこう", "がんばる", "すがた",
    "まがる", "さがす", "かがく", "けんがく", "がめん", "おがむ", "とがめる",
    "ひらがな",
    "はがき", "はこ", "はし", "はな", "はる", "はち", "はやい", "はじめる",
    "はかる", "はたらく", "はさみ", "おはよう", "はは", "はば"
  ];
  const JA_WORD_START_CHARS = "、。，．！？!?「『（(【［〔〈《・…―—";
  const JA_END_MARKS = "。．！？!?";
  const JA_CLOSERS = "」』）)】］〕〉》”’\"'";
  const JA_GA_VERB_ENDING = /^(る|っ|りま|りた|り$|り[、。，,\s]|らな|られ|らせ|れば|れる|れた|ろう)/;

  function renderJapanese(text, on) {
    const n = text.length;
    const hidden = new Array(n).fill(false);

    JA_NOT_PARTICLE_WORDS.forEach(word => {
      const startsWithHa = word.charAt(0) === "は";
      let at = text.indexOf(word);
      while (at !== -1) {
        const before = at === 0 ? "" : text.charAt(at - 1);
        const startsAWord = at === 0 || JA_WORD_START_CHARS.includes(before) || /\s/.test(before);
        if (!startsWithHa || startsAWord) {
          for (let k = 0; k < word.length; k++) hidden[at + k] = true;
        }
        at = text.indexOf(word, at + 1);
      }
    });

    const endMark = new Array(n).fill(false);
    const groups = [];
    let moreThanOne = false;
    let i = 0;
    while (i < n) {
      if (JA_END_MARKS.includes(text.charAt(i))) {
        let j = i;
        while (j < n && JA_END_MARKS.includes(text.charAt(j))) j++;
        let k = j;
        while (k < n && JA_CLOSERS.includes(text.charAt(k))) k++;
        if (/\S/.test(text.slice(k))) moreThanOne = true;
        groups.push([i, j]);
        i = j;
      } else {
        i++;
      }
    }
    if (moreThanOne && on.endmarks) {
      groups.forEach(g => { for (let m = g[0]; m < g[1]; m++) endMark[m] = true; });
    }

    let html = "";
    for (let p = 0; p < n; p++) {
      const ch = text.charAt(p);
      let cls = "";
      if (endMark[p]) {
        cls = "hl-end";
      } else if (!hidden[p]) {
        if (ch === "を" && on.wo) {
          cls = "hl-wo";
        } else if (ch === "は" && on.ha) {
          if (text.charAt(p - 1) !== "に") cls = "hl-ha";
        } else if (ch === "が" && on.ga) {
          const next = text.charAt(p + 1);
          const commaAfter = next === "、" || next === "，" || next === ",";
          if (!commaAfter && !JA_GA_VERB_ENDING.test(text.slice(p + 1))) cls = "hl-ga";
        }
      }
      html += cls ? '<span class="' + cls + '">' + crEscapeHtml(ch) + "</span>" : crEscapeHtml(ch);
    }
    return html;
  }

  window.CLASSIC_LANGUAGES.japanese = {
    name: "Japanese",
    langCode: "ja-JP",
    dir: "ltr",
    isCJK: true,
    notes: "SwitchReader Classic: Colours は, が, and を while filtering false-positive words (はがき, がっこう, には, が、) and verb endings (上がる). Multi-sentence punctuation (。！？) is highlighted when a block contains >1 sentence.",
    sample: "私は昨日、新しい本を買いました。駅前の小さい本屋には人がたくさんいましたが、静かでした。毎朝、電車で学校へ行きます。最初は日本語が難しかったですが、今は話すのが楽しいです。",
    rules: [
      { id: "ha", label: "1. Topic particle は (skips には and words like はがき, はこ, おはよう)", enabled: true, colors: [{ cssVar: "--cr-b", label: "は", val: "#fbbf24" }] },
      { id: "ga", label: "2. Subject particle が (skips が、, がっこう, and verb endings like 上がる)", enabled: true, colors: [
        { cssVar: "--cr-m", label: "が", val: "#38bdf8" }
      ] },
      { id: "wo", label: "3. Object particle を", enabled: true, colors: [
        { cssVar: "--cr-e", label: "を", val: "#4ade80" }
      ] },
      { id: "endmarks", label: "4. Multi-sentence end marks (。！？) when block has >1 sentence", enabled: true, colors: [
        { cssVar: "--cr-q", label: "end", val: "#2dd4bf" }
      ] }
    ],
    customRender: renderJapanese
  };
})();


