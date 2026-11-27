// ===============================
// checklists: Checked Item Commands
// ===============================

(function() {
  const globalScope = (typeof global !== 'undefined') ? global :
                      (typeof window !== 'undefined') ? window : this;
  const ctx = globalScope.__EXTENSION_SHARED__["checklists"];
  const extensionRoot = ctx.root;

  /**
   * Whether a line is a checked item. Antinote writes checkboxes as
   * markdown markers ("- [x] text") in list notes and in ad hoc checklists
   * alike; a list note may also mark an item done with a CHECK trigger at
   * the end of the line ("text /x"). The trailing trigger only counts in a
   * list note, so prose that happens to end in "/x" is left alone.
   * @param {string} line - The line to check
   * @param {string[]} checkedTriggers - The CHECK keyword's triggers
   * @param {boolean} isListNote - Whether the note's first line has the list keyword
   * @returns {boolean}
   */
  function isLineChecked(line, checkedTriggers, isListNote) {
    if (/^[ \t]*- \[[xX]\]/.test(line)) {
      return true;
    }
    if (!isListNote) {
      return false;
    }
    const trimmedLine = line.trim().toLowerCase();
    for (let i = 0; i < checkedTriggers.length; i++) {
      if (trimmedLine.endsWith(checkedTriggers[i].toLowerCase())) {
        return true;
      }
    }
    return false;
  }

  function isListNote(payload) {
    return !!(payload.activeKeywords && payload.activeKeywords.indexOf("list") !== -1);
  }

  // --- Command: checked_to_bottom ---
  const checked_to_bottom = new Command({
    name: "checked_to_bottom",
    parameters: [],
    type: "replaceAll",
    dataScope: "full",
    helpText: "Move all checked items to the bottom of the note while keeping their order",
    tutorials: [
      new TutorialCommand({command: "checked_to_bottom", description: "Move checked items to the bottom"})
    ],
    extension: extensionRoot
  });

  checked_to_bottom.execute = function(payload) {
    // Works in any note: list notes and ad hoc checklists both carry
    // "- [x]" markers.
    const checkedTriggers = payload.checkedCheckboxTriggers || ["/x"];
    const listNote = isListNote(payload);

    // Split text into lines
    const lines = payload.fullText.split('\n');
    const uncheckedLines = [];
    const checkedLines = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (isLineChecked(line, checkedTriggers, listNote)) {
        checkedLines.push(line);
      } else {
        uncheckedLines.push(line);
      }
    }

    // If no checked items found, return original
    if (checkedLines.length === 0) {
      return new ReturnObject({
        status: "success",
        message: "No checked items found",
        payload: payload.fullText
      });
    }

    // Combine: unchecked items first, blank line, then checked items
    const result = uncheckedLines.join('\n') + '\n\n' + checkedLines.join('\n');

    return new ReturnObject({
      status: "success",
      message: "Moved " + checkedLines.length + " checked item(s) to bottom",
      payload: result
    });
  };

  // --- Command: remove_checked ---
  const remove_checked = new Command({
    name: "remove_checked",
    parameters: [],
    type: "replaceAll",
    dataScope: "full",
    helpText: "Remove all checked items from the note",
    tutorials: [
      new TutorialCommand({command: "remove_checked", description: "Remove all checked items"})
    ],
    extension: extensionRoot
  });

  remove_checked.execute = function(payload) {
    // Works in any note: list notes and ad hoc checklists both carry
    // "- [x]" markers.
    const checkedTriggers = payload.checkedCheckboxTriggers || ["/x"];
    const listNote = isListNote(payload);

    // Split text into lines
    const lines = payload.fullText.split('\n');
    const resultLines = [];
    let removedCount = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (isLineChecked(line, checkedTriggers, listNote)) {
        removedCount++;
      } else {
        resultLines.push(line);
      }
    }

    // If nothing was removed, return original text
    if (removedCount === 0) {
      return new ReturnObject({
        status: "success",
        message: "No checked items found",
        payload: payload.fullText
      });
    }

    const result = resultLines.join('\n');

    return new ReturnObject({
      status: "success",
      message: "Removed " + removedCount + " checked item(s)",
      payload: result
    });
  };
})();
