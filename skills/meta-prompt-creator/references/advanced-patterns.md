# Advanced Meta-Prompt Patterns

## Chain-of-Thought Meta-Prompt
Forces the generated prompt to include explicit reasoning steps.

```xml
<context>
You are an expert prompt engineer. Generate a chain-of-thought prompt for complex reasoning tasks.
</context>

<task>
Create a prompt for: {{task_description}}

The generated prompt must instruct the model to:
1. Think through the problem step by step before answering
2. Show its reasoning in a <thinking> block
3. Only output the final answer after completing the reasoning
</task>

<output_requirements>
Structure of the generated prompt:
- Role/context setup
- Instruction to reason before answering
- Format: <thinking>...</thinking> then final answer
- Example of the reasoning pattern with a simple case

Output only the prompt.
</output_requirements>
```

## Multi-Stage Pipeline Meta-Prompt
Generates a prompt for stage N of a pipeline, given context from previous stages.

```xml
<context>
You are designing stage {{stage_number}} of a {{total_stages}}-stage prompt pipeline.

Previous stages produced:
{{previous_stage_outputs}}
</context>

<task>
Generate a prompt for stage {{stage_number}} that:
- Accepts the output format of stage {{stage_number - 1}}
- Produces output suitable for stage {{stage_number + 1}}
- Focuses only on: {{stage_objective}}
</task>

<pipeline_contract>
Input format (from previous stage): {{input_format}}
Output format (for next stage): {{output_format}}
</pipeline_contract>

Output only the stage prompt. Include input/output format comments.
```

## Self-Refining Prompt Generator
Generates a prompt and then critiques and improves it in one pass.

```xml
<task>
Generate a prompt for: {{task_description}}

Follow this two-pass process:
Pass 1: Write an initial draft of the prompt
Pass 2: Critique the draft against these criteria:
  - Is the task unambiguous?
  - Is the output format explicit?
  - Are edge cases handled?
  - Would a model with no context understand it?

Then output only the refined final version incorporating all fixes.

Format:
<draft>[initial draft]</draft>
<critique>[list of issues found]</critique>
<final_prompt>[improved version]</final_prompt>
</task>
```

## Persona-Adaptive Meta-Prompt
Generates prompts tailored to different user personas or skill levels.

```xml
<context>
You generate prompts adapted to different user expertise levels.
</context>

<task>
Create prompts for the same task adapted to {{n}} different personas:

Task: {{task_description}}
Personas: {{persona_list}} (e.g., beginner/expert, technical/non-technical)

For each persona, adjust:
- Vocabulary and jargon level
- Amount of explanation vs. assumption
- Example complexity
- Output format verbosity
</task>

<output_format>
For each persona:
## Prompt for [persona_name]
[full prompt text]
---
</output_format>
```

## Evaluation Meta-Prompt
Generates a prompt specifically designed to evaluate/score other prompts or outputs.

```xml
<task>
Generate an evaluation prompt that scores outputs for: {{task_description}}

The evaluation prompt must:
1. Define clear scoring criteria (1-5 scale per dimension)
2. List dimensions to evaluate: {{evaluation_dimensions}}
3. Require structured JSON output: {"dimension": score, "reason": "..."}
4. Include a worked example of scoring
5. End with an overall score and recommendation
</task>

Output only the evaluation prompt.
```
