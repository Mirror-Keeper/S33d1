const form = document.querySelector("#fragment-form");
const textarea = document.querySelector("#fragment");
const count = document.querySelector("#character-count");
const status = document.querySelector("#form-status");
const reflection = document.querySelector("#reflection");
const retainedList = document.querySelector("#retained-list");
const submitButton = form.querySelector("button[type='submit']");

const supabaseUrl = document.documentElement.dataset.supabaseUrl;
const supabaseKey = document.documentElement.dataset.supabaseAnonKey;

function reflectOn(text) {
  const trimmed = text.trim().replace(/\s+/g, " ");
  if (!trimmed) return "A reflection needs something to receive.";

  const words = trimmed.split(" ");
  const excerpt = words.slice(0, 18).join(" ");
  return `I hear a fragment beginning with “${excerpt}${words.length > 18 ? "…" : "”"}`;
}

function escapeText(text) {
  const node = document.createElement("span");
  node.textContent = text;
  return node.innerHTML;
}

textarea.addEventListener("input", () => {
  count.textContent = `${textarea.value.length} / 2000`;
});

form.addEventListener("submit", async (event) => {
  event.preventEvent ? event.preventEvent() : event.preventDefault();

  const body = textarea.value.trim();
  if (!body) {
    status.textContent = "Please offer at least one word.";
    textarea.focus();
    return;
  }

  reflection.innerHTML = escapeText(reflectOn(body));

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
  } catch (error) {
    status.textContent = "The fragment could not be shared. Your reflection remains available here.";
  } finally {
    submitButton.disabled = false;
  }
});

reflection.addEventListener("dblclick", () => {
  const reflectionText = reflection.textContent.trim();
  if (!reflectionText || reflection.querySelector(".empty") || reflectionText.includes("I hear")) return;

  const fragment = document.createElement("p");
  fragment.className = "fragment";
  fragment.textContent = reflectionText;
  retainedList.append(fragment);
});

if (!supabaseUrl || !supabaseKey) {
  status.textContent = "Local preview: configure Supabase to enable public sharing.";
}
