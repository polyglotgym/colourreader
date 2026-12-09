window.NEW_LANGUAGES = {
  german: {
    name: "German",
    langCode: "de-DE",
    dir: "ltr",
    notes: "Rule-based regex engine: Mid-sentence capitalised words highlight nouns automatically; closed preposition/conjunction lists highlight case and verb-kicking clauses.",
    sample: "Vor zwei Jahren sind Thomas und Clara nach Deutschland gezogen, um Deutsch zu lernen. Sie wohnen in einer kleinen Wohnung neben dem alten Bahnhof, weil die Miete dort günstig ist. Jeden Morgen stehen sie früh auf und fahren mit dem Bus zur Sprachschule. Clara hat schon viele Freundschaften geschlossen, während Thomas am Anfang noch etwas schüchtern war. Am Wochenende kaufen sie auf dem Markt frisches Obst und Brot ein, damit sie zusammen kochen können.",
    rules: [
      {
        id: "de-prep-acc",
        label: "1. Accusative prepositions: durch, für, gegen, ohne, um",
        enabled: true,
        colors: [
          { key: "c1", label: "acc", val: "#c084fc" }
        ],
        apply: (txt, c) => txt.replace(/\b(durch|für|gegen|ohne|um)\b/gi, `<span style="color:${c.c1};font-weight:600">$1</span>`)
      },
      {
        id: "de-prep-dat",
        label: "2. Dative prepositions: aus, außer, bei, mit, nach, seit, von, zu, zur, zum",
        enabled: true,
        colors: [
          { key: "c1", label: "dat", val: "#fb923c" }
        ],
        apply: (txt, c) => txt.replace(/\b(aus|außer|bei|beim|mit|nach|seit|von|vom|zu|zur|zum)\b/gi, `<span style="color:${c.c1};font-weight:600">$1</span>`)
      },
      {
        id: "de-prep-two",
        label: "3. Two-way prepositions: an, auf, hinter, in, neben, über, unter, vor, zwischen",
        enabled: true,
        colors: [
          { key: "c1", label: "2-way", val: "#2dd4bf" }
        ],
        apply: (txt, c) => txt.replace(/\b(an|am|auf|hinter|in|im|neben|über|unter|vor|zwischen)\b/gi, `<span style="color:${c.c1};font-weight:600">$1</span>`)
      },
      {
        id: "de-conj",
        label: "4. Verb-kicker conjunctions: weil, dass, ob, wenn, als, obwohl, damit, während, bevor, nachdem",
        enabled: true,
        colors: [
          { key: "c1", label: "clause", val: "#fbbf24" }
        ],
        apply: (txt, c) => txt.replace(/\b(weil|dass|ob|wenn|als|obwohl|damit|während|bevor|nachdem)\b/gi, `<span style="color:${c.c1};font-weight:600">$1</span>`)
      },
      {
        id: "de-nouns",
        label: "5. Mid-sentence capitalised words (Nouns)",
        enabled: true,
        colors: [
          { key: "c1", label: "noun", val: "#38bdf8" }
        ],
        apply: (txt, c) => txt.replace(/([^\.\!\?\n]\s+)([A-ZÄÖÜ][a-zäöüß]+)/g, `$1<span style="color:${c.c1}">$2</span>`)
      },
      {
        id: "de-suffix",
        label: "6. Unambiguous gender endings: fem (-ung, -heit, -keit, -schaft, -tät, -ion) / neut (-chen, -lein, -ment, -um)",
        enabled: true,
        colors: [
          { key: "fem", label: "fem", val: "#fb7185" },
          { key: "neut", label: "neut", val: "#4ade80" }
        ],
        apply: (txt, c) => txt
          .replace(/([A-Za-zÄÖÜäöüß]+)(ung|ungen|heit|heiten|keit|keiten|schaft|schaften|tät|täten|ion|ionen)\b/g, `$1<span style="color:${c.fem};font-weight:600">$2</span>`)
          .replace(/([A-Za-zÄÖÜäöüß]+)(chen|lein|ment|mente|um)\b/g, `$1<span style="color:${c.neut};font-weight:600">$2</span>`)
      },
      {
        id: "de-sep",
        label: "7. Separable verb prefixes before punctuation (auf, ein, an, aus, mit, vor, zurück…)",
        enabled: true,
        colors: [
          { key: "c1", label: "prefix", val: "#f472b6" }
        ],
        apply: (txt, c) => txt.replace(/\b(ab|an|auf|aus|ein|mit|nach|vor|zu|zurück)(?=[,\.\!\?])/g, `<span class="hl-underline" style="color:${c.c1};font-weight:600">$1</span>`)
      }
    ]
  },

  korean: {
    name: "Korean",
    langCode: "ko-KR",
    dir: "ltr",
    notes: "Matches particles right before spaces to avoid false positives inside Hangul word stems.",
    sample: "2년 전에 토마스와 클라라는 한국어를 배우기 위해 서울에 왔습니다. 처음에는 매일 아침 지하철을 타고 어학당에 갔지만, 지금은 집 근처 카페에서 한국 친구들과 자주 공부합니다. 클라라는 성격이 활발해서 금방 친해졌고, 토마스는 조금 수줍었지만 열심히 연습했습니다. 주말에는 시장에 가서 맛있는 과일도 사고 한국 음식도 먹습니다.",
    rules: [
      {
        id: "ko-topic-subj",
        label: "1. Topic (은/는) & Subject (이/가) particles",
        enabled: true,
        colors: [
          { key: "top", label: "topic", val: "#38bdf8" },
          { key: "sub", label: "subj", val: "#fb7185" }
        ],
        apply: (txt, c) => txt
          .replace(/([가-힣]+)(은|는)(?=\s|[,\.\!\?])/g, `$1<span style="color:${c.top};font-weight:700">$2</span>`)
          .replace(/([가-힣]+)(이|가)(?=\s|[,\.\!\?])/g, `$1<span style="color:${c.sub};font-weight:700">$2</span>`)
      },
      {
        id: "ko-obj",
        label: "2. Object particles (을/를)",
        enabled: true,
        colors: [
          { key: "obj", label: "obj", val: "#4ade80" }
        ],
        apply: (txt, c) => txt.replace(/([가-힣]+)(을|를)(?=\s|[,\.\!\?])/g, `$1<span style="color:${c.obj};font-weight:700">$2</span>`)
      },
      {
        id: "ko-loc",
        label: "3. Location / Direction / Means (에, 에서, 에게, 한테, 으로, 로)",
        enabled: true,
        colors: [
          { key: "loc", label: "loc/dir", val: "#fbbf24" }
        ],
        apply: (txt, c) => txt.replace(/([가-힣]+)(에서|에게|한테|으로|에|로)(?=\s|[,\.\!\?])/g, `$1<span style="color:${c.loc};font-weight:700">$2</span>`)
      },
      {
        id: "ko-conn-part",
        label: "4. Linking & Auxiliary particles (의, 와, 과, 하고, 도, 만)",
        enabled: true,
        colors: [
          { key: "lnk", label: "link", val: "#c084fc" }
        ],
        apply: (txt, c) => txt.replace(/([가-힣]+)(하고|의|와|과|도|만)(?=\s|[,\.\!\?])/g, `$1<span style="color:${c.lnk};font-weight:700">$2</span>`)
      },
      {
        id: "ko-clause",
        label: "5. Mid-sentence verb connectors (-고, -서, -지만, -는데, -면)",
        enabled: true,
        colors: [
          { key: "cls", label: "clause", val: "#2dd4bf" }
        ],
        apply: (txt, c) => txt.replace(/([가-힣]+)(아서|어서|해서|지만|는데|은데|ㄴ데|으면|고|서|면)(?=\s|[,\.\!\?])/g, `$1<span style="color:${c.cls};font-weight:700">$2</span>`)
      },
      {
        id: "ko-end",
        label: "6. Sentence-ending verb suffixes (습니다, 아요/어요/해요, 다)",
        enabled: true,
        colors: [
          { key: "end", label: "ending", val: "#f472b6" }
        ],
        apply: (txt, c) => txt.replace(/([가-힣]+)(습니다|ㅂ니다|습니까|아요|어요|해요|예요|이에요|었다|았다|했다|는다|ㄴ다|다)(?=[\.\!\?])/g, `$1<span class="hl-underline" style="color:${c.end};font-weight:700">$2</span>`)
      }
    ]
  },

  welsh: {
    name: "Welsh",
    langCode: "cy-GB",
    dir: "ltr",
    notes: "Highlights Welsh phonetic false friends (f = v, ff = f, w/y = vowels) and initial consonant mutation triggers.",
    sample: "Dwy flynedd yn ôl, daeth Thomas a Clara i Gymru i ddysgu Cymraeg. Maen nhw yn byw mewn fflat fach ger y môr, ac maen nhw wedi gwneud llawer o ffrindiau newydd. Bob bore, mae Clara yn mynd i'r ysgol ar y bws, tra bod Thomas yn hoffi cerdded trwy'r parc. Heddiw, maen nhw yn siarad yn hyderus heb ofn gwneud camgymeriadau.",
    rules: [
      {
        id: "cy-cons",
        label: "1. False-friend consonants & digraphs: ff, ll, dd, ch, rh, and single f (= v)",
        enabled: true,
        colors: [
          { key: "c1", label: "cons", val: "#fbbf24" }
        ],
        apply: (txt, c) => txt.replace(/(ff|ll|dd|ch|rh|f)/gi, `<span style="color:${c.c1};font-weight:600">$1</span>`)
      },
      {
        id: "cy-vowels",
        label: "2. Vowel traps: w, y, u (w & y act as vowels)",
        enabled: true,
        colors: [
          { key: "c1", label: "vowels", val: "#c084fc" }
        ],
        apply: (txt, c) => txt.replace(/([wyuŵŷùúü])/gi, `<span style="color:${c.c1}">$1</span>`)
      },
      {
        id: "cy-mut-soft",
        label: "3. Soft mutation triggers: ei, dy, i, o, am, ar, at, gan, heb, hyd, tan, trwy, wrth, dan, dros",
        enabled: true,
        colors: [
          { key: "c1", label: "soft mut", val: "#38bdf8" }
        ],
        apply: (txt, c) => txt.replace(/\b(ei|dy|i|o|am|ar|at|gan|heb|hyd|tan|trwy|wrth|dan|dros)\b/gi, `<span class="hl-underline" style="color:${c.c1};font-weight:600">$1</span>`)
      },
      {
        id: "cy-mut-nas-asp",
        label: "4. Nasal & Aspirate mutation triggers: fy, yn, a, â, gyda, tua",
        enabled: true,
        colors: [
          { key: "c1", label: "nas/asp", val: "#fb7185" }
        ],
        apply: (txt, c) => txt.replace(/\b(fy|a|â|gyda|tua)\b/gi, `<span class="hl-underline" style="color:${c.c1};font-weight:600">$1</span>`)
      },
      {
        id: "cy-aspect",
        label: "5. Aspect & sentence particles: yn (ongoing), wedi (completed), mi, fe",
        enabled: true,
        colors: [
          { key: "c1", label: "aspect", val: "#4ade80" }
        ],
        apply: (txt, c) => txt.replace(/\b(yn|wedi|mi|fe)\b/gi, `<span style="color:${c.c1};font-weight:700">$1</span>`)
      },
      {
        id: "cy-pron",
        label: "6. Pronouns: i, fi, ti, ef, fo, hi, ni, chi, nhw",
        enabled: true,
        colors: [
          { key: "c1", label: "pron", val: "#2dd4bf" }
        ],
        apply: (txt, c) => txt.replace(/\b(i|fi|ti|ef|fo|hi|ni|chi|nhw)\b/gi, `<span style="color:${c.c1}">$1</span>`)
      }
    ]
  },

  arabic: {
    name: "Arabic",
    langCode: "ar-SA",
    dir: "rtl",
    notes: "Automatically switches to Right-to-Left (RTL). Highlights attached prefixes (الـ, و, ب, ل) and feminine/plural word endings.",
    sample: "منذ عامين، سافر توماس وكلارا إلى المغرب لتعلم اللغة العربية. يسكنان في شقة صغيرة قريبة من السوق القديم، لأن الحياة هناك جميلة وممتعة. في كل صباح، يذهبان إلى المدرسة بالحافلة ويدرسان مع الطلاب الجدد. اليوم يتكلمان العربية بطلاقة بدون خوف من الأخطاء.",
    rules: [
      {
        id: "ar-al",
        label: "1. Definite article (الـ — 'the') at start of words",
        enabled: true,
        colors: [
          { key: "c1", label: "al-", val: "#38bdf8" }
        ],
        apply: (txt, c) => txt.replace(/(^|\s|[وفبلك])(ال)/g, `$1<span style="color:${c.c1};font-weight:700">$2</span>`)
      },
      {
        id: "ar-clitics",
        label: "2. Attached single-letter prefixes (و، ف، ب، ل، ك) before ال or words",
        enabled: true,
        colors: [
          { key: "c1", label: "prefix", val: "#fbbf24" }
        ],
        apply: (txt, c) => txt.replace(/(^|\s)([وفبلك])(?=ال|[أإآا-ي]{3,})/g, `$1<span style="color:${c.c1};font-weight:700">$2</span>`)
      },
      {
        id: "ar-fem",
        label: "3. Feminine Taa Marbuta (ة) & Sound Plurals (ات / ون / ين) at word ends",
        enabled: true,
        colors: [
          { key: "fem", label: "fem ة", val: "#fb7185" },
          { key: "pl", label: "plural", val: "#4ade80" }
        ],
        apply: (txt, c) => txt
          .replace(/([أ-ي]+)(ة)(?=\s|[،\.؟\!])/g, `$1<span style="color:${c.fem};font-weight:700">$2</span>`)
          .replace(/([أ-ي]+)(ات|ون|ين)(?=\s|[،\.؟\!])/g, `$1<span style="color:${c.pl};font-weight:700">$2</span>`)
      },
      {
        id: "ar-prep",
        label: "4. Standalone prepositions & connectors: في، من، إلى، على، عن، مع، لأن، أن",
        enabled: true,
        colors: [
          { key: "c1", label: "prep/conj", val: "#c084fc" }
        ],
        apply: (txt, c) => txt.replace(/(^|\s)(في|من|إلى|على|عن|مع|بين|منذ|لأن|أن|إن|لكن|أو|لا|لم|لن|هل)(?=\s|[،\.؟\!])/g, `$1<span style="color:${c.c1};font-weight:700">$2</span>`)
      }
    ]
  },

  mandarin: {
    name: "Mandarin (Hanzi + Pinyin)",
    langCode: "zh-CN",
    dir: "ltr",
    isCJK: true,
    stripPinyinForTTS: true,
    notes: "Dual-track mode: Grammar particles are coloured on the Hanzi line, while the 4 tones are coloured on the Pinyin subtitle line. TTS automatically skips Latin/Pinyin lines so only the Chinese characters are spoken.",
    sample: "两年前，托马斯和克拉拉来到中国学习汉语。\nLiǎng nián qián, Tuōmǎsī hé Kèlālā láidào Zhōngguó xuéxí Hànyǔ.\n\n虽然刚开始的时候觉得有点儿难，但是他们每天都去学校练习。\nSuīrán gāng kāishǐ de shíhou juéde yǒudiǎnr nán, dànshì tāmen měitiān dōu qù xuéxiào liànxí.\n\n现在他们已经会说很多中文了，也不怕犯错误。\nXiànzài tāmen yǐjīng huì shuō hěn duō Zhōngwén le, yě bù pà fàn cuòwù.",
    rules: [
      {
        id: "zh-de",
        label: "1. [Hanzi] Structural particles: 的, 地, 得",
        enabled: true,
        colors: [
          { key: "c1", label: "de", val: "#38bdf8" }
        ],
        apply: (txt, c) => txt.replace(/([的地得])/g, `<span style="color:${c.c1};font-weight:700">$1</span>`)
      },
      {
        id: "zh-aspect",
        label: "2. [Hanzi] Aspect & Mood particles: 了, 过, 着, 吗, 呢, 吧",
        enabled: true,
        colors: [
          { key: "c1", label: "aspect/mood", val: "#fb7185" }
        ],
        apply: (txt, c) => txt.replace(/([了过着吗呢吧啊])/g, `<span style="color:${c.c1};font-weight:700">$1</span>`)
      },
      {
        id: "zh-coverb",
        label: "3. [Hanzi] Coverbs & Connectors: 在, 从, 到, 对, 给, 把, 被, 和, 但是, 虽然",
        enabled: true,
        colors: [
          { key: "c1", label: "coverb/conj", val: "#fbbf24" }
        ],
        apply: (txt, c) => txt.replace(/(虽然|但是|因为|所以|在|从|到|向|往|对|给|把|被|和)/g, `<span style="color:${c.c1};font-weight:600">$1</span>`)
      },
      {
        id: "zh-neg-pron",
        label: "4. [Hanzi] Negation (不, 没) & Pronouns (我, 你, 他, 她, 们, 这, 那)",
        enabled: true,
        colors: [
          { key: "c1", label: "neg/pron", val: "#4ade80" }
        ],
        apply: (txt, c) => txt.replace(/([不没我你他她们这那哪])/g, `<span style="color:${c.c1}">$1</span>`)
      },
      {
        id: "zh-kanji-trap",
        label: "5. [Hanzi] Japanese Kanji false friends: 走 (walk), 去 (go), 吃 (eat), 看 (look/read), 是 (be)",
        enabled: true,
        colors: [
          { key: "c1", label: "kanji trap", val: "#f472b6" }
        ],
        apply: (txt, c) => txt.replace(/([走去吃看是])/g, `<span class="hl-underline" style="color:${c.c1}">$1</span>`)
      },
      {
        id: "zh-tones",
        label: "6. [Pinyin Subtitles] 4-Tone Syllable Colouring (1st Red, 2nd Green, 3rd Blue, 4th Purple)",
        enabled: true,
        colors: [
          { key: "t1", label: "1st ā", val: "#f87171" },
          { key: "t2", label: "2nd á", val: "#4ade80" },
          { key: "t3", label: "3rd ǎ", val: "#38bdf8" },
          { key: "t4", label: "4th à", val: "#c084fc" }
        ],
        apply: (txt, c) => txt
          .replace(/([A-Za-züÜ]*[āēīōūǖĀĒĪŌŪǕ][A-Za-züÜ]*)/g, `<span style="color:${c.t1};font-weight:600">$1</span>`)
          .replace(/([A-Za-züÜ]*[áéíóúǘÁÉÍÓÚǗ][A-Za-züÜ]*)/g, `<span style="color:${c.t2};font-weight:600">$1</span>`)
          .replace(/([A-Za-züÜ]*[ǎěǐǒǔǚǍĚǏǑǓǙ][A-Za-züÜ]*)/g, `<span style="color:${c.t3};font-weight:600">$1</span>`)
          .replace(/([A-Za-züÜ]*[àèìòùǜÀÈÌÒÙǛ][A-Za-züÜ]*)/g, `<span style="color:${c.t4};font-weight:600">$1</span>`)
      }
    ]
  },

  greek: {
    name: "Greek",
    langCode: "el-GR",
    dir: "ltr",
    notes: "Flags Latin/Cyrillic false-friend letters (β=v, η=ee, ρ=r, χ=ch), two-letter digraphs (μπ, ντ, ου, αι, ει), and θα/να particles.",
    sample: "Πριν από δύο χρόνια, ο Θωμάς και η Κλάρα ήρθαν στην Ελλάδα για να μάθουν ελληνικά. Μένουν σε ένα μικρό διαμέρισμα κοντά στο κέντρο της Αθήνας. Κάθε πρωί πηγαίνουν στο σχολείο με το λεωφορείο. Στην αρχή τα πράγματα ήταν δύσκολα, αλλά τώρα θα ταξιδέψουν στα νησιά και δεν φοβούνται να μιλήσουν.",
    rules: [
      {
        id: "el-digraphs",
        label: "1. Consonant & Vowel digraphs: μπ (b), ντ (d), γκ/γγ (g), τσ, τζ, ου (oo), αι (eh), ει/οι/υι (ee)",
        enabled: true,
        colors: [
          { key: "c1", label: "digraphs", val: "#fbbf24" }
        ],
        apply: (txt, c) => txt.replace(/(μπ|ντ|γκ|γγ|τσ|τζ|ου|ού|αι|αί|ει|εί|οι|οί|υι|υί|αυ|αύ|ευ|εύ)/gi, `<span style="color:${c.c1};font-weight:600">$1</span>`)
      },
      {
        id: "el-false",
        label: "2. False-friend letters: β (v), η/ή (ee), ρ (r), χ (ch), δ (th)",
        enabled: true,
        colors: [
          { key: "c1", label: "traps", val: "#c084fc" }
        ],
        apply: (txt, c) => txt.replace(/([βΒηήΗΉρΡχΧδΔ])/g, `<span style="color:${c.c1}">$1</span>`)
      },
      {
        id: "el-articles",
        label: "3. Definite articles by gender: Masc (ο, τον, του, οι, τους) / Fem (η, την, της, τις) / Neut (το, τα)",
        enabled: true,
        colors: [
          { key: "m", label: "masc", val: "#38bdf8" },
          { key: "f", label: "fem", val: "#fb7185" },
          { key: "n", label: "neut", val: "#4ade80" }
        ],
        apply: (txt, c) => txt
          .replace(/(^|\s)(ο|τον|τους|οι)(?=\s)/gi, `$1<span style="color:${c.m};font-weight:700">$2</span>`)
          .replace(/(^|\s)(η|την|τη|της|τις)(?=\s)/gi, `$1<span style="color:${c.f};font-weight:700">$2</span>`)
          .replace(/(^|\s)(το|τα|του|των)(?=\s)/gi, `$1<span style="color:${c.n};font-weight:700">$2</span>`)
      },
      {
        id: "el-particles",
        label: "4. Verb & negation particles: θα (will), να (to/subj), ας (let's), δεν/δε (not), μην/μη (don't)",
        enabled: true,
        colors: [
          { key: "c1", label: "particle", val: "#2dd4bf" }
        ],
        apply: (txt, c) => txt.replace(/(^|\s)(θα|να|ας|δεν|δε|μην|μη)(?=\s)/gi, `$1<span class="hl-underline" style="color:${c.c1};font-weight:700">$2</span>`)
      }
    ]
  },

  swedish: {
    name: "Swedish",
    langCode: "sv-SE",
    dir: "ltr",
    notes: "Highlights attached definite suffixes (-en/-et/-na), soft consonant clusters (sj/skj/tj/k/g), and inte + subordinating clauses.",
    sample: "För två år sedan flyttade Thomas och Clara till Sverige för att lära sig svenska. De bor i en liten lägenhet nära stationen eftersom hyran är billig där. Varje morgon åker de till skolan med bussen, men Thomas kommer inte om det regnar. Nu pratar de svenska utan rädsla och har köpt många svenska böcker.",
    rules: [
      {
        id: "sv-def",
        label: "1. Definite suffixes & articles: Common (-en, en) / Neuter (-et, ett) / Plural (-na)",
        enabled: true,
        colors: [
          { key: "en", label: "en-word", val: "#38bdf8" },
          { key: "ett", label: "ett-word", val: "#4ade80" }
        ],
        apply: (txt, c) => txt
          .replace(/\b(en)\b/gi, `<span style="color:${c.en};font-weight:700">$1</span>`)
          .replace(/\b(ett)\b/gi, `<span style="color:${c.ett};font-weight:700">$1</span>`)
          .replace(/([a-zåäö]{3,})(en|na)\b/gi, `$1<span style="color:${c.en};font-weight:600">$2</span>`)
          .replace(/([a-zåäö]{3,})(et)\b/gi, `$1<span style="color:${c.ett};font-weight:600">$2</span>`)
      },
      {
        id: "sv-soft",
        label: "2. Soft consonant clusters: sj, skj, stj, tj, kj, dj, gj, hj, lj, and sk/k/g before e/i/y/ä/ö",
        enabled: true,
        colors: [
          { key: "c1", label: "soft cons", val: "#fbbf24" }
        ],
        apply: (txt, c) => txt.replace(/(skj|stj|sj|tj|kj|dj|gj|hj|lj|sk(?=[eiyäö])|k(?=[eiyäö])|g(?=[eiyäö]))/gi, `<span style="color:${c.c1};font-weight:600">$1</span>`)
      },
      {
        id: "sv-vowels",
        label: "3. Extra Swedish vowels: å, ä, ö",
        enabled: true,
        colors: [
          { key: "c1", label: "åäö", val: "#c084fc" }
        ],
        apply: (txt, c) => txt.replace(/([åäöÅÄÖ])/g, `<span style="color:${c.c1}">$1</span>`)
      },
      {
        id: "sv-neg-sub",
        label: "4. Negation (inte, aldrig) & Subordinating triggers (att, om, när, eftersom, medan, innan)",
        enabled: true,
        colors: [
          { key: "neg", label: "neg", val: "#fb7185" },
          { key: "sub", label: "clause", val: "#2dd4bf" }
        ],
        apply: (txt, c) => txt
          .replace(/\b(inte|aldrig|ingen|inget|inga)\b/gi, `<span style="color:${c.neg};font-weight:700">$1</span>`)
          .replace(/\b(att|om|när|eftersom|fast|fastän|medan|innan)\b/gi, `<span style="color:${c.sub};font-weight:700">$1</span>`)
      }
    ]
  },

  thai: {
    name: "Thai",
    langCode: "th-TH",
    dir: "ltr",
    notes: "Highlights leading vowels (เ แ โ ใ ไ) that sit before their consonant, tone marks, and core grammar particles to break up spaceless text.",
    sample: "สองปีที่แล้ว โทมัสและคลาร่ามาที่ประเทศไทยเพื่อเรียนภาษาไทย ตอนแรกภาษาไทยยากมาก แต่พวกเขาไปโรงเรียนทุกวันและฝึกพูดกับเพื่อนคนไทย ตอนนี้พวกเขาพูดภาษาไทยได้แล้ว และไม่กลัวที่จะพูดผิดครับ",
    rules: [
      {
        id: "th-lead",
        label: "1. Leading vowels (written before consonant, pronounced after): เ, แ, โ, ใ, ไ",
        enabled: true,
        colors: [
          { key: "c1", label: "lead vowel", val: "#fbbf24" }
        ],
        apply: (txt, c) => txt.replace(/([เแโใไ])/g, `<span style="color:${c.c1};font-weight:700">$1</span>`)
      },
      {
        id: "th-class",
        label: "2. Consonant classes: Mid-class (ก จ ด ต บ ป อ) & High-class (ข ฉ ถ ผ ฝ ส ห)",
        enabled: true,
        colors: [
          { key: "mid", label: "mid", val: "#4ade80" },
          { key: "high", label: "high", val: "#38bdf8" }
        ],
        apply: (txt, c) => txt
          .replace(/([กจฎฏดตบปอ])/g, `<span style="color:${c.mid}">$1</span>`)
          .replace(/([ขฃฉฐถผฝศษสห])/g, `<span style="color:${c.high}">$1</span>`)
      },
      {
        id: "th-tones",
        label: "3. Tone marks (่ ้ ๊ ๋) & Silent marker (์)",
        enabled: true,
        colors: [
          { key: "c1", label: "tone/silent", val: "#fb7185" }
        ],
        apply: (txt, c) => txt.replace(/([่้๊๋์])/g, `<span style="color:${c.c1};font-weight:700">$1</span>`)
      },
      {
        id: "th-particles",
        label: "4. Tense, Negation & Polite particles: จะ, กำลัง, แล้ว, ได้, ไม่, ไหม, ครับ, ค่ะ",
        enabled: true,
        colors: [
          { key: "c1", label: "grammar", val: "#c084fc" }
        ],
        apply: (txt, c) => txt.replace(/(กำลัง|ไม่ได้|ยังไม่|แล้ว|จะ|เคย|ได้|ไม่|ไหม|ครับ|ค่ะ|คะ|ที่|และ|แต่|เพราะ)/g, `<span style="color:${c.c1};font-weight:700">$1</span>`)
      }
    ]
  },

  turkish: {
    name: "Turkish",
    langCode: "tr-TR",
    dir: "ltr",
    notes: "Highlights false-friend letters (c=j, ç=ch, ş=sh, ğ=silent, ı=dotless i) and agglutinative noun/verb suffixes.",
    sample: "İki yıl önce Thomas ve Clara Türkçe öğrenmek için İstanbul'a geldiler. Eski şehrin yakınında küçük bir dairede kalıyorlar, çünkü orada hayat çok güzel. Her sabah okula otobüsle gidiyorlar ve yeni arkadaşlarla konuşuyorlar. Artık hata yapmaktan korkmuyorlar. Bugün pazara gidecek misiniz?",
    rules: [
      {
        id: "tr-letters",
        label: "1. False-friend letters: c (j), ç (ch), ş (sh), ı/I (dotless i), and silent ğ (dimmed)",
        enabled: true,
        colors: [
          { key: "c1", label: "c/ç/ş/ı", val: "#fbbf24" },
          { key: "silent", label: "silent ğ", val: "#a1a1aa" }
        ],
        apply: (txt, c) => txt
          .replace(/([cCçÇşŞıI])/g, `<span style="color:${c.c1};font-weight:600">$1</span>`)
          .replace(/([ğĞ])/g, `<span class="hl-dim" style="color:${c.silent}">$1</span>`)
      },
      {
        id: "tr-cases",
        label: "2. Noun case suffixes (Japanese particle equivalents): -da/-de/-ta/-te (in/at), -dan/-den (from), -lar/-ler (plural)",
        enabled: true,
        colors: [
          { key: "loc", label: "loc/abl", val: "#38bdf8" },
          { key: "pl", label: "plural", val: "#4ade80" }
        ],
        apply: (txt, c) => txt
          .replace(/([a-zçğıöşü]{2,})(lar|ler)/gi, `$1<span style="color:${c.pl};font-weight:600">$2</span>`)
          .replace(/([a-zçğıöşü']{2,})(ndan|nden|dan|den|tan|ten|nda|nde|da|de|ta|te)\b/gi, `$1<span style="color:${c.loc};font-weight:700">$2</span>`)
      },
      {
        id: "tr-verbs",
        label: "3. Verb tense & negation bricks: -yor (ongoing), -acak/-ecek (future), -ma/-me (negation)",
        enabled: true,
        colors: [
          { key: "c1", label: "verb brick", val: "#fb7185" }
        ],
        apply: (txt, c) => txt.replace(/(ıyor|iyor|uyor|üyor|acak|ecek|acağ|eceğ|mıyor|miyor|muyor|müyor)/gi, `<span style="color:${c.c1};font-weight:700">$1</span>`)
      },
      {
        id: "tr-q-conj",
        label: "4. Question particle (mı/mi/mu/mü) & Connectors (ve, ama, çünkü, için, ile, gibi)",
        enabled: true,
        colors: [
          { key: "c1", label: "Q / conj", val: "#2dd4bf" }
        ],
        apply: (txt, c) => txt.replace(/\b(mı|mi|mu|mü|mısın|misin|musun|müsün|mısınız|misiniz|ve|ama|fakat|çünkü|eğer|için|ile|gibi|kadar)\b/gi, `<span class="hl-underline" style="color:${c.c1};font-weight:700">$1</span>`)
      }
    ]
  }
};

