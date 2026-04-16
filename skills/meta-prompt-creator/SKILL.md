---
name: meta-prompt-creator
description: Generate meta-prompts — prompts that instruct an AI to produce other prompts. Use when building prompt generation pipelines, adaptive prompt factories, prompt template systems, or when you need an AI to autonomously craft prompts for various tasks or contexts.
---

<objective>
Create meta-prompts: prompts whose output is itself a prompt. Unlike prompt-creator (which helps craft a prompt for a specific task), meta-prompt-creator builds the generator layer — a prompt that produces tailored prompts on demand.

Use when:
- Building a system where an AI must generate prompts dynamically
- Creating a prompt factory for multiple variations of a task
- Designing reusable prompt templates that adapt to user input
- Building pipelines: input → meta-prompt → generated prompt → final output
</objective>

<concepts>
**Prompt** — instruction sent to an LLM to produce output.

**Meta-prompt** — a prompt sent to an LLM whose output is itself a prompt. The AI becomes the prompt engineer.

**Prompt factory** — a meta-prompt that generates many task-specific prompts from a single template + variable inputs.

**Prompt pipeline**:
```
User input → [Meta-prompt] → Generated prompt → [LLM] → Final output
```
</concepts>

<workflow>
## Phase 1 — Discovery (always run first)

Before writing anything, conduct a structured conversation to gather context. Ask these questions progressively — don't dump them all at once. Start with the most important, follow up as needed.

**Core questions:**
- What is the end-to-end pipeline? (user input → ... → final output)
- What model receives the generated prompt? (Claude, GPT, DALL-E, Stable Diffusion, Flux, etc.)
- What does a user provide as input, and what do they expect as output?
- What varies between users / between calls? (these become `{{variables}}`)
- Are there technical constraints? (token limits, output format, API requirements)
- Do you have an example of an ideal generated prompt?

**After gathering answers, produce a Discovery Summary:**

```
## Context understood

**Pipeline:** [describe the full flow]
**Meta-prompt target:** [what kind of prompt will be generated]
**Variables identified:** {{var1}}, {{var2}}, {{var3}}...
**Technical constraints:** [token limits, format, model quirks]
**Pattern selected:** [Pattern 1 / 2 / 3 / 4 / advanced]

Ready to generate the meta-prompt. Shall I proceed?
```

Only proceed to Phase 2 after explicit user confirmation.

---

## Phase 2 — Build

1. **Design the structure** — Choose the meta-prompt pattern (see Patterns below)
2. **Write the meta-prompt** — Instruct the AI on how to construct the output prompt
3. **Add quality constraints** — Include criteria the generated prompt must meet

---

## Phase 3 — Validate & Iterate

4. **Test the output** — Simulate running the meta-prompt with example variable values; show the generated prompt it would produce
5. **Confirm with user** — Does the generated prompt match expectations?
6. **Iterate** — Refine based on feedback until the output is production-ready
</workflow>

<patterns>

## Pattern 1: Prompt Factory (most common)
Generates task-specific prompts from variable inputs.

```xml
<context>
You are an expert prompt engineer specializing in [DOMAIN].
</context>

<task>
Generate a complete, production-ready prompt for the following task:
Task description: {{task_description}}
Target model: {{model}}
Output format: {{output_format}}
Constraints: {{constraints}}
</task>

<output_requirements>
The generated prompt must:
- Open with clear role/context for the model
- State the exact task in imperative form
- Specify output format with an example
- Include relevant constraints
- Be self-contained (no references to this meta-prompt)
- Use XML tags if target model is Claude

Output only the generated prompt. No preamble, no explanation.
</output_requirements>
```

## Pattern 2: Adaptive System Prompt Generator
Generates system prompts for AI agents/assistants based on a role description.

```xml
<task>
Create a system prompt for an AI assistant with this role:
Role: {{role_description}}
Audience: {{target_audience}}
Tone: {{tone}} (professional/casual/technical)
Key behaviors: {{behaviors}}
Forbidden behaviors: {{restrictions}}
</task>

<output_format>
Generate a system prompt with these sections:
1. Role and identity
2. Core capabilities
3. Behavioral guidelines
4. Output style requirements
5. Explicit restrictions

Output only the system prompt text, ready to paste into the system field.
</output_format>
```

## Pattern 3: Few-Shot Example Generator
Generates a prompt enriched with few-shot examples based on a task description.

```xml
<task>
Build a few-shot prompt for this task: {{task_description}}

Generate:
1. A clear task instruction
2. {{n}} diverse input/output example pairs covering:
   - A standard case
   - An edge case
   - A complex/ambiguous case
3. A final instruction reminding the model to follow the pattern
</task>

<example_format>
<example number="N">
<input>{{realistic_input}}</input>
<output>{{ideal_output}}</output>
</example>
</example_format>
```

## Pattern 4: Prompt Optimizer
Takes an existing prompt and generates an improved version.

```xml
<context>
You are an expert prompt engineer. Rewrite the following prompt to make it more effective.
</context>

<original_prompt>
{{prompt_to_improve}}
</original_prompt>

<optimization_goals>
- Issues to fix: {{observed_problems}}
- Target model: {{model}}
- Success metric: {{what_good_output_looks_like}}
</optimization_goals>

<instructions>
Analyze the original prompt, identify weaknesses, then output an improved version that:
1. Is more specific and unambiguous
2. Has clearer output format requirements
3. Handles edge cases explicitly
4. Uses appropriate structure for {{model}}

Output only the improved prompt. Add a brief <!-- reason: --> comment for each major change.
</instructions>
```

See: [references/advanced-patterns.md](references/advanced-patterns.md) for chain-of-thought meta-prompts, multi-stage pipelines, and self-refining prompts.
</patterns>

<quality_checklist>
A meta-prompt is effective when the generated prompt:
- [ ] Is self-contained (works without the meta-prompt context)
- [ ] Has a clear objective in the first 2 lines
- [ ] Specifies output format explicitly
- [ ] Handles edge cases the user might not have anticipated
- [ ] Uses model-appropriate structure (XML for Claude, markdown for GPT)
- [ ] Can be used directly without editing
</quality_checklist>

<anti_patterns>
**Over-engineering**: Meta-prompts that generate 500-word prompts for simple tasks. Keep generated prompts proportional to task complexity.

**Meta-prompt leakage**: Generated prompts that reference "as instructed above" — they must be fully self-contained.

**Missing variable slots**: Forgetting to define `{{placeholders}}` for all varying inputs, producing rigid non-reusable prompts.

**No output constraints**: Not telling the meta-prompt to output ONLY the generated prompt leads to explanations polluting the output.
</anti_patterns>
