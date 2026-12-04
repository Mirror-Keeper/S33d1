# Building Block 003 — Context & Contrast

**Status: Stage C implemented; undergoing review and browser verification.**

## Core principle

**A connection is an invitation to look closer, not a conclusion.**

## Purpose

Stage B identifies shared content words and exact repeated phrases in the public
fragments already loaded by the page. Stage C proposes a way to examine those
connections in their original context.

A match can invite comparison. It does not establish that two fragments share
meaning, intention, authorship, influence, agreement, or importance. Participants
remain responsible for deciding what, if anything, the passages mean to them.

## 1. Relationship to Stage B

Stage C builds on the optional **Language connections** section described in
[Building Block 004](./004-interactive-reflection-system.md).

Stage B reports:

- Shared content words appearing in at least two distinct loaded fragment IDs.
- Exact, normalized 2–3-token phrases appearing in at least two distinct loaded
  fragment IDs.
- Temporary positional references such as “Loaded fragment 2.”

Stage C would let a participant select one of these existing results and view
the original matching passages from each contributing fragment. It would not
change how Stage B detects or orders connections.

## 2. Proposed interaction

1. The participant opens the initially collapsed **Language connections**
   section.
2. Each connection is presented as a labeled, keyboard-operable control. The
   label distinguishes a shared content word from an exact repeated phrase.
3. Selecting a connection opens a context view in place. The selected word or
   phrase is identified separately from the original text.
4. The view groups the original matching passage or passages by contributing
   loaded-fragment reference. Passages may be displayed alongside one another
   on wide screens and in a vertical sequence on narrow screens.
5. A **Back to connections** control returns to the connection list.

Selection and context are temporary page state. Participants may leave the
section, return to the list, or leave or refresh the page; Stage C does not
retain an exploration history.

Direct navigation from a context passage to the corresponding public-wall entry
is not part of the first implementation. It may be considered as optional
future work.

## 3. Context and matching method

Context extraction uses the same loaded fragment snapshot and lexical matching
rules as Stage B. No analysis-specific network request is made.

- A shared word is matched as a normalized token.
- A phrase is matched as the same consecutive, normalized 2–3-token sequence
  used by Stage B.
- Matching is case-insensitive. Tokenization uses Unicode letters and numbers
  and allows apostrophes and hyphens, as described in Building Block 004.
- Phrase matching remains within the sentence segments estimated by splitting
  on `.`, `!`, and `?`; it does not cross those boundaries.
- Context consists of the original sentence passage or passages containing the
  selected match, grouped by the contributing fragment reference.
- The detected connection, the surrounding context, and the matching method
  are labeled separately.

Normalization is for matching only. It must never replace, trim, collapse,
case-change, or otherwise alter the participant's source passage shown in the
context view. The displayed passage must preserve the exact source text,
including its original punctuation and whitespace. Submitted text must be
rendered as text, not interpreted as markup.

Sentence segmentation is a simple punctuation-based rule, not grammatical
parsing. Abbreviations, decimals, ellipses, or unusual punctuation can affect
where a passage begins or ends. Matching identifies lexical overlap only; it
does not compare synonyms, infer semantic similarity, or determine the function
of a word in its context.

## 4. References and data handling

- Stage C uses up to 50 public fragments in the current loaded snapshot.
- Any reference used to retrieve a fragment from that in-memory snapshot is a
  temporary array position, not a participant identity or a permanent
  identifier.
- Stage C does not persist selected connections, context passages, participant
  profiles, or browsing history.
- Leaving or refreshing the page clears the in-memory snapshot and selection.
- If the public-fragment snapshot is refreshed, connections and context
  references must be refreshed together so they cannot point to stale entries.

The page already displays public fragments. Stage C must not imply that public
fragments are private or that local context display changes their sharing
status.

## 5. Transparency and participant agency

The interface should distinguish:

- **Detected connection:** the word or phrase Stage B matched.
- **Original participant text:** the source passage, displayed exactly as
  submitted.
- **Context shown:** the original passage or passages containing the match.
- **Matching method:** the local, exact token rules and sentence-boundary rule.

The interface must not automatically interpret, summarize, rank, classify, or
score the passages. It must not present a match as proof of shared meaning,
identity, authorship, influence, intention, agreement, or importance.

A connection is optional to explore. Participants can return to the list without
making a judgment about the passages.

## 6. Safety, accessibility, and preservation

- Render submitted text as text nodes; never treat it as HTML.
- Preserve the exact source string for display. Do not display a normalized or
  whitespace-collapsed copy in place of the source passage.
- Use native buttons and links, meaningful labels, visible keyboard focus, and
  a logical reading order.
- Ensure that side-by-side comparison becomes a readable single-column layout
  on narrow screens.
- Do not rely on color alone to distinguish the connection, original text, or
  context.
- Preserve Stage A reflection and language observations.
- Preserve Stage B connection results, disclosure, bounds, and unavailable or
  loading states.
- Add no external AI API, paid service, analysis request, database table,
  Supabase policy, or persistent browser storage.

## 7. Limitations

- A lexical match may be coincidental or common.
- The same word can be used with unrelated meanings in different passages.
- Exact normalized token matching does not recognize synonyms, translation, or
  semantic similarity.
- The loaded-fragment limit excludes older public fragments.
- Positional references can change when a new snapshot is loaded.
- Simple punctuation-based sentence segmentation can produce imperfect
  context boundaries.
- Displaying context does not establish why a contributor used a word or what
  the contributor intended.

## 8. Verification criteria

A Stage C implementation should verify that:

- Selecting a shared word displays matching sentence context from every
  contributing fragment in the current snapshot.
- Selecting an exact phrase displays context using the same token and sentence
  boundaries as Stage B.
- Multiple matching passages remain in source order and are not silently
  reduced to a selected “representative” passage.
- The original source passage, including punctuation and whitespace, is
  displayed unchanged; normalization is used only to find matches.
- Submitted text is rendered safely and is not interpreted as markup.
- Positional references retrieve passages only within the current loaded
  snapshot and are refreshed together with the results.
- Participants can move from a connection to its passages and return to the
  connection list.
- The comparison remains accessible and usable on narrow screens.
- Stage A and Stage B behavior remains intact, with no added analysis request
  or persistent storage.
