fetch("https://text.pollinations.ai/models").then(r => r.json()).then(m => console.log(m.map(x => x.name).join(', ')));
