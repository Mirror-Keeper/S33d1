(function () {
  const stopWords = new Set([
    "the", "and", "for", "that", "with", "this", "from",
    "are", "was", "were", "have", "has", "had", "but",
    "not", "you", "your", "they", "them", "their",
    "then", "than", "there", "here", "what", "when",
    "where", "which", "who", "how", "why", "into",
    "onto", "about", "because", "while", "will", "would",
    "could", "should", "can", "may", "might", "its",
    "it's", "our", "out", "all", "one"
  ]);

  const MAX_CROSS_FRAGMENT_RESULTS = 5;
  const MAX_ANALYSED_FRAGMENTS = 50;

  function tokenize(text) {
    return (text.match(/[\p{L}\p{N}’'-]+/gu) || [])
      .map(word => word.toLowerCase());
  }

  function isContentWord(word) {
    return word.length > 2 && !stopWords.has(word);
  }

  function isEligiblePhrase(words) {
    return words.some(isContentWord);
  }

  function findRepeatedPhrases(sentences) {
    const frequencies = new Map();

    sentences.forEach(sentence => {
      const tokens = tokenize(sentence);

      for (let size = 2; size <= 3; size++) {
        for (let i = 0; i <= tokens.length - size; i++) {
          const phraseWords = tokens.slice(i, i + size);
          if (!isEligiblePhrase(phraseWords)) continue;

          const phrase = phraseWords.join(" ");
          frequencies.set(phrase, (frequencies.get(phrase) || 0) + 1);
        }
      }
    });

    return [...frequencies.entries()]
      .filter(([, count]) => count > 1)
      .sort((a, b) =>
        b[1] - a[1] ||
        b[0].split(" ").length - a[0].split(" ").length
      )
      .slice(0, 3);
  }

  function findContrastMarkers(text) {
    const markers = [
      "rather than",
      "although",
      "however",
      "whereas",
      "instead",
      "but"
    ];

    return markers.filter(marker => {
      const pattern = marker.split(" ").join("\\s+");
      return new RegExp(`\\b${pattern}\\b`, "i").test(text);
    });
  }

  function analyseCrossFragmentConnections(fragments) {
    const wordFragments = new Map();
    const phraseFragments = new Map();
    const fragmentIndexesByReference = new Map();
    const seenIds = new Set();
    const fragmentRefs = [];

    (Array.isArray(fragments) ? fragments : [])
      .slice(0, MAX_ANALYSED_FRAGMENTS)
      .forEach((fragment, index) => {
        if (!fragment || (typeof fragment.id !== "string" && typeof fragment.id !== "number")) return;

        const idKey = `${typeof fragment.id}:${fragment.id}`;
        if (seenIds.has(idKey) || typeof fragment.body !== "string") return;
        seenIds.add(idKey);

        const reference = `Loaded fragment ${index + 1}`;
        fragmentRefs.push(reference);
        fragmentIndexesByReference.set(reference, index);
        const clean = fragment.body.trim().replace(/\s+/g, " ");
        const words = tokenize(clean);

        // A Set makes repeated occurrences within one fragment count only once.
        const contentWords = new Set(words.filter(isContentWord));
        contentWords.forEach(word => {
          if (!wordFragments.has(word)) wordFragments.set(word, new Set());
          wordFragments.get(word).add(reference);
        });

        // Match Stage A: overlapping 2–3 token windows, sentence-local, with
        // at least one token longer than two characters outside the stop list.
        const sentences = clean
          .split(/[.!?]+/)
          .filter(part => part.trim().length > 0);
        const phrasesInFragment = new Set();
        sentences.forEach(sentence => {
          const tokens = tokenize(sentence);
          for (let size = 2; size <= 3; size++) {
            for (let i = 0; i <= tokens.length - size; i++) {
              const phraseWords = tokens.slice(i, i + size);
              if (isEligiblePhrase(phraseWords)) {
                phrasesInFragment.add(phraseWords.join(" "));
              }
            }
          }
        });

        // A fragment contributes at most once to each phrase connection.
        phrasesInFragment.forEach(phrase => {
          if (!phraseFragments.has(phrase)) phraseFragments.set(phrase, new Set());
          phraseFragments.get(phrase).add(reference);
        });
      });

    const byText = (a, b) => a.value.localeCompare(b.value);
    const sharedWords = [...wordFragments.entries()]
      .filter(([, refs]) => refs.size >= 2)
      .map(([value, refs]) => ({ type: "word", value, fragmentRefs: [...refs] }))
      .sort(byText)
      .slice(0, MAX_CROSS_FRAGMENT_RESULTS);
    const repeatedPhrases = [...phraseFragments.entries()]
      .filter(([, refs]) => refs.size >= 2)
      .map(([value, refs]) => ({ type: "phrase", value, fragmentRefs: [...refs] }))
      .sort(byText)
      .slice(0, MAX_CROSS_FRAGMENT_RESULTS);

    const connectedReferences = new Set(
      [...sharedWords, ...repeatedPhrases]
        .flatMap(connection => connection.fragmentRefs)
    );
    const indexesByReference = {};
    connectedReferences.forEach(reference => {
      indexesByReference[reference] = fragmentIndexesByReference.get(reference);
    });

    return {
      sharedWords,
      repeatedPhrases,
      fragmentIndexesByReference: indexesByReference
    };
  }

  function containsTokenSequence(tokens, sequence) {
    for (let start = 0; start <= tokens.length - sequence.length; start++) {
      if (sequence.every((token, offset) => tokens[start + offset] === token)) {
        return true;
      }
    }

    return false;
  }

  function findConnectionContexts(text, type, value) {
    if (typeof text !== "string" || typeof value !== "string") {
      throw new TypeError("Context extraction requires text and a connection value.");
    }

    if (type !== "word" && type !== "phrase") {
      throw new TypeError("Context extraction requires a word or phrase connection.");
    }

    const connectionTokens = tokenize(value);
    if (
      (type === "word" && connectionTokens.length !== 1) ||
      (type === "phrase" && (connectionTokens.length < 2 || connectionTokens.length > 3))
    ) {
      throw new TypeError("The connection value does not match its connection type.");
    }

    const contexts = [];
    const sentenceBoundaries = /[.!?]+/g;
    let sentenceStart = 0;
    let boundary;

    while ((boundary = sentenceBoundaries.exec(text)) !== null) {
      const sentenceTokens = tokenize(text.slice(sentenceStart, boundary.index));
      if (containsTokenSequence(sentenceTokens, connectionTokens)) {
        contexts.push(text.slice(sentenceStart, sentenceBoundaries.lastIndex));
      }
      sentenceStart = sentenceBoundaries.lastIndex;
    }

    const finalSentence = text.slice(sentenceStart);
    if (containsTokenSequence(tokenize(finalSentence), connectionTokens)) {
      contexts.push(finalSentence);
    }

    return contexts;
  }

  function analyseFragment(text) {
    const clean = text.trim().replace(/\s+/g, " ");

    const words = tokenize(clean);
    const lowerWords = words;

    const sentences = clean
      .split(/[.!?]+/)
      .filter(part => part.trim().length > 0);

    const observations = [];
    const prompts = [];

    observations.push(
      `The fragment contains ${words.length} words across approximately ${sentences.length} sentence${sentences.length === 1 ? "" : "s"}.`
    );

    const firstPerson = lowerWords.filter(word =>
      ["i", "me", "my", "mine", "we", "us", "our", "ours"].includes(word)
    ).length;

    const secondPerson = lowerWords.filter(word =>
      ["you", "your", "yours"].includes(word)
    ).length;

    if (firstPerson > 0) {
      observations.push(
        `First-person language appears ${firstPerson} time${firstPerson === 1 ? "" : "s"}.`
      );
    }

    if (secondPerson > 0) {
      observations.push(
        `Second-person language appears ${secondPerson} time${secondPerson === 1 ? "" : "s"}.`
      );
    }

    const questions = (clean.match(/\?/g) || []).length;
    const exclamations = (clean.match(/!/g) || []).length;

    if (questions > 0) {
      observations.push(
        `The fragment contains ${questions} question mark${questions === 1 ? "" : "s"}.`
      );
      prompts.push(
        "Are the questions seeking answers, or opening possibilities?"
      );
    }

    if (exclamations > 0) {
      observations.push(
        `The fragment contains ${exclamations} exclamation mark${exclamations === 1 ? "" : "s"}.`
      );
      prompts.push(
        "What changes if the emphasis is read as excitement, urgency, or simply punctuation?"
      );
    }

    const frequencies = new Map();

    lowerWords.forEach(word => {
      if (isContentWord(word)) {
        frequencies.set(word, (frequencies.get(word) || 0) + 1);
      }
    });

    const repeated = [...frequencies.entries()]
      .filter(([, count]) => count > 1)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    if (repeated.length > 0) {
      observations.push(
        `Repeated words: ${repeated.map(([word, count]) => `${word} (${count})`).join(", ")}.`
      );
      prompts.push(
        "Do the repeated words reinforce one idea, or carry different meanings in different places?"
      );
    } else {
      observations.push("No repeated content words were detected by this simple check.");
    }

    const repeatedPhrases = findRepeatedPhrases(sentences);

    if (repeatedPhrases.length > 0) {
      observations.push(
        `Repeated phrases: ${repeatedPhrases
          .map(([phrase, count]) => `${phrase} (${count})`)
          .join(", ")}.`
      );
    }

    const contrastMarkers = findContrastMarkers(clean);

    if (contrastMarkers.length > 0) {
      observations.push(
        `Explicit contrast markers: ${contrastMarkers.join(", ")}.`
      );
    }

    if (firstPerson === 0 && secondPerson === 0) {
      observations.push(
        "No first-person or second-person pronouns were detected."
      );
    }

    if (prompts.length === 0) {
      prompts.push(
        "What meanings become visible when the fragment is read from more than one perspective?"
      );
    }

    return { observations, prompts };
  }

  window.analyseCrossFragmentConnections = analyseCrossFragmentConnections;
  window.findConnectionContexts = findConnectionContexts;

  window.renderLanguageProfile = function (text) {
    const container = document.querySelector("#language-profile");
    if (!container) return;

    const result = analyseFragment(text);
    container.replaceChildren();

    const observationHeading = document.createElement("h3");
    observationHeading.textContent = "Observable features";
    container.append(observationHeading);

    const observationList = document.createElement("ul");

    result.observations.forEach(item => {
      const entry = document.createElement("li");
      entry.textContent = item;
      observationList.append(entry);
    });

    container.append(observationList);

    const promptHeading = document.createElement("h3");
    promptHeading.textContent = "Questions for reflection";
    container.append(promptHeading);

    const promptList = document.createElement("ul");

    result.prompts.forEach(item => {
      const entry = document.createElement("li");
      entry.textContent = item;
      promptList.append(entry);
    });

    container.append(promptList);

    const note = document.createElement("p");
    note.className = "section-note";
    note.textContent =
      "These are text-based observations and exploratory questions. They do not establish the author's identity, intention, emotional state, or abilities.";

    container.append(note);
  };
})();
