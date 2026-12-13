// Tests for the ai_text_manipulation extension.
// Run by scripts/test-extensions.js in the antinote-extensions repo, which
// loads the base classes, ai_providers and this extension before this file.

var fs = require('fs');
var path = require('path');

function describe(name, fn) {
  console.log("\n" + name);
  fn();
}

function it(name, fn) {
  try {
    fn();
    console.log("  ✓ " + name);
  } catch (e) {
    console.log("  ✗ " + name);
    console.log("    Error: " + e.message);
  }
}

function expect(actual) {
  return {
    toBe: function (expected) {
      if (actual !== expected) {
        throw new Error("Expected " + JSON.stringify(expected) + " but got " + JSON.stringify(actual));
      }
    },
    toContain: function (expected) {
      if (String(actual).indexOf(expected) === -1) {
        throw new Error("Expected " + JSON.stringify(actual) + " to contain " + JSON.stringify(expected));
      }
    },
    notToContain: function (expected) {
      if (String(actual).indexOf(expected) !== -1) {
        throw new Error("Expected " + JSON.stringify(actual) + " not to contain " + JSON.stringify(expected));
      }
    },
    toBeDefined: function () {
      if (actual === undefined || actual === null) {
        throw new Error("Expected value to be defined");
      }
    }
  };
}

var metadata = JSON.parse(fs.readFileSync(path.join(__dirname, 'extension.json'), 'utf8'));

// Swap in fakes for the runtime functions; restore after each scenario.
var realCallAIProvider = callAIProvider;
var realGetPreference = getExtensionPreference;
var lastCall = null;
var fakeReply = "Transformed text";

function useFakeAI() {
  lastCall = null;
  callAIProvider = function (prompt, options) {
    lastCall = {prompt: prompt, options: options};
    return new ReturnObject({status: "success", message: "AI response generated", payload: fakeReply});
  };
}

function usePreferences(prefs) {
  getExtensionPreference = function (ext, key) {
    return ext === "ai_text_manipulation" && prefs[key] !== undefined ? prefs[key] : null;
  };
}

function restore() {
  callAIProvider = realCallAIProvider;
  getExtensionPreference = realGetPreference;
  fakeReply = "Transformed text";
}

function run(params, text) {
  return ai_transform.execute({parameters: params, fullText: text, userSettings: {}, preferences: {}});
}

describe("ai_text_manipulation - metadata", function () {
  it("has the expected name, scope and dependency", function () {
    expect(metadata.name).toBe("ai_text_manipulation");
    expect(metadata.dataScope).toBe("full");
    expect(metadata.dependencies.length).toBe(1);
    expect(metadata.dependencies[0]).toBe("ai_providers");
  });

  it("declares no endpoints or API keys of its own", function () {
    expect(metadata.endpoints.length).toBe(0);
    expect(metadata.requiredAPIKeys.length).toBe(0);
  });

  it("declares one replaceAll command named ai_transform", function () {
    expect(metadata.commands.length).toBe(1);
    expect(metadata.commands[0].name).toBe("ai_transform");
    expect(metadata.commands[0].type).toBe("replaceAll");
  });
});

describe("ai_text_manipulation - execution", function () {
  it("is registered", function () {
    expect(ai_transform).toBeDefined();
  });

  it("rejects an empty note", function () {
    useFakeAI(); usePreferences({});
    var result = run(["shorten"], "   \n ");
    restore();
    expect(result.status).toBe("error");
    expect(result.message).toContain("No text to transform");
  });

  it("works end to end through the real ai_providers service", function () {
    var result = run(["make it formal"], "hey there");
    expect(result.status).toBe("success");
  });

  it("sends the instruction and the note in the user message", function () {
    useFakeAI(); usePreferences({});
    run(["make it formal"], "hey there");
    var call = lastCall;
    restore();
    expect(call.prompt).toContain("INSTRUCTION: make it formal");
    expect(call.prompt).toContain("TEXT TO TRANSFORM:\nhey there");
  });

  it("joins an unquoted instruction that was split at commas", function () {
    useFakeAI(); usePreferences({});
    run(["sort the lines", "remove duplicates"], "b\na\nb");
    var call = lastCall;
    restore();
    expect(call.prompt).toContain("INSTRUCTION: sort the lines, remove duplicates");
  });

  it("uses the default instruction when none is given", function () {
    useFakeAI(); usePreferences({});
    run([], "teh text");
    var call = lastCall;
    restore();
    expect(call.prompt).toContain("INSTRUCTION: Fix spelling and grammar");
  });

  it("uses the default instruction from preferences", function () {
    useFakeAI(); usePreferences({default_instruction: "Translate to German"});
    run([""], "hello");
    var call = lastCall;
    restore();
    expect(call.prompt).toContain("INSTRUCTION: Translate to German");
  });

  it("uses the default system prompt when the preference is empty", function () {
    useFakeAI(); usePreferences({system_prompt: "  "});
    run(["x"], "text");
    var call = lastCall;
    restore();
    expect(call.options.systemPrompt).toContain("precise text transformation engine");
  });

  it("uses a custom system prompt from preferences", function () {
    useFakeAI(); usePreferences({system_prompt: "You are a pirate editor."});
    run(["x"], "text");
    var call = lastCall;
    restore();
    expect(call.options.systemPrompt).toContain("You are a pirate editor.");
    expect(call.options.systemPrompt).notToContain("transformation engine");
  });

  it("appends additional instructions to the system prompt", function () {
    useFakeAI(); usePreferences({additional_instructions: "Use British English."});
    run(["x"], "text");
    var call = lastCall;
    restore();
    expect(call.options.systemPrompt).toContain("transformation engine");
    expect(call.options.systemPrompt).toContain("ADDITIONAL INSTRUCTIONS:\nUse British English.");
  });

  it("scales the length hint with the note", function () {
    useFakeAI(); usePreferences({});
    var longText = new Array(1001).join("word ");
    run(["x"], longText);
    var call = lastCall;
    restore();
    expect(call.options.maxTokens).toBe(2100);
  });

  it("respects a length hint override", function () {
    useFakeAI(); usePreferences({length_hint: "5000"});
    run(["x"], "short");
    var call = lastCall;
    restore();
    expect(call.options.maxTokens).toBe(5000);
  });

  it("strips <think> blocks and a wrapping code fence", function () {
    useFakeAI(); usePreferences({});
    fakeReply = "<think>reasoning</think>\n```text\nClean result\n```";
    var result = run(["x"], "input");
    restore();
    expect(result.status).toBe("success");
    expect(result.payload).toBe("Clean result");
  });

  it("keeps the note's trailing newline", function () {
    useFakeAI(); usePreferences({});
    fakeReply = "Result";
    var result = run(["x"], "input\n");
    restore();
    expect(result.payload).toBe("Result\n");
  });

  it("refuses to replace the note with an empty result", function () {
    useFakeAI(); usePreferences({});
    fakeReply = "<think>only thoughts</think>";
    var result = run(["x"], "input");
    restore();
    expect(result.status).toBe("error");
    expect(result.message).toContain("left unchanged");
  });

  it("passes provider errors through unchanged", function () {
    usePreferences({});
    callAIProvider = function () {
      return new ReturnObject({status: "error", message: "API error: invalid key"});
    };
    var result = run(["x"], "input");
    restore();
    expect(result.status).toBe("error");
    expect(result.message).toBe("API error: invalid key");
  });
});
