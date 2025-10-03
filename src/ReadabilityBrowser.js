class Readability {
  /**
   * @param {Document|HTMLElement} doc - The document or root element to extract from
   * @param {Object} options - Configuration options
   */
  constructor(doc, options = {}) {
    if (!doc || typeof doc.querySelectorAll !== "function") {
      throw new Error("Readability: 'doc' must be a Document or HTMLElement");
    }
    this.doc = doc;

    // Configurable options with defaults
    this.ignoreClasses = options.ignoreClasses || /aside|nav|footer|header|sidebar|ads|advertisement/i;
    this.minTextLength = options.minTextLength || 50;
    this.columnMinText = options.columnMinText || 30;
    this.columnThreshold = options.columnThreshold || 0.3;
    this.tagBoosts = Object.assign({ article: 1.5, section: 1.2, main: 1.3 }, options.tagBoosts);
    this.excerptLength = options.excerptLength || 200;
  }

  parse() {
    try {
      const docClone = this.doc.cloneNode(true);

      // Remove noise
      ["script", "style", "noscript", "iframe", ".ads", ".advertisement"].forEach(sel => {
        docClone.querySelectorAll(sel).forEach(node => node.remove());
      });

      const mainContainer = this._detectMainContent(docClone);
      if (!mainContainer) return null;

      const columns = this._detectAndMergeColumns(mainContainer);

      const textContent = columns
        .map(node => this._nodeToText(node))
        .join("\n\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();

      const contentHTML = columns
        .map(node => node.outerHTML)
        .join("\n\n");

      const excerpt = textContent.slice(0, this.excerptLength).trim();

      return {
        title: this.doc.title || "",
        textContent,
        content: contentHTML,
        length: textContent.length,
        excerpt
      };
    } catch (e) {
      console.warn("Readability 2.0 parse error:", e);
      return null;
    }
  }

  _detectMainContent(document) {
    const containers = Array.from(document.querySelectorAll("article, main, section, div"));
    let bestScore = 0;
    let mainContainer = null;

    containers.forEach(node => {
      if (this.ignoreClasses.test(node.className)) return;
      const text = node.textContent.trim();
      if (text.length < this.minTextLength) return;

      const links = node.querySelectorAll("a").length;
      const paragraphs = node.querySelectorAll("p").length;
      const ld = links / Math.max(text.length, 1);
      let score = text.length * paragraphs * (1 - ld);

      const boost = this.tagBoosts[node.tagName.toLowerCase()] || 1;
      score *= boost;

      if (score > bestScore) {
        bestScore = score;
        mainContainer = node;
      }
    });

    return mainContainer;
  }

  _detectAndMergeColumns(mainContainer) {
    if (!mainContainer) return [];

    const children = Array.from(mainContainer.children).filter(node => {
      return !this.ignoreClasses.test(node.className || "") &&
             node.textContent.trim().length > this.columnMinText;
    });

    if (!children.length) return []; // Guard against empty array

    const scoredChildren = children.map(node => {
      const paragraphs = node.querySelectorAll("p").length;
      const links = node.querySelectorAll("a").length;
      const textLength = node.textContent.trim().length;
      const ld = links / Math.max(textLength, 1);
      let score = textLength * paragraphs * (1 - ld);

      const boost = this.tagBoosts[node.tagName.toLowerCase()] || 1;
      score *= boost;

      return { node, score };
    });

    const threshold = Math.max(...scoredChildren.map(c => c.score)) * this.columnThreshold;

    return scoredChildren
      .filter(c => c.score >= threshold)
      .sort((a, b) => (a.node.compareDocumentPosition(b.node) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      .map(c => c.node);
  }

  _nodeToText(node) {
    const tag = node.tagName?.toLowerCase();
    if (/^h[1-6]$/.test(tag)) return `\n${node.textContent.trim()}\n`;
    if (tag === "p") return `${node.textContent.trim()}\n`;
    if (tag === "li") return `- ${node.textContent.trim()}\n`;
    if (tag === "pre" || tag === "code") return `\n\`\`\`\n${node.textContent.trim()}\n\`\`\`\n`;
    if (tag === "figure") {
      const img = node.querySelector("img");
      const caption = node.querySelector("figcaption")?.textContent.trim() || img?.alt || "";
      return caption ? `![${caption}](${img?.src || ""})\n` : "";
    }

    return Array.from(node.childNodes || [])
      .map(child => child.nodeType === 3 ? child.textContent.trim() : this._nodeToText(child))
      .join("");
  }
}

export default Readability;