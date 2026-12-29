/* Weekend planner: put the traveller's details in front of the planning skill. */
function buildPrompt(skill, fields) {
  const lines = fields.map(([name, value]) => `- ${name}: ${value.trim() || 'pending'}`);
  return `My confirmed travel information (treat "pending" as not booked yet):\n\n${lines.join('\n')}\n\n${skill}`;
}

function initWeekendPlanner(doc = document) {
  const form = doc.getElementById('weekendForm');
  const output = doc.getElementById('weekendPrompt');
  if (!form || !output) return;
  const skill = output.defaultValue;
  const update = () => {
    const fields = Array.from(form.querySelectorAll('input')).map((input) => (
      [input.name, input.type === 'datetime-local' ? input.value.replace('T', ' ') : input.value]));
    output.value = buildPrompt(skill, fields);
  };
  form.addEventListener('input', update);
  form.addEventListener('submit', (event) => event.preventDefault());
  update();

  const status = doc.getElementById('copyStatus');
  doc.getElementById('copyPrompt').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(output.value);
      status.textContent = 'Copied.';
    } catch {
      output.focus();
      output.select();
      status.textContent = 'Press Ctrl+C or ⌘C to copy the selected text.';
    }
  });
}

initWeekendPlanner();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { buildPrompt, initWeekendPlanner };
}
