const input = document.getElementById('apiKey');
const saveBtn = document.getElementById('saveBtn');
const status = document.getElementById('status');

// Load existing key when popup opens
chrome.storage.local.get('geminiApiKey', (result) => {
  if (result.geminiApiKey) {
    input.placeholder = "Api key already saved (enter to replace)"
  }
});

saveBtn.addEventListener('click', () => {
  const key = input.value.trim();

  if (!key) {
    status.textContent = 'Please enter a key.';
    status.style.color = 'red';
    return;
  }

  chrome.storage.local.set({ geminiApiKey: key }, () => {
    status.textContent = 'Saved!';
    status.style.color = 'green';
    alert("Api key saved!");
    input.value = '';
    // clear the "Saved!" message after a moment
    setTimeout(() => {
      //status.textContent = '';
      window.close();
    }, 800);
  });
});