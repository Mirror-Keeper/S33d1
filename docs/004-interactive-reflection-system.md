# Building Block 004 — The Interactive Reflection System

**Status: Stage A implemented and verified. Future extensions remain proposals.**

## Working principle

**Transparent fluidity, without creating weighted structure.**

Stage A extends the Reflection Engine's local text observations. It preserves the
existing reflection and prompts and does not introduce scores, rankings, profiles,
identity claims, or external analysis services.

## 1. Verified Stage A functionality

### Repeated content words

The engine lowercases word tokens and detects repeated words that are longer than
two characters and are not in the stop-word list. It reports up to five repeated
content words and their occurrence counts.

This is a lexical observation, not an interpretation of why a word is repeated
or whether its repetition is important. The existing repeated-word prompt invites
reflection without asserting meaning.

### Repeated 2–3 word phrases

The engine generates overlapping windows of two and three consecutive tokens
within sentence fragments.

A phrase is eligible only when it contains at least one token that:

- is longer than two characters; and
- is not in the stop-word list.

Mixed phrases may qualify when they meet this condition. Phrases containing only
short tokens or stop words do not qualify.

The helper accumulates phrase frequencies across the sentence fragments. A
phrase is reported only when its generated-window count is greater than one.
Because windows overlap, repeated occurrences may come from overlapping windows
within a fragment as well as occurrences in separate fragments. Windows are
generated within each sentence fragment and do not cross fragment boundaries.

Results are sorted by descending frequency; when frequencies tie, phrases with
more tokens sort first. Only the top three results are displayed. Other repeated
phrases may therefore be omitted.

For example, the input:

> Light finds a way. Light finds a way.

produces repeated phrase matches such as `light finds`, `finds a`, `a way`,
`light finds a`, and `finds a way`; the display limit means not all matches
necessarily appear.

When matches exist, the observation is formatted as:

> Repeated phrases: phrase (count).

### Explicit lexical contrast markers

The engine checks for these markers, case-insensitively:

- `rather than`
- `although`
- `however`
- `whereas`
- `instead`
- `but`

Multiword markers allow flexible whitespace between their words. The check
establishes only that a listed marker occurs in the text. Its presence does not
establish rhetorical intent, actual contrast, or the marker's function in context.

When markers are detected, the observation is formatted as:

> Explicit contrast markers: but, although.

## 2. Existing functionality preserved

Stage A leaves the existing observations and prompts in place. The engine
continues to provide:

- Total word counts.
- Approximate sentence counts.
- Question-mark and exclamation-mark counts, with their existing prompts.
- First-person and second-person language counts.
- A pronoun-absence observation when neither pronoun set is detected.
- Repeated content-word observations and their existing reflection prompt.
- The fallback reflection prompt when no specific prompt has otherwise been added.
- The fixed-format fragment reflection in `app.js`.

The phrase and contrast-marker observations do not add new prompts. Observations
describe features detected in the text; they do not establish the contributor's
identity, intention, emotional state, abilities, or meaning.

## 3. Processing model

Stage A analysis is deterministic and local to the browser.

- Input is trimmed and consecutive whitespace is collapsed.
- Word tokens are lowercased for counting and phrase matching.
- Tokenization uses Unicode letters and numbers, while allowing certain internal
  apostrophes and hyphens.
- Sentence fragments are estimated by splitting on `.`, `!`, and `?`.
- The engine builds observations and prompts in `reflection-engine.js`.
- The renderer iterates through the returned observation array and renders each
  entry.
- Stage A adds no API, database write, profile, score, ranking, or external model.

Public sharing is a separate application behavior. When configured, `app.js`
submits fragments to Supabase; this is distinct from the local language analysis.

## 4. Verification evidence

The Stage A implementation is present in revision
`6d8677398ffc81dfc53b69666f669e473123375a` of `reflection-engine.js`.

Live browser verification confirmed that:

- Repeated phrases display for `"Light finds a way. Light finds a way."`
- Explicit contrast markers display when present.
- The repeated-word observation remains visible.
- The renderer iterates over and renders the complete observations array.
- `app.js` invokes `window.renderLanguageProfile` when available.

This confirms the described behavior in the tested browser context. It does not
verify intended meaning or rhetorical purpose.

## 5. Implementation limitations

### Phrase detection

- Only 2-word and 3-word windows are generated.
- Windows overlap and matching is limited to sentence fragments.
- The repeated-match requirement is based on generated-window frequency greater
  than one, not semantic similarity.
- Only the top three repeated phrases are displayed.
- The eligibility rule can include mixed phrases with a qualifying meaningful
  token; it does not determine whether the whole phrase is meaningful.
- Sentence-fragment splitting is a simple punctuation-based estimate, not
grammatical sentence parsing.

### Contrast-marker detection

- Detection is lexical, not semantic or rhetorical.
- A marker may occur in a quotation or in a context that does not convey intended
  contrast.
- Flexible whitespace is accepted within multiword markers; intervening words
  or punctuation may prevent a match.

### Text, punctuation, and interpretation

- Commas and semicolons do not split sentence fragments.
- Abbreviations and ellipses can affect sentence estimates.
- Matching is case-insensitive but is not semantic matching.
- Directly analyzing empty text can produce a zero-word, zero-sentence result;
  the normal submission flow rejects empty input.
- Repetition may reflect emphasis, accident, style, habit, copying, or no
  particular meaning. The engine does not distinguish these possibilities.

No observation should be read as a conclusion about identity, intention,
causation, emotional state, ability, character, consciousness, or personal worth.

## 6. Verified functionality versus future proposals

### Verified Stage A functionality

- Repeated content-word detection.
- Repeated overlapping 2–3 word phrase detection with the eligibility,
  frequency, sorting, sentence-fragment, and top-three limits described above.
- Explicit lexical detection of the listed contrast markers.
- Existing word counts, approximate sentence counts, pronoun observations, and
  reflection prompts.
- Deterministic local processing and complete observation-array rendering.
- Live browser confirmation for repeated phrases and contrast markers.

### Future proposals — not existing capabilities

The following are proposals, not verified or implemented Stage A functionality:

- Changing or removing the top-three phrase display limit.
- Matching phrases across sentence boundaries.
- Semantic phrase similarity, clustering, or grouping.
- Rhetorical or contextual interpretation of contrast markers.
- Grammatical sentence parsing.
- Analysis of abstraction, metaphor, tone, intent, or emotional state.
- Scores, rankings, profiles, or weighted importance.
- Semantic or AI-generated interpretation.
- Persistent pattern storage or longitudinal profiling.

Any future work requires separate proposal and implementation. It must preserve
the working principle: **Transparent fluidity, without creating weighted structure.**
