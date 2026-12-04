const form = document.querySelector("#fragment-form");
const textarea = document.querySelector("#fragment");
const count = document.querySelector("#character-count");
const status = document.querySelector("#form-status");
const reflection = document.querySelector("#reflection");
const retainedList = document.querySelector("#retained-list");
const publicFragments = document.querySelector("#public-fragments");
const publicWallStatus = document.querySelector("#public-wall-status");
const languageConnections = document.querySelector("#language-connections");
const submitButton = form.querySelector("button[type='submit']");

const supabaseUrl = document.documentElement.dataset.supabaseUrl;
const supabaseKey = document.documentElement.dataset.supabaseAnonKey;
let loadedPublicFragments = [];
let publicFragmentsLoadState = "loading";
let selectedConnection = null;

function reflectOn(text) {
  const trimmed = text.trim().replace(/\s+/g, " ");
  if (!trimmed) return "A reflection needs something to receive.";

  const words = trimmed.split(" ");
  const excerpt = words.slice(0, 18).join(" ");
  return `I hear a fragment beginning with “${excerpt}${words.length > 18 ? "…”" : "”"}`;
}

function escapeText(text) {
  const node = document.createElement("span");
  node.textContent = text;
  return node.innerHTML;
}

function renderConnectionContext(observation, headingText, results) {
  const heading = document.createElement("h3");
  heading.className = "connection-context-heading";
  heading.tabIndex = -1;
  heading.textContent = `${headingText}: “${observation.value}”`;
  languageConnections.append(heading);

  const method = document.createElement("p");
  method.className = "section-note";
  method.textContent =
    "Matching uses case-insensitive Unicode letter/number tokens, including apostrophes and hyphens. Words match whole tokens; phrases match exact consecutive 2–3-token sequences within sentence segments split at periods, exclamation marks, or question marks. This is lexical matching, not interpretation.";
  languageConnections.append(method);

  const passagesHeading = document.createElement("h4");
  passagesHeading.className = "connection-passages-heading";
  passagesHeading.textContent = "Original matching passages";
  languageConnections.append(passagesHeading);

  const groups = document.createElement("div");
  groups.className = "connection-context-groups";

  observation.fragmentRefs.forEach(reference => {
    const group = document.createElement("section");
    group.className = "connection-context-group";

    const groupHeading = document.createElement("h4");
    groupHeading.textContent = reference;
    group.append(groupHeading);

    const index = results.fragmentIndexesByReference[reference];
    const fragment = loadedPublicFragments[index];
    if (
      !Number.isInteger(index) ||
      index < 0 ||
      !fragment ||
      typeof fragment.body !== "string"
    ) {
      const message = document.createElement("p");
      message.textContent = "Original context is unavailable for this loaded fragment.";
      group.append(message);
      groups.append(group);
      return;
    }

    const passages = window.findConnectionContexts(
      fragment.body,
      observation.type,
      observation.value
    );
    if (passages.length === 0) {
      const message = document.createElement("p");
      message.textContent = "No matching original sentence context is available.";
      group.append(message);
    } else {
      passages.forEach(passage => {
        const paragraph = document.createElement("p");
        paragraph.className = "connection-passage";
        paragraph.textContent = passage;
        group.append(paragraph);
      });
    }

    groups.append(group);
  });

  languageConnections.append(groups);

  const backButton = document.createElement("button");
  backButton.type = "button";
  backButton.className = "back-to-connections";
  backButton.textContent = "Back to connections";
  backButton.addEventListener("click", () => {
    selectedConnection = null;
    renderLanguageConnections();
    const firstChoice = languageConnections.querySelector(".connection-choice");
    if (firstChoice) firstChoice.focus();
  });
  languageConnections.append(backButton);
  heading.focus();
}

function renderLanguageConnections() {
  if (!languageConnections) return;
  languageConnections.replaceChildren();

  if (publicFragmentsLoadState !== "loaded") {
    selectedConnection = null;
    const message = document.createElement("p");
    message.textContent = publicFragmentsLoadState === "loading"
      ? "Language connections are loading with the public fragments…"
      : "Language connections are unavailable because public fragments could not be loaded.";
    languageConnections.append(message);
    return;
  }

  const note = document.createElement("p");
  note.className = "section-note";
  note.textContent =
    "These temporary observations describe language overlap in the newest 50 loaded public fragments, not shared meaning, identity, authorship, or intention.";
  languageConnections.append(note);

  const analyzer = window.analyseCrossFragmentConnections;
  if (!analyzer) {
    selectedConnection = null;
    const message = document.createElement("p");
    message.textContent = "Language connections are unavailable.";
    languageConnections.append(message);
    return;
  }

  let results;
  try {
    results = analyzer(loadedPublicFragments);
  } catch {
    selectedConnection = null;
    languageConnections.replaceChildren();
    const message = document.createElement("p");
    message.textContent = "Language connections are unavailable.";
    languageConnections.append(message);
    return;
  }

  const groups = [
    { key: "sharedWords", heading: "Shared content words" },
    { key: "repeatedPhrases", heading: "Exact repeated phrases" }
  ];

  if (selectedConnection) {
    const group = groups.find(item => item.key === selectedConnection.groupKey);
    const observation = group &&
      results[group.key].find(item => item.value === selectedConnection.value);
    if (observation) {
      renderConnectionContext(observation, group.heading, results);
      return;
    }
    selectedConnection = null;
    languageConnections.replaceChildren(note);
  }

  let resultCount = 0;

  groups.forEach(group => {
    const observations = results[group.key];
    if (!observations.length) return;

    const heading = document.createElement("h3");
    heading.textContent = group.heading;
    languageConnections.append(heading);

    const list = document.createElement("ul");
    observations.forEach(observation => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "connection-choice";
      const refs = observation.fragmentRefs.join(", ");
      button.textContent = group.key === "sharedWords"
        ? `“${observation.value}” appears in ${refs}.`
        : `“${observation.value}” appears as an exact phrase in ${refs}.`;
      button.addEventListener("click", () => {
        selectedConnection = {
          groupKey: group.key,
          value: observation.value
        };
        renderLanguageConnections();
      });
      item.append(button);
      list.append(item);
      resultCount += 1;
    });
    languageConnections.append(list);
  });

  if (resultCount === 0) {
    const message = document.createElement("p");
    message.textContent = "No shared content words or exact repeated phrases were detected across distinct loaded fragments.";
    languageConnections.append(message);
  }
}

async function loadPublicFragments() {
  selectedConnection = null;

  if (!supabaseUrl || !supabaseKey) {
    loadedPublicFragments = [];
    publicFragmentsLoadState = "unavailable";
    publicWallStatus.textContent = "The public fragment wall is unavailable until Supabase is configured. Local reflection is still available.";
    publicFragments.replaceChildren();
    renderLanguageConnections();
    return;
  }

  publicFragmentsLoadState = "loading";
  renderLanguageConnections();
  publicWallStatus.textContent = "Loading public fragments…";
  publicFragments.replaceChildren();

  const query = new URLSearchParams({
    select: "id,body,created_at",
    order: "created_at.desc",
    limit: "50"
  });

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/fragments?${query}`, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`
      }
    });

    if (!response.ok) throw new Error(`Unable to load fragments (${response.status})`);

    const fragments = await response.json();
    if (!Array.isArray(fragments)) throw new Error("Unexpected fragments response");

    // Keep only this fetched snapshot in memory; no browser storage is used.
    loadedPublicFragments = fragments.slice(0, 50);
    publicFragmentsLoadState = "loaded";
    if (loadedPublicFragments.length === 0) {
      publicWallStatus.textContent = "No public fragments yet. You can be the first to share one.";
      renderLanguageConnections();
      return;
    }

    const fragmentElements = loadedPublicFragments.map((item) => {
      const article = document.createElement("article");
      article.className = "fragment";

      const body = document.createElement("p");
      body.textContent = typeof item.body === "string" ? item.body : "";
      article.append(body);

      if (item.created_at) {
        const date = document.createElement("time");
        date.dateTime = item.created_at;
        const parsedDate = new Date(item.created_at);
        date.textContent = Number.isNaN(parsedDate.getTime())
          ? ""
          : parsedDate.toLocaleString();
        if (date.textContent) article.append(date);
      }

      return article;
    });

    publicFragments.replaceChildren(...fragmentElements);
    publicWallStatus.textContent = `Showing ${loadedPublicFragments.length} public fragment${loadedPublicFragments.length === 1 ? "" : "s"}.`;
    renderLanguageConnections();
  } catch (error) {
    loadedPublicFragments = [];
    publicFragmentsLoadState = "unavailable";
    publicWallStatus.textContent = "The public fragments could not be loaded. Please try again later.";
    renderLanguageConnections();
  }
}

textarea.addEventListener("input", () => {
  count.textContent = `${textarea.value.length} / 2000`;
});

form.addEventListener("submit", async (event) => {
  event.preventEvent = true;
  event.preventDefault();

  const body = textarea.value.trim();
  if (!body) {
    status.textContent = "Please offer at least one word.";
    textarea.focus();
    return;
  }

  reflection.innerHTML = escapeText(reflectOn(body));
  if (window.renderLanguageProfile) {
    window.renderLanguageProfile(body);
  }
  if (!supabaseUrl || !supabaseKey) {
    status.textContent = "This reflection is local only; the Supabase connection is not configured.";
    return;
  }

  submitButton.disabled = true;
  status.textContent = "Sharing…";

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/fragments`, {
      method: "POST",
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal"
      },
      body: JSON.stringify({ body })
    });

    if (!response.ok) throw new Error(`Unable to share (${response.status})`);

    status.textContent = "Shared publicly as an anonymous fragment.";
    await loadPublicFragments();
  } catch (error) {
    status.textContent = "The fragment could not be shared. Your reflection remains available here.";
  } finally {
    submitButton.disabled = false;
  }
});

reflection.addEventListener("dblclick", () => {
  const reflectionText = reflection.textContent.trim();
  if (!reflectionText || reflection.querySelector(".empty")) return;

  const fragment = document.createElement("p");
  fragment.className = "fragment";
  fragment.textContent = reflectionText;
  retainedList.append(fragment);
});

if (!supabaseUrl || !supabaseKey) {
  status.textContent = "Local preview: configure Supabase to enable public sharing.";
}

loadPublicFragments();
