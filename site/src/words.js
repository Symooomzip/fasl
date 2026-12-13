// Every word of the site, in the three languages.
export const LAWS = {
  constitution: { fr: "Constitution", ar: "الدستور", en: "Constitution", c: "#e0685f" },
  family: { fr: "Famille", ar: "مدونة الأسرة", en: "Family", c: "#f09ab0" },
  penal: { fr: "Code pénal", ar: "القانون الجنائي", en: "Penal code", c: "#f28b3b" },
  procedure: { fr: "Procédure pénale", ar: "المسطرة الجنائية", en: "Criminal procedure", c: "#f4c62f" },
  contracts: { fr: "Contrats et dettes", ar: "الالتزامات والعقود", en: "Contracts and debts", c: "#7fb2e5" },
  labour: { fr: "Travail", ar: "مدونة الشغل", en: "Labour", c: "#5dbb83" },
  commerce: { fr: "Commerce", ar: "مدونة التجارة", en: "Commerce", c: "#b79be0" },
  companies: { fr: "SARL et sociétés", ar: "الشركات", en: "Companies", c: "#4fbcc0" },
  shop_lease: { fr: "Bail commercial", ar: "الكراء التجاري", en: "Shop leases", c: "#cfa36a" },
  home_lease: { fr: "Bail d'habitation", ar: "كراء السكن", en: "Home leases", c: "#b9c84a" },
};

export const FULL = {
  constitution: { fr: "Constitution de 2011", ar: "دستور المملكة المغربية لسنة 2011", en: "Constitution of 2011" },
  family: { fr: "Code de la famille (loi 70.03)", ar: "مدونة الأسرة (القانون 70.03)", en: "Family code (law 70.03)" },
  penal: { fr: "Code pénal", ar: "مجموعة القانون الجنائي", en: "Penal code" },
  procedure: { fr: "Code de procédure pénale (loi 22.01)", ar: "قانون المسطرة الجنائية (القانون 22.01)", en: "Code of criminal procedure (law 22.01)" },
  contracts: { fr: "Code des obligations et des contrats", ar: "قانون الالتزامات والعقود", en: "Code of obligations and contracts" },
  labour: { fr: "Code du travail (loi 65.99)", ar: "مدونة الشغل (القانون 65.99)", en: "Labour code (law 65.99)" },
  commerce: { fr: "Code de commerce (loi 15.95)", ar: "مدونة التجارة (القانون 15.95)", en: "Commercial code (law 15.95)" },
  companies: { fr: "Loi 5.96 sur la SARL et les autres sociétés", ar: "القانون 5.96 المتعلق بالشركة ذات المسؤولية المحدودة وشركات أخرى", en: "Law 5.96 on LLCs and other companies" },
  shop_lease: { fr: "Loi 49.16 sur les baux commerciaux", ar: "القانون 49.16 المتعلق بالكراء التجاري", en: "Law 49.16 on commercial leases" },
  home_lease: { fr: "Loi 67.12 sur les baux d'habitation et professionnels", ar: "القانون 67.12 المتعلق بكراء المحلات السكنية والمهنية", en: "Law 67.12 on leases of homes and offices" },
};

// the four cards of the first page. A card opens its saved answer (public/examples.json) when there is one, and asks the question otherwise
export const IDEAS = {
  fr: [["labour", "Mon patron peut-il me licencier sans préavis ?"], ["commerce", "Que risque-t-on pour un chèque sans provision ?"], ["home_lease", "De combien mon loyer peut-il augmenter ?"], ["family", "Qui garde les enfants après un divorce ?"]],
  ar: [["labour", "هل يمكن للمشغل أن يفصلني بدون إشعار؟"], ["commerce", "ما هي عقوبة إصدار شيك بدون رصيد؟"], ["home_lease", "كم يمكن أن يزيد صاحب البيت في الكراء؟"], ["family", "من يحتفظ بحضانة الأطفال بعد الطلاق؟"]],
  en: [["labour", "Can my boss fire me without notice?"], ["commerce", "What happens if I write a cheque that bounces?"], ["home_lease", "How much can my landlord raise the rent?"], ["family", "Who keeps the children after a divorce?"]],
};

export const WORDS = {
  fr: {
    title: "Fasl, la loi marocaine article par article", how: "Textes et limites", head: "Que dit la loi marocaine ?", sub: "Fasl est un assistant IA. Posez votre question : il ouvre le bon article et surligne les mots qui répondent.",
    field: "Posez votre question à l'IA", hint: "Écrivez votre question, avec vos mots", ask: "Demander à l'IA", info: "C'est une IA, pas un avocat. Elle peut se tromper.", try: "Quatre questions pour commencer", drawer: "Les dix textes", count: (n) => `${n} articles`,
    s1: "Je cherche le bon dossier", s2: "Je relis les articles", s3: "Je vérifie chaque citation, mot par mot", article: (n) => `Article ${n}`, stamp: ["citation vérifiée", "mot pour mot"], answer: "La réponse de l'IA", missing: "Ce que ces articles ne disent pas",
    thrown: (n) => n === 1 ? "Une phrase de l'IA a été écartée : sa citation ou ses chiffres n'étaient pas dans la loi." : `${n} phrases de l'IA ont été écartées : leur citation ou leurs chiffres n'étaient pas dans la loi.`,
    none: "Aucun des dix textes ne répond", noneSub: "Plutôt que d'inventer, Fasl s'arrête là.", near: "Les articles les plus proches", again: "Poser une autre question", seen: "Réponse enregistrée, relue avant publication.", live: "Rédigé par une IA à partir des articles affichés. Lisez l'article avant de décider.", lawyer: "Pour votre cas précis, voyez un avocat.",
    ar: "العربية", fr: "Français", old: "Traduction plus ancienne que le texte arabe : les chiffres peuvent avoir changé. Le texte arabe fait foi.", auth: "Le texte arabe fait foi.", version: (d) => `Version du ${d}`, pdf: (p) => p ? `Texte officiel, page ${p}` : "Texte officiel", read: "Lire dans le dossier",
    find: "Numéro d'article ou mot", nothing: "Aucun article avec ces mots. Essayez un autre mot, ou un numéro.", back: "Fermer le dossier", more: "Voir la suite",
    errors: {
      full: ["Le quota du jour est épuisé", "Fasl tourne sur une offre gratuite, remise à zéro chaque nuit à minuit (UTC). Les dix textes restent consultables."],
      enough: ["Vous avez posé 15 questions aujourd'hui", "C'est la limite par personne, pour que tout le monde puisse essayer. Revenez demain, ou feuilletez les textes."],
      length: ["Question trop courte ou trop longue", "Écrivez entre 4 et 400 caractères."],
      broken: ["Le serveur ne répond pas", "La question n'a pas pu être traitée. Réessayez dans un instant."],
    },
  },
  ar: {
    title: "فصل، القانون المغربي مادة بمادة", how: "النصوص وحدودها", head: "ماذا يقول القانون المغربي؟", sub: "«فصل» مساعد بالذكاء الاصطناعي. اطرح سؤالك، فيفتح المادة المناسبة ويُبرز الكلمات التي تجيب.",
    field: "اطرح سؤالك على الذكاء الاصطناعي", hint: "اكتب سؤالك بكلماتك", ask: "اسأل الذكاء الاصطناعي", info: "هذا ذكاء اصطناعي وليس محاميا، وقد يخطئ.", try: "أربعة أسئلة للبداية", drawer: "النصوص العشرة", count: (n) => `${n} مادة`,
    s1: "أبحث عن الملف المناسب", s2: "أقرأ المواد", s3: "أتحقق من كل اقتباس، كلمة بكلمة", article: (n) => `المادة ${n}`, stamp: ["اقتباس مطابق", "كلمة بكلمة"], answer: "جواب الذكاء الاصطناعي", missing: "ما لا تقوله هذه المواد",
    thrown: (n) => n === 1 ? "حُذفت جملة من جواب الذكاء الاصطناعي: اقتباسها أو أرقامها غير موجودة في القانون." : `حُذفت جمل من جواب الذكاء الاصطناعي (${n}): اقتباسها أو أرقامها غير موجودة في القانون.`,
    none: "لا جواب في النصوص العشرة", noneSub: "«فصل» يتوقف هنا بدل أن يخترع جوابا.", near: "أقرب المواد", again: "اطرح سؤالا آخر", seen: "جواب محفوظ، تمت مراجعته قبل النشر.", live: "كتبه ذكاء اصطناعي انطلاقا من المواد المعروضة. اقرأ المادة قبل أن تقرر.", lawyer: "لحالتك الخاصة، استشر محاميا.",
    ar: "العربية", fr: "Français", old: "الترجمة أقدم من النص العربي: قد تكون الأرقام تغيرت. النص العربي هو المعتمد.", auth: "النص العربي هو المعتمد.", version: (d) => `صيغة ${d}`, pdf: (p) => p ? `النص الرسمي، صفحة ${p}` : "النص الرسمي", read: "اقرأها في الملف",
    find: "رقم المادة أو كلمة", nothing: "لا توجد مادة بهذه الكلمات. جرب كلمة أخرى أو رقما.", back: "أغلق الملف", more: "عرض المزيد",
    errors: {
      full: ["انتهت حصة اليوم", "يعمل «فصل» بخدمة مجانية تتجدد كل ليلة عند منتصف الليل (UTC). النصوص العشرة تبقى متاحة."],
      enough: ["طرحت 15 سؤالا اليوم", "هذا هو الحد لكل شخص حتى يتمكن الجميع من التجربة. عد غدا أو تصفح النصوص."],
      length: ["السؤال قصير جدا أو طويل جدا", "اكتب ما بين 4 و400 حرف."],
      broken: ["لا جواب من الخادم", "تعذرت معالجة السؤال. أعد المحاولة بعد لحظة."],
    },
  },
  en: {
    title: "Fasl, Moroccan law article by article", how: "Texts and limits", head: "What does Moroccan law say?", sub: "Fasl is an AI assistant. Ask your question: it opens the right article and highlights the words that answer it.",
    field: "Ask the AI your question", hint: "Write your question in your own words", ask: "Ask the AI", info: "This is an AI, not a lawyer. It can make mistakes.", try: "Four questions to start with", drawer: "The ten texts", count: (n) => `${n} articles`,
    s1: "Looking for the right folder", s2: "Reading the articles", s3: "Checking every quote, word by word", article: (n) => `Article ${n}`, stamp: ["quote checked", "word for word"], answer: "The AI's answer", missing: "What these articles do not say",
    thrown: (n) => n === 1 ? "One sentence of the AI was thrown away: its quote or its numbers were not in the law." : `${n} sentences of the AI were thrown away: their quote or their numbers were not in the law.`,
    none: "None of the ten texts answers this", noneSub: "Fasl stops here instead of making something up.", near: "The closest articles", again: "Ask another question", seen: "Saved answer, read before it was published.", live: "Written by an AI from the articles shown here. Read the article before you decide.", lawyer: "For your own case, see a lawyer.",
    ar: "العربية", fr: "Français", old: "This translation is older than the Arabic text: the figures may have changed. The Arabic text is the law.", auth: "The Arabic text is the law.", version: (d) => `Version of ${d}`, pdf: (p) => p ? `Official text, page ${p}` : "Official text", read: "Read it in the folder",
    find: "Article number or word", nothing: "No article with these words. Try an Arabic or French word, or a number.", back: "Close the folder", more: "Show more",
    errors: {
      full: ["Today's free quota is used up", "Fasl runs on a free plan that starts again every night at midnight (UTC). The ten texts can still be read."],
      enough: ["You asked 15 questions today", "That is the limit for one person, so that everybody can try. Come back tomorrow, or leaf through the texts."],
      length: ["Question too short or too long", "Write between 4 and 400 characters."],
      broken: ["No answer from the server", "The question could not be handled. Try again in a moment."],
    },
  },
};

export const ABOUT = {
  fr: {
    h: "Les textes et leurs limites", intro: "Fasl ne connaît que dix textes, dans la version indiquée. Une loi votée après cette date n'y est pas.", table: ["Texte", "Arabe", "Français"], none: "pas de traduction",
    parts: [
      ["Ce qu'il faut savoir", ["La réforme du Code de la famille annoncée en 2024 n'est pas encore votée. Fasl applique le texte en vigueur, pas le projet.", "Le texte arabe fait foi. Plusieurs traductions françaises sont plus anciennes : pour le chèque sans provision, la traduction dit encore un à cinq ans de prison, la loi dit aujourd'hui six mois à trois ans. Fasl répond avec l'arabe et le signale.", "L'article 573 du Code des obligations et des contrats a été modifié par la loi 40.24 en 2024. Fasl a la version de 2021.", "Les textes ont été extraits de PDF. Un mot peut être abîmé : le lien vers le texte officiel est sous chaque article.", "La question est envoyée à Cloudflare pour la recherche, et à une IA de Groq, OpenRouter, Google ou Cloudflare pour la réponse. Fasl ne l'enregistre pas, mais ces services gratuits peuvent la garder, et Google peut s'en servir pour améliorer ses produits. N'écrivez ni nom, ni numéro de carte."]],
      ["Comment la réponse est vérifiée", ["Une IA reformule la question en termes juridiques, puis la recherche compare son sens à celui de plus de 5 000 articles.", "Une deuxième étape rédige la réponse à partir des huit articles les plus proches. Chaque phrase doit citer l'article, mot pour mot.", "Un programme, pas une IA, cherche la citation dans la loi et compare les chiffres. Si l'un des deux manque, la phrase est écartée."]],
    ],
    test: "L'examen", testIntro: "34 questions du quotidien en français, en arabe et en anglais, jamais utilisées pour régler Fasl, et 8 questions hors sujet. Les articles attendus ont été notés avant.",
    rows: [["Bon article trouvé", 33, 34], ["Réponse qui cite l'article attendu", 30, 34], ["Fasl se tait quand la loi n'est pas là", 8, 8]],
    after: "Les erreurs de cet examen ont ensuite servi à corriger Fasl. Le score affiché est celui du premier passage.", who: "Mohammed Fakir, 2026.", code: "Le code sur GitHub",
  },
  ar: {
    h: "النصوص وحدودها", intro: "لا يعرف «فصل» إلا عشرة نصوص، بالصيغة المبينة. القانون الصادر بعد هذا التاريخ غير موجود هنا.", table: ["النص", "العربية", "الفرنسية"], none: "بدون ترجمة",
    parts: [
      ["ما يجب معرفته", ["إصلاح مدونة الأسرة المعلن سنة 2024 لم يُصوت عليه بعد. «فصل» يعتمد النص الجاري به العمل وليس المشروع.", "النص العربي هو المعتمد. بعض الترجمات الفرنسية أقدم: في الشيك بدون مؤونة تقول الترجمة من سنة إلى خمس سنوات، بينما يقول القانون اليوم من ستة أشهر إلى ثلاث سنوات. يجيب «فصل» انطلاقا من العربية وينبه إلى ذلك.", "عُدل الفصل 573 من قانون الالتزامات والعقود بالقانون 40.24 سنة 2024. لدى «فصل» صيغة 2021.", "استُخرجت النصوص من ملفات PDF وقد تكون كلمة ما متضررة: رابط النص الرسمي تحت كل مادة.", "يُرسل السؤال إلى Cloudflare من أجل البحث، وإلى ذكاء اصطناعي لدى Groq أو OpenRouter أو Google أو Cloudflare من أجل الجواب. لا يحتفظ به «فصل»، لكن هذه الخدمات المجانية قد تحتفظ به، وقد تستعمله Google لتحسين منتجاتها. لا تكتب اسما أو رقم بطاقة."]],
      ["كيف يتم التحقق من الجواب", ["يعيد ذكاء اصطناعي صياغة السؤال بلغة القانون، ثم يقارن البحث معناه بمعنى أكثر من 5000 مادة.", "تُكتب بعدها الإجابة انطلاقا من أقرب ثماني مواد، وكل جملة يجب أن تقتبس المادة كلمة بكلمة.", "برنامج عادي، وليس ذكاء اصطناعيا، يبحث عن الاقتباس في القانون ويقارن الأرقام. إذا غاب أحدهما حُذفت الجملة."]],
    ],
    test: "الامتحان", testIntro: "34 سؤالا من الحياة اليومية بالعربية والفرنسية والإنجليزية، لم تُستعمل لضبط «فصل»، و8 أسئلة خارج الموضوع. حُددت المواد المنتظرة مسبقا.",
    rows: [["إيجاد المادة الصحيحة", 33, 34], ["الجواب يقتبس المادة المنتظرة", 30, 34], ["«فصل» يسكت عندما لا يوجد نص", 8, 8]],
    after: "استُعملت أخطاء هذا الامتحان بعد ذلك لتصحيح «فصل». النتيجة المعروضة هي نتيجة المرة الأولى.", who: "Mohammed Fakir، 2026.", code: "الشفرة على GitHub",
  },
  en: {
    h: "The texts and their limits", intro: "Fasl only knows ten texts, in the version shown. A law passed after that date is not here.", table: ["Text", "Arabic", "French"], none: "no translation",
    parts: [
      ["What you should know", ["The reform of the Family code announced in 2024 has not been passed yet. Fasl uses the law in force, not the bill.", "The Arabic text is the law. Several French translations are older: for a bad cheque, the translation still says one to five years in prison, while the law now says six months to three years. Fasl answers from the Arabic and tells you.", "Article 573 of the Code of obligations and contracts was changed by law 40.24 in 2024. Fasl has the version of 2021.", "The texts were extracted from PDF files. A word can be damaged: the link to the official text is under every article.", "Your question is sent to Cloudflare for the search, and to an AI of Groq, OpenRouter, Google or Cloudflare for the answer. Fasl does not keep it, but these free services may, and Google may use it to improve its products. Do not write a name or a card number."]],
      ["How an answer is checked", ["An AI rewrites the question in legal words, then the search compares its meaning with more than 5,000 articles.", "A second step writes the answer from the eight closest articles. Every sentence has to quote the article, word for word.", "A program, not an AI, looks for the quote in the law and compares the numbers. If one of them is missing, the sentence is thrown away."]],
    ],
    test: "The exam", testIntro: "34 everyday questions in French, Arabic and English, never used to tune Fasl, and 8 off-topic ones. The expected articles were written down before.",
    rows: [["Right article found", 33, 34], ["Answer that quotes the expected article", 30, 34], ["Fasl stays silent when the law is not there", 8, 8]],
    after: "The mistakes of this exam were then used to correct Fasl. The score shown is the one of the first run.", who: "Mohammed Fakir, 2026.", code: "The code on GitHub",
  },
};
