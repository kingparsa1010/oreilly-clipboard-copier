// popup.js - Handles Clipboard Copier popup logic, messaging, image conversion waits, and copy actions.

document.addEventListener("DOMContentLoaded", () => {
  const stateActive = document.getElementById("state-active");
  const stateInactive = document.getElementById("state-inactive");
  const chapterTitleEl = document.getElementById("chapter-title");
  const btnCopy = document.getElementById("btn-copy");
  const statusMessage = document.getElementById("status-message");

  // Query active tab and verify if we are on O'Reilly
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const activeTab = tabs[0];
    if (activeTab && activeTab.url && activeTab.url.includes("learning.oreilly.com/library/view/")) {
      stateInactive.classList.add("hidden");
      stateActive.classList.remove("hidden");

      // Probe chapter info
      chrome.tabs.sendMessage(activeTab.id, { action: "get_chapter_info" }, (response) => {
        if (chrome.runtime.lastError) {
          chapterTitleEl.innerText = "Error. Please refresh the book page.";
          btnCopy.disabled = true;
          return;
        }
        if (response && response.success) {
          chapterTitleEl.innerText = response.title;
        } else {
          chapterTitleEl.innerText = "Active book chapter found.";
        }
      });
    } else {
      stateActive.classList.add("hidden");
      stateInactive.classList.remove("hidden");
    }
  });

  const progressContainer = document.getElementById("progress-container");
  const progressStatus = document.getElementById("progress-status");
  const progressText = document.getElementById("progress-text");
  const progressBarFill = document.getElementById("progress-bar-fill");

  // Listen for progress messages from content script
  chrome.runtime.onMessage.addListener((message) => {
    if (message.action === "progress_update") {
      progressStatus.innerText = message.status;
      progressText.innerText = `${message.current}%`;
      progressBarFill.style.width = `${message.current}%`;
    }
  });

  // Action Button
  btnCopy.addEventListener("click", () => {
    // 1. Update UI state: disable button, hide status message, reset & show progress bar
    btnCopy.disabled = true;
    showStatus("", "status-msg-hidden");
    
    progressStatus.innerText = "Initializing...";
    progressText.innerText = "0%";
    progressBarFill.style.width = "0%";
    progressContainer.className = "progress-container-visible";

    // 2. Query active tab
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const activeTab = tabs[0];
      if (!activeTab) {
        progressContainer.className = "progress-container-hidden";
        showStatus("Error: No active tab found.", "status-msg-visible status-msg-error");
        btnCopy.disabled = false;
        return;
      }

      // 3. Send message to content script to extract
      chrome.tabs.sendMessage(activeTab.id, { action: "extract_chapter" }, async (response) => {
        // Hide progress bar once done
        progressContainer.className = "progress-container-hidden";
        
        if (chrome.runtime.lastError) {
          showStatus("Failed to communicate with page: " + chrome.runtime.lastError.message, "status-msg-visible status-msg-error");
          btnCopy.disabled = false;
          return;
        }

        if (response && response.success) {
          try {
            const data = response.data;
            
            // 4. Create blobs for Rich Text HTML and Plain Text copy
            const htmlBlob = new Blob([data.html], { type: "text/html" });
            const textBlob = new Blob([data.text], { type: "text/plain" });
            
            const clipboardItem = new ClipboardItem({
              "text/html": htmlBlob,
              "text/plain": textBlob
            });
            
            // 5. Write to clipboard
            await navigator.clipboard.write([clipboardItem]);
            
            showStatus("Copied! Paste into Word/Google Docs/Notion.", "status-msg-visible status-msg-success");
            
            // Reset button state after a delay
            setTimeout(() => {
              showStatus("", "status-msg-hidden");
              btnCopy.disabled = false;
            }, 4000);

          } catch (err) {
            console.error("Clipboard copy failed:", err);
            showStatus("Clipboard error: " + err.message, "status-msg-visible status-msg-error");
            btnCopy.disabled = false;
          }
        } else {
          showStatus("Extraction failed: " + (response ? response.error : "Unknown error"), "status-msg-visible status-msg-error");
          btnCopy.disabled = false;
        }
      });
    });
  });

  // Status helper
  function showStatus(text, className) {
    statusMessage.innerText = text;
    statusMessage.className = className;
  }
});
