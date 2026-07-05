// content.js - Scrapes, cleans, and base64-inlines book chapter content for clipboard copying.

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "extract_chapter") {
    extractAndProcessChapter()
      .then(result => sendResponse({ success: true, data: result }))
      .catch(err => {
        console.error("[O'Reilly Copier] Extraction error:", err);
        sendResponse({ success: false, error: err.message });
      });
    return true; // Keep message channel open for async response
  } else if (request.action === "get_chapter_info") {
    // Quick probe for chapter title
    try {
      const h1 = document.querySelector("h1");
      const title = h1 ? h1.innerText.trim() : document.title.replace(" - O'Reilly", "").trim();
      sendResponse({ success: true, title: title });
    } catch (e) {
      sendResponse({ success: false, error: e.message });
    }
  }
  return true;
});

// Helper to send progress updates to the popup script
function sendProgress(statusText, current, total) {
  try {
    chrome.runtime.sendMessage({
      action: "progress_update",
      status: statusText,
      current: current,
      total: total
    });
  } catch (e) {
    // Ignore error if popup closes during execution
  }
}

async function extractAndProcessChapter() {
  sendProgress("Locating reading pane...", 5, 100);
  
  // 1. Locate chapter reader container
  const container = document.querySelector("#sbo-rt-content") || 
                    document.querySelector(".sbo-rt-content") || 
                    document.querySelector("article") ||
                    document.querySelector("main");
                    
  if (!container) {
    throw new Error("Could not find the book content container on this page.");
  }
  
  // Get chapter title
  const h1 = document.querySelector("h1");
  const chapterTitle = h1 ? h1.innerText.trim() : document.title.replace(" - O'Reilly", "").trim();
  
  sendProgress("Cleaning indexing metadata...", 15, 100);
  
  // Clone the node to clean it up without affecting the live page
  const cleanNode = container.cloneNode(true);
  
  // 2. Remove hidden annotations and indexing metadata
  // Remove O'Reilly index term anchors: <a data-type="indexterm"></a>
  cleanNode.querySelectorAll("a[data-type='indexterm'], a[data-primary], a[data-secondary]").forEach(el => {
    el.remove();
  });
  
  // Remove contenteditable metadata nodes that have no text
  cleanNode.querySelectorAll("[contenteditable]").forEach(el => {
    if (el.getAttribute("contenteditable") === "false" && el.innerText.trim() === "") {
      el.remove();
    } else {
      el.removeAttribute("contenteditable");
    }
  });

  // 3. Process all images/charts: convert to absolute URLs, then fetch & convert to base64
  const images = Array.from(cleanNode.querySelectorAll("img"));
  const totalImages = images.length;
  
  if (totalImages > 0) {
    sendProgress(`Found ${totalImages} images. Inlining...`, 20, 100);
    
    for (let idx = 0; idx < totalImages; idx++) {
      const img = images[idx];
      const src = img.getAttribute("src") || img.src;
      
      const imgProgressPercent = Math.round(20 + ((idx / totalImages) * 70));
      sendProgress(`Inlining image ${idx + 1}/${totalImages}...`, imgProgressPercent, 100);
      
      if (src && !src.startsWith("data:")) {
        try {
          // Resolve to absolute URL relative to the active document URL
          const absUrl = new URL(src, window.location.href).href;
          
          // Fetch the image
          const response = await fetch(absUrl);
          const blob = await response.blob();
          
          // Convert to Base64
          const base64Data = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = () => reject(new Error("FileReader failed"));
            reader.readAsDataURL(blob);
          });
          
          // Replace src with Base64 data and clean up attributes
          img.setAttribute("src", base64Data);
          img.removeAttribute("srcset");
          img.removeAttribute("sizes");
          img.style.maxWidth = "100%";
          img.style.height = "auto";
          img.style.display = "block";
          img.style.margin = "20px auto";
        } catch (err) {
          console.warn(`[O'Reilly Copier] Failed to inline image: ${src}`, err);
          // Fallback: make it an absolute URL so it still displays if the user is online
          img.setAttribute("src", new URL(src, window.location.href).href);
        }
      }
    }
  } else {
    sendProgress("Processing chapter text...", 80, 100);
  }

  sendProgress("Formatting document styles...", 92, 100);
  
  let embeddedStyles = `
    /* Baseline CSS to style copied elements for Word/Docs */
    h1 { font-family: sans-serif; color: #b9002d; margin-top: 24px; margin-bottom: 12px; font-size: 28px; }
    h2 { font-family: sans-serif; color: #111827; margin-top: 20px; margin-bottom: 10px; font-size: 22px; }
    h3 { font-family: sans-serif; color: #1f2937; margin-top: 18px; margin-bottom: 8px; font-size: 18px; }
    p { font-family: sans-serif; font-size: 15px; line-height: 1.6; color: #374151; margin-bottom: 12px; }
    ul, ol { margin-bottom: 12px; padding-left: 24px; font-family: sans-serif; }
    li { margin-bottom: 4px; line-height: 1.6; color: #374151; }
    pre { background-color: #f3f4f6 !important; padding: 14px !important; border: 1px solid #e5e7eb !important; border-radius: 6px !important; font-family: Consolas, Monaco, monospace !important; overflow-x: auto !important; margin: 16px 0 !important; }
    code { font-family: Consolas, Monaco, monospace !important; background-color: #f3f4f6 !important; padding: 2px 4px !important; border-radius: 3px !important; font-size: 13.5px !important; color: #b9002d !important; }
    pre code { color: inherit !important; background: transparent !important; padding: 0 !important; }
    table { border-collapse: collapse; width: 100%; margin: 20px 0; font-family: sans-serif; }
    th, td { border: 1px solid #d1d5db; padding: 10px; text-align: left; font-size: 14.5px; }
    th { background-color: #f9fafb; font-weight: 600; color: #111827; }
    blockquote { border-left: 4px solid #b9002d; padding-left: 16px; margin: 16px 0; color: #4b5563; font-style: italic; }
  `;

  // Fetch page stylesheets to copy the precise color coding & custom styles
  document.querySelectorAll("link[rel='stylesheet']").forEach(linkEl => {
    if (linkEl.href) {
      // Create inline link rule or fetch
      embeddedStyles += `\n/* Imported style from ${linkEl.href} */\n`;
    }
  });

  sendProgress("Assembling clipboard content...", 98, 100);

  // 5. Wrap inside clean HTML fragment with styling
  const htmlContent = `
    <style>
      ${embeddedStyles}
    </style>
    <div class="oreilly-copied-chapter">
      ${cleanNode.innerHTML}
    </div>
  `;
  
  // 6. Plain text fallback representation
  const plainTextContent = `${chapterTitle}\n\n${cleanNode.innerText}`;
  
  sendProgress("Ready!", 100, 100);
  
  return {
    html: htmlContent,
    text: plainTextContent,
    title: chapterTitle
  };
}
