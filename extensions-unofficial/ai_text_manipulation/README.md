# AI Text Manipulation

Apply any instruction to the whole note with AI and replace the note with the result: rewrite, translate, reformat, summarize, sort or clean up. You describe the change, and the AI returns only the changed text.

## Command

### ai_transform(instruction)

| Example | Result |
| --- | --- |
| `::ai_transform()` | Runs the default instruction (fix spelling and grammar) |
| `::ai_transform(make it more formal)` | Rewrites the note in a formal tone |
| `::ai_transform(translate to German)` | Translates the note |
| `::ai_transform(turn this into a bullet list)` | Reformats the note |
| `::ai_transform("sort the lines, remove duplicates")` | Quotes are optional: commas are joined back together |

The command replaces the whole note. Press ⌘Z to undo.

## Preferences

| Preference | Default | Purpose |
| --- | --- | --- |
| System Prompt | A strict "text transformation engine" prompt | The base rules sent with every call. Clear it to restore the default. |
| Additional System Instructions | empty | Added after the system prompt on every call, e.g. `Use British English.` |
| Default Instruction | `Fix spelling and grammar. Change nothing else.` | Used when no instruction is given. |
| Response Length Hint (tokens) | empty (sized from the note) | ai_providers otherwise asks for answers under about 150 words. This hint lets long notes come back in full. |

Tip: give frequent instructions their own alias in the command's detail view in Settings → Extensions.

## Setup

1. Make sure **ai_providers** is installed and enabled (Settings → Extensions).
2. In the ai_providers settings, choose your provider (OpenAI, Anthropic, Google, OpenRouter, OpenCode Go, Ollama, custom) and model.
3. Add the API key under Settings → Extensions → API Keys, e.g. Keychain key `apikey_anthropic` or `apikey_openai`.
4. Turn on Settings → Privacy → "Let extensions call their own APIs".

## Requirements

- **Dependencies:** ai_providers
- **Data scope:** full. The whole note is sent to your configured AI provider.
- **API keys / endpoints:** none of its own; all of them come from ai_providers.

## License

MIT
