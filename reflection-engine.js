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

  function findRepeatedPhrases(sentences) {
  const frequencies = new Map();

  sentences.forEach(sentence => {
    const tokens = (sentence.match(/[\p{L}\p{N}’'-]+/gu) || [])
      .map(word => word.toLowerCase());

    for (let size = 2; size <= 3; size++) {
      for (let i = 0; i <= tokens.length - size; i++) {
        const phraseWords = tokens.slice(i, i + size);

        // Ignore phrases made entirely of trivial words.
        if (!phraseWords.some(word =>
          word.length > 2 && !stopWords.has(word)
        )) continue;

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
  
  function analyseFragment(text) {
    const clean = text.trim().replace(/\s+/g, " ");

    const words = clean.match(/[\p{L}\p{N}’'-]+/gu) || [];
    const lowerWords = words.map(word => word.toLowerCase());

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
      if (word.length > 2 && !stopWords.has(word)) {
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
