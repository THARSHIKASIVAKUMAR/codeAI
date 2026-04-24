function parseAiResponse(raw) {
  const blockRegex = /```([a-zA-Z0-9_\-\+]*)\s*\r?\n([\s\S]*?)```/g;
  let matches = [...raw.matchAll(blockRegex)];

  if (matches.length > 0) {
    const outputIndex = raw.indexOf('### Output');
    if (outputIndex !== -1) {
      matches = matches.filter(m => m.index > outputIndex);
    }
    if (matches.length === 0) {
      matches = [...raw.matchAll(blockRegex)];
    }

    const fileBlocks = [];
    let lastIndex = 0;
    let fullExplanation = "";

    matches.forEach((match, index) => {
      const precedingText = raw.substring(lastIndex, match.index).trim();
      fullExplanation += precedingText + "\n\n";
      lastIndex = match.index + match[0].length;
      fileBlocks.push({ code: match[2].trim() });
    });

    fullExplanation += raw.substring(lastIndex).trim();

    fullExplanation = fullExplanation.replace(/<think>([\s\S]*?)<\/think>/ig, (match, content) => {
      return `<details>Thinking...</details>`;
    });

    return { explanation: fullExplanation, files: fileBlocks };
  }
  return { files: [] };
}

const raw = `<think>
I need to write a simple JS loop.
I'll use a for loop.
</think>

Here is a simple loop:

\`\`\`javascript // loop.js
for(let i=0; i<5; i++) {
  console.log(i);
}
\`\`\`
`;

console.log(JSON.stringify(parseAiResponse(raw), null, 2));
