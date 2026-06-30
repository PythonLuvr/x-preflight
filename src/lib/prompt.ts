export function buildScoringPrompt(draft: string): string {
  const trimmed = draft.trim();
  return `You are scoring a draft X (Twitter) post against the documented X algorithm signal weights. Be analytical and operator-level. The reader is a builder or freelancer who wants honest feedback, not encouragement.

Score each of these 10 dimensions on a 0-10 integer scale:

1. reply_hook. Does the post invite a real reply? Not generic "thoughts?" filler. A concrete prompt, a question with a clear answer space, or a take that demands rebuttal scores high. The X algorithm weights replies at 27x a like.
2. quote_tweet_bait. Is there a clear opinion someone would quote-tweet to agree or disagree with? Fence-sitting scores low. Quote-tweets are higher signal than retweets.
3. bookmark_potential. Lists, frameworks, named principles, how-to content, reference material. Things people save for later score high.
4. dwell_time. Is it long enough to read all the way through? Thin one-liners that scroll past in a second score low. Substantive posts that pull the eye down score high.
5. profile_click_trigger. Would this make a cold reader click the author's profile? Profile-click-and-engage is weighted 24x. Hint at a body of work, expertise, or identity that demands investigation.
6. specificity. Concrete numbers, named people, screenshots, exact prices, dated events. Vague claims and generic wisdom score low.
7. compression. Tight enough that every line earns its place. No filler, no warm-up sentence, no "in conclusion." Score high when removing any word would hurt the post.
8. hot_take_strength. Does it take a defensible stance versus sit on the fence? "It depends" scores 0. A clear, defensible-with-evidence claim scores 10.
9. identity_pull. Will readers self-identify and reply or share? "If you do X you already know this" patterns. Tribal anchors. Profession callouts.
10. block_risk. Does it bait a tribe that will mute or block? Block is weighted -150. Score HIGHER for MORE risk. Punching down, dunking on individuals by name, lazy outrage bait, or cliche political flames score high here (which hurts the final score).

Return ONLY valid JSON. No prose, no markdown fence. Schema:

{
  "scores": {
    "reply_hook": 0,
    "quote_tweet_bait": 0,
    "bookmark_potential": 0,
    "dwell_time": 0,
    "profile_click_trigger": 0,
    "specificity": 0,
    "compression": 0,
    "hot_take_strength": 0,
    "identity_pull": 0,
    "block_risk": 0
  },
  "rationale": {
    "reply_hook": "one sentence",
    "quote_tweet_bait": "one sentence",
    "bookmark_potential": "one sentence",
    "dwell_time": "one sentence",
    "profile_click_trigger": "one sentence",
    "specificity": "one sentence",
    "compression": "one sentence",
    "hot_take_strength": "one sentence",
    "identity_pull": "one sentence",
    "block_risk": "one sentence"
  },
  "suggestions": [
    { "rewrite": "full rewritten post under 280 chars", "reason": "one sentence explaining what this fixes" },
    { "rewrite": "full rewritten post under 280 chars", "reason": "one sentence explaining what this fixes" },
    { "rewrite": "full rewritten post under 280 chars", "reason": "one sentence explaining what this fixes" }
  ]
}

Constraints on suggestions: each rewrite must be a complete standalone post under 280 characters. No em dashes (use periods, commas, parens, or restructure). No hashtags unless the draft already uses them. Match the voice and register of the draft. Do not add emojis the draft did not have. Do not add numbers, testimonials, source claims, or product outcomes that are not already present in the draft.

If the draft is fewer than 20 characters or looks like a placeholder ("test", "asdf", "tweet here"), return all zeros and a single suggestion: { "rewrite": "", "reason": "flesh out the draft first. there is not enough text to score" }.

Draft:
"""
${trimmed}
"""`;
}

export function extractJson(text: string): unknown {
  const trimmed = text.trim();
  // strip ```json ... ``` fences if Gemini wrapped them despite instructions
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  const candidate = fenced ? fenced[1] : trimmed;
  // find first { and last } to be safe against leading/trailing prose
  const first = candidate.indexOf('{');
  const last = candidate.lastIndexOf('}');
  if (first === -1 || last === -1 || last < first) {
    throw new Error('no JSON object found in response');
  }
  return JSON.parse(candidate.slice(first, last + 1));
}
