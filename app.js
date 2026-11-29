const form = document.querySelector("#fragment-form");
const textarea = document.querySelector("#fragment");
const count = document.querySelector("#character-count");
const status = document.querySelector("#form-status");
const reflection = document.querySelector("#reflection");
const retainedList = document.querySelector("#retained-list");
const fragmentsStatus = document.querySelector("#fragments-status");
const fragmentsList = document.querySelector("#fragments-list");
const submitButton = form.querySelector("button[type='submit']");

const supabaseUrl = (document.documentElement.dataset.supabaseUrl || "")
  .trim()
  .replace(/\/+$/, "");
const supabaseKey = (document.documentElement.dataset.supabaseAnonKey || "").trim();
const fragmentLimit = 50;
const retainedReflections = new Set();
let isSubmitting = false;

function reflectOn(text) {
  const trimmed = text.trim().replace(/\s+/g, " ");
  if (!trimmed) return "A reflection needs something to receive.";

  const words = trimmed.split(" ");
  const excerpt = words.slice(0, 18).join(" ");
  return `I hear a fragment beginning with “${excerpt}${words.length > 18 ? "…”" : "”"}`;
}

async function loadPublicFragments() {
  fragmentsList.replaceChildren();
  fragmentsStatus.textContent = "Loading fragments…";

  if (!supabaseUrl || !supabaseKey) {
    fragmentsStatus.textContent =
      "Public fragments are unavailable: configure the Supabase URL and anon/publishable key.";
    return;
  }

  const query = new URLSearchParams({
    select: "body,created_at",
    order: "created_at.desc",
    limit: String(fragmentLimit)
  });

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/fragments?${query}`, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`
      }
    });

    if (!response.ok) throw new Error(`Supabase request failed (${response.status})`);

    const fragments = await response.json();
    if (!Array.isArray(fragments)) throw new Error("Unexpected Supabase response");

    if (fragments.length === 0) {
      fragmentsStatus.textContent = "No public fragments yet.";
      return;
    }

    const nodes = fragments.map(({ body }) => {
      const item = document.createElement("p");
      item.className = "fragment";
      item.textContent = typeof body === "string" ? body : "";
      return item;
    });

    fragmentsList.replaceChildren(...nodes);
    fragmentsStatus.textContent = "";
  } catch {
    fragmentsStatus.textContent =
      "Public fragments could not be loaded. Please try again later.";
  }
}

textarea.addEventListener("input", () => {
  count.textContent = `${textarea.value.length} / 2000`;
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (isSubmitting) return;

  const body = textarea.value.trim();
  if (!body) {
    status.textContent = "Please offer at least one word.";
    textarea.focus();
    return;
  }

  reflection.textContent = reflectOn(body);

  if (!supabaseUrl || !supabaseKey) {
    status.textContent = "This reflection is local only; the Supabase connection is not configured.";
    return;
  }

  isSubmitting = true;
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
  } catch {
    status.textContent = "The fragment could not be shared. Your reflection remains available here.";
  } finally {
    isSubmitting = false;
    submitButton.disabled = false;
  }
});

reflection.addEventListener("dblclick", () => {
  const reflectionText = reflection.textContent.trim();
  if (!reflectionText || reflection.querySelector(".empty") || retainedReflections.has(reflectionText)) return;

  const fragment = document.createElement("p");
  fragment.className = "fragment";
  fragment.textContent = reflectionText;
  retainedList.append(fragment);
  retainedReflections.add(reflectionText);
});

if (!supabaseUrl || !supabaseKey) {
  status.textContent = "Local preview: configure Supabase to enable public sharing.";
}

loadPublicFragments();
