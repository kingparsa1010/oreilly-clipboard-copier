# O'Reilly Clipboard Copier

A lightweight Firefox browser extension that copies book chapter contents (including formatted text, tables, code listings, and inline base64 images) to your system clipboard for easy offline study.

---

## 🚀 Features

* **Complete Offline Formatting**: Inline base64 image encoding ensures all charts, illustrations, and figures are embedded inside the copied HTML so they display when pasted offline.
* **Original Typography**: Bundles default print-friendly typography and O'Reilly CDN stylesheets.
* **Clean DOM copy**: Stems and strips out internal metadata search index tags (like `<a data-type="indexterm">` annotations) and contenteditable attributes.
* **Dual Clipboard Formats**: Copies in both `text/html` (for Microsoft Word, Google Docs, Notion, OneNote, etc.) and `text/plain` (for markdown/text editors).

---

## 🛠️ Installation

This extension can be loaded temporarily in Firefox:

1. Open Firefox and type **`about:debugging`** in the address bar.
2. Click **This Firefox** in the left-hand menu.
3. Click the **Load Temporary Add-on...** button.
4. Select the [manifest.json](manifest.json) file inside this directory.

---

## ⚖️ Disclaimer & Legal Notice

**IMPORTANT: READ CAREFULLY BEFORE USE**

* **Educational & Archival Purpose Only**: This tool is designed strictly for personal study, research, accessibility, and offline archiving. It is meant to assist individuals in studying content they have already legally accessed.
* **No Access Bypass**: This tool does **not** bypass paywalls, subscriptions, DRM, or access controls. It operates entirely within the user's active browser session, utilizing the authenticated credentials and access permissions that the user has already obtained legitimately.
* **Compliance with Terms of Service**: The user of this tool is solely responsible for compliance with the Terms of Service of any websites accessed. The authors of this tool do not condone, encourage, or facilitate any violations of service terms, copyright laws, or intellectual property rights.
* **Fair Use**: Any copying of materials must comply with local "Fair Use" or "Fair Dealing" guidelines. Under no circumstances should the extracted content be redistributed, shared, sold, or hosted publicly.
* **No Warranty & Limitation of Liability**: This software is provided "as is", without warranty of any kind. The authors and copyright holders shall not be liable for any claim, damages, or other liability arising from, out of, or in connection with the software or the use of the software.

---

## 📝 License

This project is licensed under the [MIT License](LICENSE).
